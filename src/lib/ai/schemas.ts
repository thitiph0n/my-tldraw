import { z } from 'zod';

// Chat message schemas
export const chatMessageSchema = z.object({
  id: z.string(),
  role: z.enum(['user', 'assistant']),
  content: z.string(),
  timestamp: z.number(),
  metadata: z
    .object({
      promptType: z
        .enum(['text-to-diagram', 'image-to-diagram', 'refinement'])
        .optional(),
      diagramType: z
        .enum([
          'flowchart',
          'sequence',
          'state',
          'entity_relationship',
          'class',
        ])
        .optional(),
      imageUrl: z.string().optional(),
      mermaidCode: z.string().optional(),
      tldrawShapeIds: z.array(z.string()).optional(),
    })
    .optional(),
});

export const chatSessionSchema = z.object({
  notebookId: z.string(),
  messages: z.array(chatMessageSchema),
  createdAt: z.number(),
  lastUpdated: z.number(),
});

// API request/response schemas
export const aiChatRequestSchema = z.object({
  notebookId: z.string(),
  message: z.string().min(1).max(2000),
  messageType: z.enum(['text', 'image']).default('text'),
  imageUrl: z.string().optional(),
  conversationHistory: z.array(chatMessageSchema).optional(),
});

export const aiChatResponseSchema = z.object({
  success: z.boolean(),
  message: z
    .object({
      id: z.string(),
      content: z.string(),
      metadata: z
        .object({
          diagramType: z.string().optional(),
          mermaidCode: z.string().optional(),
          tldrawShapeIds: z.array(z.string()).optional(),
        })
        .optional(),
    })
    .optional(),
  error: z.string().optional(),
  rateLimitInfo: z
    .object({
      remaining: z.number(),
      resetTime: z.number(),
    })
    .optional(),
});

// Image upload schema
export const imageUploadRequestSchema = z.object({
  notebookId: z.string(),
  file: z
    .instanceof(File)
    .refine(
      (file) => file.size <= 5 * 1024 * 1024, // 5MB limit
      'File size must be less than 5MB'
    )
    .refine(
      (file) =>
        ['image/png', 'image/jpeg', 'image/jpg', 'image/svg+xml'].includes(
          file.type
        ),
      'File must be PNG, JPG, or SVG'
    ),
});

// OpenRouter API schemas
export const openRouterRequestSchema = z.object({
  model: z.string().default('anthropic/claude-3-haiku'),
  messages: z.array(
    z.object({
      role: z.enum(['user', 'assistant', 'system']),
      content: z.string(),
    })
  ),
  max_tokens: z.number().min(1).max(4000).default(2000),
  temperature: z.number().min(0).max(2).default(0.1),
  stream: z.boolean().default(false),
});

export const openRouterResponseSchema = z.object({
  id: z.string(),
  choices: z.array(
    z.object({
      message: z.object({
        content: z.string(),
        role: z.string(),
      }),
      finish_reason: z.string(),
    })
  ),
  usage: z.object({
    prompt_tokens: z.number(),
    completion_tokens: z.number(),
    total_tokens: z.number(),
  }),
});

// Mermaid diagram schemas
export const mermaidDiagramSchema = z.object({
  type: z.enum([
    'flowchart',
    'sequence',
    'state',
    'class',
    'entity_relationship',
  ]),
  code: z.string(),
  direction: z.enum(['TD', 'TB', 'BT', 'RL', 'LR']).optional(),
});

// Rate limiting schema
export const rateLimitSchema = z.object({
  userId: z.string(),
  requests: z.number(),
  windowStart: z.number(),
  limit: z.number().default(10), // 10 requests per minute
  windowSize: z.number().default(60000), // 1 minute
});

// Error response schema
export const errorResponseSchema = z.object({
  success: z.literal(false),
  error: z.string(),
  code: z.enum([
    'RATE_LIMIT_EXCEEDED',
    'INVALID_REQUEST',
    'API_ERROR',
    'TIMEOUT',
    'VALIDATION_ERROR',
    'UNAUTHORIZED',
    'INTERNAL_ERROR',
  ]),
  retryAfter: z.number().optional(),
});

// Types exported for use throughout the app
export type ChatMessage = z.infer<typeof chatMessageSchema>;
export type ChatSession = z.infer<typeof chatSessionSchema>;
export type AiChatRequest = z.infer<typeof aiChatRequestSchema>;
export type AiChatResponse = z.infer<typeof aiChatResponseSchema>;
export type OpenRouterRequest = z.infer<typeof openRouterRequestSchema>;
export type OpenRouterResponse = z.infer<typeof openRouterResponseSchema>;
export type MermaidDiagram = z.infer<typeof mermaidDiagramSchema>;
export type RateLimit = z.infer<typeof rateLimitSchema>;
export type ErrorResponse = z.infer<typeof errorResponseSchema>;
