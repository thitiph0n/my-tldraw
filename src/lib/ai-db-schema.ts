import { sqliteTable, text, integer, real } from 'drizzle-orm/sqlite-core';
import { projects, users } from './db-schema';
import { generateKebabId } from './id';

// AI Request Logs for analytics and monitoring
export const aiRequests = sqliteTable('ai_requests', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => generateKebabId()),
  notebookId: text('notebook_id')
    .notNull()
    .references(() => projects.id, { onDelete: 'cascade' }),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  promptHash: text('prompt_hash').notNull(), // SHA256 of user prompt for analytics
  requestType: text('request_type').notNull(), // 'text-to-diagram', 'image-to-diagram', 'refinement'
  responseTimeMs: integer('response_time_ms'),
  success: integer('success', { mode: 'boolean' }).notNull(),
  errorType: text('error_type'), // 'network', 'timeout', 'rate_limit', 'validation', 'api_error'
  diagramType: text('diagram_type'), // 'flowchart', 'sequence', 'state', 'entity_relationship'
  inputTokens: integer('input_tokens'),
  outputTokens: integer('output_tokens'),
  cost: real('cost'), // Track API costs in USD
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(
    () => new Date()
  ),
});

// Rate limiting tracking per user
export const aiRateLimit = sqliteTable('ai_rate_limit', {
  userId: text('user_id')
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  requestCount: integer('request_count').notNull().default(0),
  windowStart: integer('window_start', { mode: 'timestamp' }).notNull(),
  lastRequest: integer('last_request', { mode: 'timestamp' }).notNull(),
});

// AI-generated diagram metadata
export const aiDiagrams = sqliteTable('ai_diagrams', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => generateKebabId()),
  notebookId: text('notebook_id')
    .notNull()
    .references(() => projects.id, { onDelete: 'cascade' }),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  originalPrompt: text('original_prompt').notNull(),
  diagramType: text('diagram_type').notNull(),
  mermaidCode: text('mermaid_code').notNull(),
  tldrawShapeIds: text('tldraw_shape_ids'), // JSON array of shape IDs for reference
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  version: integer('version').notNull().default(1),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(
    () => new Date()
  ),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).$defaultFn(
    () => new Date()
  ),
});