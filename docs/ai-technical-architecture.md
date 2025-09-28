# AI Diagram Feature - Technical Architecture

## Executive Summary

This document outlines the technical architecture and implementation plan for the AI diagram feature in the my-tldraw application. The feature enables users to generate structured diagrams from natural language descriptions and images using AI, integrated seamlessly with the existing TLDraw canvas.

## Current Architecture Assessment

The codebase shows a mature Next.js application with:

- **Runtime**: OpenNext.js on Cloudflare Pages with Worker compatibility
- **Database**: Cloudflare D1 (SQLite) with Drizzle ORM
- **Storage**: Cloudflare R2 for assets
- **Auth**: NextAuth.js configured for Cloudflare
- **UI**: Radix UI + Tailwind CSS + Lucide icons
- **Canvas**: TLDraw v3 for drawing functionality
- **AI Foundation**: Basic AI chat route and schemas already implemented

The AI infrastructure is **partially complete** with the route handler, schemas, and database models already implemented.

## 1. Architecture Overview

### Runtime Topology: Next.js on Cloudflare Pages

**Decision**: Continue with OpenNext.js on Cloudflare Pages (current approach)

**Rationale**:
- Existing infrastructure is mature and working
- Edge-compatible with proper compatibility flags
- Good integration with Cloudflare services
- Cost-effective for this workload

### Data Architecture

**Cloudflare D1 (Primary)**:
- User data, notebooks, projects
- AI request logs and rate limiting
- AI diagram metadata
- Relational queries and analytics

**Cloudflare KV (Session Storage)**:
- Chat conversation history (per notebook)
- Temporary AI state
- Feature flags
- TTL: 30 days for chat, 1 hour for temp state

**Cloudflare R2 (Assets)**:
- Uploaded images for image-to-diagram conversion
- Exported diagram assets
- Static assets

**Durable Objects**: Not needed for M0 - KV provides sufficient consistency

### API Architecture

**Continue with Next.js Route Handlers**:
- Existing `/api/ai/chat` route (already implemented)
- Add `/api/ai/upload-image` for image processing
- Add `/api/ai/history/{notebookId}` for chat history management
- Add `/api/ai/export/{diagramId}` for diagram exports

### Caching Strategy

**CDN Caching**:
- Static assets: `Cache-Control: public, max-age=31536000`
- API responses: `Cache-Control: no-cache` (dynamic)
- Image uploads: `Cache-Control: private, max-age=3600`

**KV Cache**:
- Chat history: 30-day TTL
- Rate limit windows: 1-hour TTL
- Feature flags: 24-hour TTL

## 2. Implementation Plan

### Phase 1: Core Infrastructure (Week 1) - ✅ COMPLETED

**File Structure Extensions**:
```
src/
├── lib/ai/                    (✅ exists)
│   ├── openrouter-client.ts   (✅ implemented)
│   ├── mermaid-converter.ts   (✅ implemented)
│   ├── schemas.ts             (✅ implemented)
│   ├── prompt-templates.ts    (✅ exists)
│   ├── kv-chat-storage.ts     (✅ IMPLEMENTED)
│   └── image-processor.ts     (✅ IMPLEMENTED)
├── components/ai/             (🔥 NEW - PENDING)
│   ├── ai-chat-panel.tsx
│   ├── ai-chat-message.tsx
│   ├── ai-image-upload.tsx
│   ├── ai-diagram-preview.tsx
│   └── ai-error-boundary.tsx
├── app/api/ai/               (✅ exists)
│   ├── chat/route.ts         (✅ enhanced)
│   ├── upload-image/route.ts (✅ IMPLEMENTED)
│   └── history/[id]/route.ts (✅ IMPLEMENTED)
└── hooks/                    (🔥 NEW - PENDING)
    ├── use-ai-chat.ts
    ├── use-ai-upload.ts
    └── use-ai-diagram.ts
```

**Environment & Secrets Setup**:
```bash
# wrangler secret put OPENROUTER_API_KEY
# KV namespace: AI_CHAT_STORAGE
# R2 bucket: IMAGES_BUCKET (for image uploads)
```

**Database Migrations**:
The AI database schema is already implemented in `/src/lib/ai-db-schema.ts`. Migration completed.

### Phase 2: KV Chat Storage Implementation (Week 1-2) - ✅ COMPLETED

**Implemented**: `/src/lib/ai/kv-chat-storage.ts`
- Cloudflare KV-based chat storage
- Key format: `chat:${notebookId}`
- TTL: 30 days
- Schema: ChatSession from schemas.ts

**Implemented**: `/src/lib/ai/image-processor.ts`
- R2 upload handling
- Image optimization/resizing for AI analysis
- Support for PNG, JPG, SVG (5MB limit)

### Phase 3: Frontend Components (Week 2) - 🔥 NEXT

**Component Architecture**:

1. **AI Chat Panel** (`/src/components/ai/ai-chat-panel.tsx`)
   - Collapsible sidebar integration with existing notebook layout
   - Chat message history display
   - Input field with image upload support
   - Loading states and error handling

2. **AI Chat Message** (`/src/components/ai/ai-chat-message.tsx`)
   - User/Assistant message rendering
   - Mermaid code preview
   - "Add to Canvas" button for generated diagrams
   - Timestamp and metadata display

3. **AI Image Upload** (`/src/components/ai/ai-image-upload.tsx`)
   - Drag & drop interface
   - File validation (type, size)
   - Upload progress indicator
   - Preview functionality

4. **AI Diagram Preview** (`/src/components/ai/ai-diagram-preview.tsx`)
   - Mermaid diagram rendering
   - Integration with MermaidToTldrawConverter
   - Preview before adding to canvas

### Phase 4: Integration with TLDraw Canvas (Week 2-3)

**Integration Points**:

1. **Canvas Integration** (existing `/src/components/drawing/canvas.tsx`)
   - Add AI panel toggle button to canvas toolbar
   - Integrate MermaidToTldrawConverter.addDiagramToCanvas()
   - Handle shape selection and positioning

2. **Notebook Layout Updates**
   - Modify existing notebook layout to accommodate AI panel
   - Responsive design for mobile/desktop
   - State management for panel visibility

### Phase 5: API Route Completions (Week 3) - ✅ COMPLETED

**Implemented Routes**:

1. **Image Upload** (`/src/app/api/ai/upload-image/route.ts`)
   - R2 upload handling
   - Image validation and processing
   - OpenRouter vision API integration

2. **Chat History** (`/src/app/api/ai/history/[id]/route.ts`)
   - KV-based chat retrieval
   - Pagination for long conversations
   - Export functionality

### Phase 6: Error Handling & Observability (Week 3-4)

**Error Boundaries**:
- React error boundaries for AI components
- Graceful degradation when AI services unavailable
- Retry mechanisms with exponential backoff

**Monitoring Integration**:
```typescript
// Extend existing logging in route handlers
// Add Cloudflare Analytics events
// Performance monitoring for AI operations
```

## 3. Data Models & Storage Schemas

### KV Storage Schema (Chat History)

```typescript
interface ChatStorage {
  key: `chat:${string}`;  // chat:${notebookId}
  value: ChatSession;     // from schemas.ts
  ttl: 2592000;          // 30 days
}
```

### D1 Schema Extensions

The database schema is already complete in `/src/lib/ai-db-schema.ts`:
- `aiRequests` - Request logging and analytics
- `aiRateLimit` - Per-user rate limiting
- `aiDiagrams` - Generated diagram metadata

## 4. Integration Architecture

### OpenRouter API Integration

**Current Implementation**: Solid foundation in `/src/lib/ai/openrouter-client.ts`

**Enhancements Needed**:
- Vision API support for image-to-diagram (✅ Implemented)
- Structured prompt templates (✅ Exists)
- Token usage tracking (✅ Implemented)
- Cost monitoring (✅ Implemented)

### Mermaid.js Integration

**Current Implementation**: Comprehensive converter in `/src/lib/ai/mermaid-converter.ts`

**Ready for Use**: The converter handles:
- Flowcharts, sequence diagrams, state diagrams
- TLDraw shape generation
- Auto-layout algorithms
- Canvas integration

### TLDraw Canvas Integration

**Approach**: Use existing `MermaidToTldrawConverter.addDiagramToCanvas()`

**Integration Points**:
- Canvas toolbar for AI panel toggle
- Shape positioning and selection
- Undo/redo compatibility
- Export functionality

## 5. Implementation Timeline & Dependencies

### ✅ Week 1: Infrastructure - COMPLETED
- **Day 1-2**: KV chat storage implementation
- **Day 3-4**: Image upload API route
- **Day 5**: Database migration and testing

### 🔥 Week 2: Frontend Components - IN PROGRESS
- **Day 1-2**: AI chat panel component
- **Day 3-4**: Message components and image upload
- **Day 5**: Integration testing

### Week 3: Canvas Integration
- **Day 1-2**: Canvas layout modifications
- **Day 3-4**: Diagram placement and positioning
- **Day 5**: End-to-end testing

### Week 4: Polish & Deployment
- **Day 1-2**: Error handling and edge cases
- **Day 3-4**: Performance optimization
- **Day 5**: Production deployment

## 6. Risk Mitigation & Dependencies

### Critical Dependencies

1. **OpenRouter API Stability** - Already handled with timeout and retry logic
2. **Cloudflare KV Consistency** - Acceptable for chat history use case
3. **TLDraw Compatibility** - Well-understood with existing converter

### Implementation Risks

1. **Cold Start Latency** - Mitigated by edge deployment and caching
2. **AI Response Quality** - Handled with prompt engineering and validation
3. **Canvas Performance** - Existing TLDraw integration is performant

### Rollback Strategy

- Feature flags for AI panel visibility
- Database schema is additive-only
- API routes are isolated and removable
- Frontend components are self-contained

## 7. Architecture Patterns & Conventions

### Following Existing Patterns

1. **Drizzle ORM** for database access
2. **Zod schemas** for validation (already implemented)
3. **NextAuth** for authentication
4. **Radix UI + Tailwind** for components
5. **Server actions** for data mutations where appropriate

### New Patterns for AI Features

1. **Optimistic Updates** for chat messages
2. **Streaming Responses** for real-time AI feedback
3. **Error Boundaries** for graceful AI failures
4. **Caching Strategy** for conversation context

## 8. Security Considerations

### API Security

- **Authentication**: All AI endpoints require valid session
- **Authorization**: Users can only access their own notebooks/chats
- **Rate Limiting**: 10 requests per user per minute
- **Input Validation**: Zod schemas for all inputs
- **Output Sanitization**: XSS protection for AI responses

### Data Privacy

- **Chat History**: 30-day TTL, automatic expiration
- **Image Uploads**: Temporary storage, automatic cleanup
- **AI Logs**: Anonymized for analytics only
- **No PII Storage**: User content not permanently stored

### Content Security

- **Prompt Injection Protection**: Input sanitization
- **Content Filtering**: Basic validation for appropriate content
- **Error Information**: Minimal exposure in production

## 9. Performance Specifications

### Response Time Targets

- **Chat Interface Load**: < 200ms (TTFB)
- **AI Response**: < 5s (95th percentile)
- **Diagram Rendering**: < 2s (LCP)
- **Image Upload**: < 3s (5MB file)

### Scalability Targets

- **Concurrent Users**: 1000+ simultaneous AI requests
- **Storage**: 100GB chat history (KV)
- **Bandwidth**: 10TB/month (R2)
- **Database**: 1M+ AI requests/month (D1)

## 10. Monitoring & Observability

### Key Metrics

- **Success Rate**: % of successful AI diagram generations
- **Response Time**: AI API response latency
- **Error Rate**: Failed requests by type
- **User Engagement**: AI feature adoption and retention

### Alerting Thresholds

- **Error Rate**: > 5% over 5 minutes
- **Response Time**: > 10s average over 5 minutes
- **Rate Limit**: > 80% of quota used

### Analytics

- **Usage Patterns**: Most common diagram types
- **Performance**: Response time distribution
- **Quality**: User satisfaction indicators
- **Cost**: OpenRouter API usage and costs

This architecture leverages the existing mature infrastructure while adding AI capabilities in a clean, maintainable way. The implementation plan is designed to deliver value incrementally while maintaining system stability.