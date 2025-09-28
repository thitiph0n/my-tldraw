import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getDbFromContext } from '@/lib/db-utils';
import { projects } from '@/lib/db-schema';
import { eq, and } from 'drizzle-orm';
import { generateKebabId } from '@/lib/id';
import { ImageProcessor } from '@/lib/ai/image-processor';
import { errorResponseSchema } from '@/lib/ai/schemas';
import { z } from 'zod';

// Request validation schema
const uploadRequestSchema = z.object({
  notebookId: z.string().min(1),
  purpose: z.enum(['diagram-analysis', 'chat-context']).default('diagram-analysis'),
});

const uploadResponseSchema = z.object({
  success: z.literal(true),
  imageId: z.string(),
  imageUrl: z.string(),
  dimensions: z.object({
    width: z.number(),
    height: z.number(),
  }),
  processedSize: z.number(),
  resized: z.boolean(),
});

export async function POST(request: NextRequest) {
  try {
    // Authenticate user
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

    // Parse form data
    const formData = await request.formData();
    const file = formData.get('file') as File;
    const notebookId = formData.get('notebookId') as string;
    const purpose = formData.get('purpose') as string || 'diagram-analysis';

    if (!file || !notebookId) {
      return NextResponse.json(
        errorResponseSchema.parse({
          success: false,
          error: 'Missing required fields: file and notebookId',
          code: 'INVALID_REQUEST',
        }),
        { status: 400 }
      );
    }

    // Validate request
    const validatedRequest = uploadRequestSchema.parse({
      notebookId,
      purpose,
    });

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
          error: 'Notebook not found or access denied',
          code: 'INVALID_REQUEST',
        }),
        { status: 404 }
      );
    }

    // Process image
    let processedImage;
    try {
      processedImage = await ImageProcessor.processImageForAI({
        file,
        maxSize: 5 * 1024 * 1024, // 5MB limit for AI processing
        maxDimension: 2048,
        quality: 0.8,
      });
    } catch (error) {
      console.error('Image processing error:', error);

      let errorMessage = 'Failed to process image';
      let errorCode: 'INVALID_REQUEST' | 'INTERNAL_ERROR' = 'INTERNAL_ERROR';

      if (error instanceof Error) {
        errorMessage = error.message;
        if ('code' in error) {
          switch ((error as { code: string }).code) {
            case 'INVALID_TYPE':
            case 'TOO_LARGE':
              errorCode = 'INVALID_REQUEST';
              break;
            default:
              errorCode = 'INTERNAL_ERROR';
          }
        }
      }

      return NextResponse.json(
        errorResponseSchema.parse({
          success: false,
          error: errorMessage,
          code: errorCode,
        }),
        { status: errorCode === 'INVALID_REQUEST' ? 400 : 500 }
      );
    }

    // For AI analysis, we can use the base64 data URL directly
    // For production, you might want to store in R2 for persistence
    const imageId = generateKebabId();

    // Optionally store in R2 for persistence (uncomment if needed)
    /*
    try {
      const { env } = getCloudflareContext();
      const r2Bucket = env?.ASSETS_BUCKET;

      if (r2Bucket) {
        // Convert base64 back to buffer for R2 storage
        const base64Data = processedImage.url.split(',')[1];
        const buffer = Buffer.from(base64Data, 'base64');

        const objectKey = `ai-images/${validatedRequest.notebookId}/${imageId}.${file.type.split('/')[1]}`;

        await r2Bucket.put(objectKey, buffer, {
          httpMetadata: {
            contentType: file.type,
            cacheControl: 'public, max-age=86400', // Cache for 1 day
          },
          customMetadata: {
            notebookId: validatedRequest.notebookId,
            userId: session.user.id,
            purpose: validatedRequest.purpose,
            originalName: file.name,
            processed: 'true',
          }
        });

        // Generate access URL
        processedImage.url = `/api/ai/images/${imageId}`;
      }
    } catch (r2Error) {
      console.warn('R2 storage failed, using base64 URL:', r2Error);
      // Continue with base64 URL - not a critical failure
    }
    */

    // Return processed image info
    const response = uploadResponseSchema.parse({
      success: true,
      imageId,
      imageUrl: processedImage.url,
      dimensions: {
        width: processedImage.width,
        height: processedImage.height,
      },
      processedSize: processedImage.processedSize || processedImage.size,
      resized: processedImage.resized,
    });

    return NextResponse.json(response);

  } catch (error) {
    console.error('Image upload API error:', error);

    // Handle validation errors
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        errorResponseSchema.parse({
          success: false,
          error: `Validation error: ${error.errors.map(e => e.message).join(', ')}`,
          code: 'VALIDATION_ERROR',
        }),
        { status: 400 }
      );
    }

    return NextResponse.json(
      errorResponseSchema.parse({
        success: false,
        error: 'Internal server error',
        code: 'INTERNAL_ERROR',
      }),
      { status: 500 }
    );
  }
}

// Health check endpoint
export async function GET() {
  return NextResponse.json({
    status: 'ok',
    endpoint: 'ai-image-upload',
    timestamp: Date.now(),
    supportedTypes: ['image/png', 'image/jpeg', 'image/jpg', 'image/svg+xml'],
    maxSize: '5MB',
    maxDimension: 2048,
  });
}