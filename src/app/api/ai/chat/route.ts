import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getDbFromContext } from '@/lib/db-utils';
import { projects } from '@/lib/db-schema';
import { aiRequests, aiRateLimit } from '@/lib/ai-db-schema';
import { eq, and } from 'drizzle-orm';
import {
  aiChatRequestSchema,
  aiChatResponseSchema,
  errorResponseSchema,
  type ChatMessage,
} from '@/lib/ai/schemas';
import { OpenRouterClient } from '@/lib/ai/openrouter-client';
import { MermaidParser } from '@/lib/ai/mermaid-parser';
import { ERROR_MESSAGES } from '@/lib/ai/prompt-templates';
import { KVChatStorage } from '@/lib/ai/kv-chat-storage';
import { generateKebabId } from '@/lib/id';
import crypto from 'crypto';

const MAX_REQUESTS_PER_MINUTE = 10;
const RATE_LIMIT_WINDOW = 60 * 1000; // 1 minute

async function checkRateLimit(
  userId: string,
  db: ReturnType<typeof getDbFromContext>
): Promise<{ allowed: boolean; resetTime?: number; currentCount?: number }> {
  const now = new Date();
  const windowStartCutoff = now.getTime() - RATE_LIMIT_WINDOW;

  // Get current rate limit data
  const [rateLimit] = await db
    .select()
    .from(aiRateLimit)
    .where(eq(aiRateLimit.userId, userId));

  if (!rateLimit) {
    // First request - create rate limit record
    await db.insert(aiRateLimit).values({
      userId,
      requestCount: 1,
      windowStart: now,
      lastRequest: now,
    });
    return {
      allowed: true,
      resetTime: now.getTime() + RATE_LIMIT_WINDOW,
      currentCount: 1,
    };
  }

  // Check if we need to reset the window
  if (rateLimit.windowStart.getTime() < windowStartCutoff) {
    // Reset the window
    await db
      .update(aiRateLimit)
      .set({
        requestCount: 1,
        windowStart: now,
        lastRequest: now,
      })
      .where(eq(aiRateLimit.userId, userId));
    return {
      allowed: true,
      resetTime: now.getTime() + RATE_LIMIT_WINDOW,
      currentCount: 1,
    };
  }

  // Check if limit exceeded
  if (rateLimit.requestCount >= MAX_REQUESTS_PER_MINUTE) {
    const resetTime = rateLimit.windowStart.getTime() + RATE_LIMIT_WINDOW;
    return { allowed: false, resetTime, currentCount: rateLimit.requestCount };
  }

  // Increment counter
  await db
    .update(aiRateLimit)
    .set({
      requestCount: rateLimit.requestCount + 1,
      lastRequest: now,
    })
    .where(eq(aiRateLimit.userId, userId));

  return {
    allowed: true,
    resetTime: rateLimit.windowStart.getTime() + RATE_LIMIT_WINDOW,
    currentCount: rateLimit.requestCount + 1,
  };
}

async function getChatHistory(notebookId: string): Promise<ChatMessage[]> {
  return KVChatStorage.getChatHistory(notebookId);
}

async function saveChatHistory(
  notebookId: string,
  messages: ChatMessage[]
): Promise<void> {
  await KVChatStorage.saveChatHistory(notebookId, messages);
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        errorResponseSchema.parse({
          success: false,
          error: ERROR_MESSAGES.UNAUTHORIZED,
          code: 'UNAUTHORIZED',
        }),
        { status: 401 }
      );
    }

    const body = await request.json();
    const validatedRequest = aiChatRequestSchema.parse(body);

    const db = getDbFromContext();

    // Verify notebook ownership
    const [notebook] = await db
      .select()
      .from(projects)
      .where(
        and(
          eq(projects.id, validatedRequest.notebookId),
          eq(projects.userId, session.user.id)
        )
      );

    if (!notebook) {
      return NextResponse.json(
        errorResponseSchema.parse({
          success: false,
          error: 'Notebook not found',
          code: 'INVALID_REQUEST',
        }),
        { status: 404 }
      );
    }

    // Check rate limiting
    const rateLimitCheck = await checkRateLimit(session.user.id, db);
    if (!rateLimitCheck.allowed) {
      return NextResponse.json(
        errorResponseSchema.parse({
          success: false,
          error: ERROR_MESSAGES.RATE_LIMIT,
          code: 'RATE_LIMIT_EXCEEDED',
          retryAfter: rateLimitCheck.resetTime,
        }),
        { status: 429 }
      );
    }

    // Get conversation history
    const conversationHistory =
      validatedRequest.conversationHistory ||
      (await getChatHistory(validatedRequest.notebookId));

    // Initialize OpenRouter client
    const openRouterApiKey = process.env.OPENROUTER_API_KEY;
    if (!openRouterApiKey) {
      throw new Error('OpenRouter API key not configured');
    }

    const openRouter = new OpenRouterClient({
      apiKey: openRouterApiKey,
    });

    const startTime = Date.now();
    let responseText: string;
    let mermaidCode: string | null = null;

    try {
      // Determine request type and generate appropriate response
      if (
        validatedRequest.messageType === 'image' &&
        validatedRequest.imageUrl
      ) {
        responseText = await openRouter.analyzeImage(
          validatedRequest.message,
          validatedRequest.imageUrl
        );
      } else {
        // Check if this is a refinement request
        const isRefinement = conversationHistory.some(
          (msg) => msg.role === 'assistant' && msg.metadata?.mermaidCode
        );

        if (isRefinement) {
          const lastMermaidCode = [...conversationHistory]
            .reverse()
            .find((msg) => msg.metadata?.mermaidCode)?.metadata?.mermaidCode;

          if (lastMermaidCode) {
            responseText = await openRouter.refineDiagram(
              lastMermaidCode,
              validatedRequest.message,
              conversationHistory
                .slice(-4)
                .map((msg) => ({ role: msg.role, content: msg.content }))
            );
          } else {
            responseText = await openRouter.generateDiagram(
              validatedRequest.message,
              conversationHistory
                .slice(-4)
                .map((msg) => ({ role: msg.role, content: msg.content }))
            );
          }
        } else {
          responseText = await openRouter.generateDiagram(
            validatedRequest.message,
            conversationHistory
              .slice(-4)
              .map((msg) => ({ role: msg.role, content: msg.content }))
          );
        }
      }

      // Extract Mermaid code if present
      mermaidCode = MermaidParser.extractMermaidCode(responseText);

      const responseTime = Date.now() - startTime;

      // Log the request
      const promptHash = crypto
        .createHash('sha256')
        .update(validatedRequest.message)
        .digest('hex');

      await db.insert(aiRequests).values({
        notebookId: validatedRequest.notebookId,
        userId: session.user.id,
        promptHash,
        requestType:
          validatedRequest.messageType === 'image'
            ? 'image-to-diagram'
            : conversationHistory.some((msg) => msg.metadata?.mermaidCode)
            ? 'refinement'
            : 'text-to-diagram',
        responseTimeMs: responseTime,
        success: true,
        diagramType: mermaidCode ? 'flowchart' : null, // Could be enhanced to detect type
        createdAt: new Date(),
      });

      // Create response message
      const messageId = generateKebabId();
      const responseMessage: ChatMessage = {
        id: messageId,
        role: 'assistant',
        content: responseText,
        timestamp: Date.now(),
        metadata: mermaidCode
          ? {
              promptType:
                validatedRequest.messageType === 'image'
                  ? 'image-to-diagram'
                  : 'text-to-diagram',
              mermaidCode,
            }
          : undefined,
      };

      // Update conversation history
      const updatedHistory = [
        ...conversationHistory,
        {
          id: generateKebabId(),
          role: 'user' as const,
          content: validatedRequest.message,
          timestamp: Date.now(),
        },
        responseMessage,
      ];

      // Save updated history to KV
      await saveChatHistory(validatedRequest.notebookId, updatedHistory);

      const response = aiChatResponseSchema.parse({
        success: true,
        message: responseMessage,
        rateLimitInfo: {
          remaining: Math.max(
            0,
            MAX_REQUESTS_PER_MINUTE - (rateLimitCheck.currentCount ?? 1)
          ),
          resetTime: rateLimitCheck.resetTime ?? Date.now() + RATE_LIMIT_WINDOW,
        },
      });

      return NextResponse.json(response);
    } catch (aiError) {
      const responseTime = Date.now() - startTime;
      const promptHash = crypto
        .createHash('sha256')
        .update(validatedRequest.message)
        .digest('hex');

      let errorType = 'API_ERROR';
      let errorMessage = ERROR_MESSAGES.API_ERROR;

      if (aiError instanceof Error) {
        if (aiError.message === 'RATE_LIMIT_EXCEEDED') {
          errorType = 'RATE_LIMIT_EXCEEDED';
          errorMessage = ERROR_MESSAGES.RATE_LIMIT;
        } else if (aiError.message === 'TIMEOUT') {
          errorType = 'TIMEOUT';
          errorMessage = ERROR_MESSAGES.TIMEOUT;
        } else if (aiError.message === 'UNAUTHORIZED') {
          errorType = 'UNAUTHORIZED';
          errorMessage = ERROR_MESSAGES.UNAUTHORIZED;
        }
      }

      // Log the failed request
      await db.insert(aiRequests).values({
        notebookId: validatedRequest.notebookId,
        userId: session.user.id,
        promptHash,
        requestType:
          validatedRequest.messageType === 'image'
            ? 'image-to-diagram'
            : 'text-to-diagram',
        responseTimeMs: responseTime,
        success: false,
        errorType,
        createdAt: new Date(),
      });

      return NextResponse.json(
        errorResponseSchema.parse({
          success: false,
          error: errorMessage,
          code: errorType as
            | 'RATE_LIMIT_EXCEEDED'
            | 'TIMEOUT'
            | 'UNAUTHORIZED'
            | 'API_ERROR',
        }),
        { status: 500 }
      );
    }
  } catch (error) {
    console.error('AI chat route error:', error);

    if (error instanceof Error && error.message.includes('validation')) {
      return NextResponse.json(
        errorResponseSchema.parse({
          success: false,
          error: ERROR_MESSAGES.VALIDATION_ERROR,
          code: 'VALIDATION_ERROR',
        }),
        { status: 400 }
      );
    }

    return NextResponse.json(
      errorResponseSchema.parse({
        success: false,
        error: ERROR_MESSAGES.INTERNAL_ERROR,
        code: 'INTERNAL_ERROR',
      }),
      { status: 500 }
    );
  }
}

export async function GET() {
  // Health check endpoint
  return NextResponse.json({ status: 'ok', timestamp: Date.now() });
}
