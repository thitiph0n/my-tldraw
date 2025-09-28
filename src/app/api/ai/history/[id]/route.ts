import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getDbFromContext } from '@/lib/db-utils';
import { projects } from '@/lib/db-schema';
import { eq, and } from 'drizzle-orm';
import { KVChatStorage } from '@/lib/ai/kv-chat-storage';
import { errorResponseSchema, chatMessageSchema } from '@/lib/ai/schemas';
import { z } from 'zod';

// Response schemas
const chatHistoryResponseSchema = z.object({
  success: z.literal(true),
  notebookId: z.string(),
  messages: z.array(chatMessageSchema),
  metadata: z.object({
    messageCount: z.number(),
    lastUpdated: z.number().nullable(),
    createdAt: z.number().nullable(),
  }),
});

const clearHistoryResponseSchema = z.object({
  success: z.literal(true),
  message: z.string(),
});

/**
 * GET /api/ai/history/[id] - Retrieve chat history for a notebook
 */
/* eslint-disable-next-line @typescript-eslint/no-explicit-any */
export async function GET(request: NextRequest, context: any) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        errorResponseSchema.parse({
          success: false,
          error: 'Authentication required',
          code: 'UNAUTHORIZED',
        }),
        { status: 401 }
      );
    }

    const params = await context?.params;
    const notebookId = params?.id as string | undefined;

    if (!notebookId) {
      return NextResponse.json(
        errorResponseSchema.parse({
          success: false,
          error: 'Notebook ID is required',
          code: 'INVALID_REQUEST',
        }),
        { status: 400 }
      );
    }

    const db = getDbFromContext();

    // Verify notebook ownership
    const [notebook] = await db
      .select()
      .from(projects)
      .where(
        and(eq(projects.id, notebookId), eq(projects.userId, session.user.id))
      );

    if (!notebook) {
      return NextResponse.json(
        errorResponseSchema.parse({
          success: false,
          error: 'Notebook not found or access denied',
          code: 'INVALID_REQUEST',
        }),
        { status: 404 }
      );
    }

    // Get chat history from KV
    const [messages, metadata] = await Promise.all([
      KVChatStorage.getChatHistory(notebookId),
      KVChatStorage.getSessionMetadata(notebookId),
    ]);

    const response = chatHistoryResponseSchema.parse({
      success: true,
      notebookId,
      messages,
      metadata: {
        messageCount: metadata?.messageCount || 0,
        lastUpdated: metadata?.lastUpdated || null,
        createdAt: metadata?.createdAt || null,
      },
    });

    return NextResponse.json(response);
  } catch (error) {
    console.error('Chat history API error:', error);

    return NextResponse.json(
      errorResponseSchema.parse({
        success: false,
        error: 'Failed to retrieve chat history',
        code: 'INTERNAL_ERROR',
      }),
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/ai/history/[id] - Clear chat history for a notebook
 */
/* eslint-disable-next-line @typescript-eslint/no-explicit-any */
export async function DELETE(request: NextRequest, context: any) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        errorResponseSchema.parse({
          success: false,
          error: 'Authentication required',
          code: 'UNAUTHORIZED',
        }),
        { status: 401 }
      );
    }

    const params = await context?.params;
    const notebookId = params?.id as string | undefined;

    if (!notebookId) {
      return NextResponse.json(
        errorResponseSchema.parse({
          success: false,
          error: 'Notebook ID is required',
          code: 'INVALID_REQUEST',
        }),
        { status: 400 }
      );
    }

    const db = getDbFromContext();

    // Verify notebook ownership
    const [notebook] = await db
      .select()
      .from(projects)
      .where(
        and(eq(projects.id, notebookId), eq(projects.userId, session.user.id))
      );

    if (!notebook) {
      return NextResponse.json(
        errorResponseSchema.parse({
          success: false,
          error: 'Notebook not found or access denied',
          code: 'INVALID_REQUEST',
        }),
        { status: 404 }
      );
    }

    // Clear chat history
    await KVChatStorage.clearChatHistory(notebookId);

    const response = clearHistoryResponseSchema.parse({
      success: true,
      message: 'Chat history cleared successfully',
    });

    return NextResponse.json(response);
  } catch (error) {
    console.error('Clear chat history API error:', error);

    return NextResponse.json(
      errorResponseSchema.parse({
        success: false,
        error: 'Failed to clear chat history',
        code: 'INTERNAL_ERROR',
      }),
      { status: 500 }
    );
  }
}

/**
 * PUT /api/ai/history/[id] - Update TTL for chat history
 */
/* eslint-disable-next-line @typescript-eslint/no-explicit-any */
export async function PUT(request: NextRequest, context: any) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        errorResponseSchema.parse({
          success: false,
          error: 'Authentication required',
          code: 'UNAUTHORIZED',
        }),
        { status: 401 }
      );
    }

    const params = await context?.params;
    const notebookId = params?.id as string | undefined;
    const body = await request.json();

    const updateSchema = z.object({
      ttl: z
        .number()
        .min(3600)
        .max(90 * 24 * 60 * 60), // 1 hour to 90 days
    });

    const { ttl } = updateSchema.parse(body);

    if (!notebookId) {
      return NextResponse.json(
        errorResponseSchema.parse({
          success: false,
          error: 'Notebook ID is required',
          code: 'INVALID_REQUEST',
        }),
        { status: 400 }
      );
    }

    const db = getDbFromContext();

    // Verify notebook ownership
    const [notebook] = await db
      .select()
      .from(projects)
      .where(
        and(eq(projects.id, notebookId), eq(projects.userId, session.user.id))
      );

    if (!notebook) {
      return NextResponse.json(
        errorResponseSchema.parse({
          success: false,
          error: 'Notebook not found or access denied',
          code: 'INVALID_REQUEST',
        }),
        { status: 404 }
      );
    }

    // Update TTL
    await KVChatStorage.updateSessionTTL(notebookId, ttl);

    return NextResponse.json({
      success: true,
      message: 'Chat history TTL updated successfully',
      ttl,
    });
  } catch (error) {
    console.error('Update chat history TTL API error:', error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        errorResponseSchema.parse({
          success: false,
          error: `Validation error: ${error.errors
            .map((e) => e.message)
            .join(', ')}`,
          code: 'VALIDATION_ERROR',
        }),
        { status: 400 }
      );
    }

    return NextResponse.json(
      errorResponseSchema.parse({
        success: false,
        error: 'Failed to update chat history TTL',
        code: 'INTERNAL_ERROR',
      }),
      { status: 500 }
    );
  }
}
