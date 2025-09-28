# PRD: AI-Generated Diagram Feature for My-Tldraw

## 1. PRD Summary

### Problem Statement

Users of the tldraw-based notebook application struggle to quickly create structured diagrams from concepts in their head. Manual diagramming is time-consuming and requires knowledge of specific diagramming syntax or tools.

### Target Users

- Knowledge workers creating technical documentation

- Students visualizing concepts and workflows

- Product managers mapping user journeys and processes

- Developers creating system architecture diagrams

### Business Goals

- Increase user engagement and session duration by 30%

- Reduce time-to-diagram creation by 80% (from manual to AI-assisted)

- Differentiate from other drawing tools through AI capabilities

### Out of Scope (Initial Release)

- Multi-user collaborative AI sessions

- Non-diagram content generation (tables, markdown docs)

- Real-time collaborative editing of AI-generated content

- Advanced diagram styling and theming via natural language

### Success Metrics

- **North Star**: 80% of AI requests result in valid, usable diagrams

- **Adoption**: 40% of new notebooks use AI feature within first session

- **Performance**: 95% of diagram generations complete within 5 seconds

- **Retention**: 60% of users who try AI feature use it again within 7 days

---

## 2. User Stories & Acceptance Criteria

### Story 1: Basic Diagram Generation

**As a** knowledge worker
**I want to** type a natural language description and get a structured diagram
**So that** I can quickly visualize concepts without learning diagram syntax

**Given** I am in a notebook with the AI feature enabled
**When** I type "create a flowchart with Start → Process → End" in the AI chat
**Then** a flowchart diagram is generated and displayed in the canvas
**And** the diagram contains exactly 3 nodes with proper connections
**And** the diagram is editable using standard tldraw tools

**Given** I provide an invalid or ambiguous prompt like "make something"
**When** I submit the request
**Then** I receive a helpful error message asking for more specific details
**And** I am provided with example prompts

### Story 2: Chat Context Management

**As a** user working on multiple projects
**I want** each notebook to maintain its own AI chat history
**So that** my diagram requests don't interfere with each other

**Given** I have created a diagram in Notebook A using AI
**When** I switch to Notebook B and make an AI request
**Then** the AI does not reference any content from Notebook A
**And** each notebook shows only its own chat history
**And** I can see the conversation thread for the current notebook

**Given** I close and reopen a notebook
**When** I view the AI chat panel
**Then** the previous conversation history is restored
**And** I can continue the conversation from where I left off

### Story 3: Image-to-Diagram Conversion

**As a** user with existing diagrams or sketches
**I want to** upload an image and get a structured diagram version
**So that** I can digitize and edit hand-drawn or existing diagrams

**Given** I have a clear diagram image (PNG, JPG, SVG)
**When** I upload it to the AI chat interface
**Then** the AI analyzes the image and generates an equivalent structured diagram
**And** the output preserves the logical flow and relationships from the original
**And** I can edit the generated diagram using tldraw tools

**Given** I upload a low-quality or unclear image
**When** the AI processes it
**Then** I receive feedback about image quality issues
**And** I am provided with tips for better image uploads

### Story 4: Error Recovery and Refinement

**As a** user receiving unexpected AI output
**I want to** refine my request and get improved results
**So that** I can achieve the diagram I have in mind

**Given** the AI generates a diagram that doesn't match my intent
**When** I provide clarifying instructions like "add a decision point after Process"
**Then** the diagram is updated to include the requested changes
**And** the conversation history shows both the original and refined versions

---

## 3. Release Scope & Phasing

### M0 (Must-Have - Initial Release)

- Basic text-to-diagram generation (flowcharts, simple state machines)

- Single AI chat context per notebook

- OpenRouter integration with error handling

- Mermaid diagram rendering in tldraw canvas

- Basic image upload and analysis

- Chat history persistence per notebook

### M1 (Nice-to-Have - Post-Launch)

- Advanced diagram types (sequence diagrams, entity-relationship diagrams)

- Existing notebook content conversion to diagrams

- Diagram refinement through conversation

- Export to multiple formats (PlantUML, Graphviz)

- Advanced error recovery and suggestions

### Cut Line

M0 features must be complete and tested before any M1 work begins. M1 features are deprioritized if M0 timeline is at risk.

---

## 4. Non-Functional Requirements (Cloudflare-Aware)

### Performance

- **TTFB**: Initial AI chat interface loads within 200ms at edge

- **LCP**: Diagram rendering completes within 2s of AI response

- **INP**: Chat input responsiveness under 100ms

- **API Response**: 95th percentile OpenRouter response time under 5s

### Availability

- **Uptime**: 99.9% availability for AI feature

- **Graceful Degradation**: If OpenRouter is unavailable, show clear status message

- **Rollback**: Ability to disable AI feature via feature flag within 5 minutes

### Security & Privacy

- **PII Handling**: No user diagram content stored beyond session duration

- **API Security**: OpenRouter API keys stored in Cloudflare Workers secrets

- **Rate Limiting**: Max 10 AI requests per user per minute

- **Content Filtering**: Basic validation to prevent malicious prompt injection

### Observability

- **Metrics**: Track request latency, success rates, error types

- **Logging**: Log failed AI generations with sanitized prompts

- **Alerting**: Alert on >5% error rate or >10s average response time

---

## 5. Data Requirements

### Entities & Storage

#### Chat Sessions (Cloudflare KV)

- **Key**: `notebook_id:chat_session`

- **Fields**:
  - `messages[]`: Array of user/AI message pairs
  - `created_at`: Timestamp
  - `last_updated`: Timestamp
  - `notebook_id`: Reference to parent notebook

- **Retention**: 30 days, auto-expire

#### AI Request Logs (Cloudflare D1)

- **Table**: `ai_requests`

- **Fields**:
  - `id`: UUID
  - `notebook_id`: String
  - `prompt_hash`: SHA256 of user prompt (for analytics)
  - `response_time_ms`: Integer
  - `success`: Boolean
  - `error_type`: String (nullable)
  - `created_at`: Timestamp

- **Retention**: 90 days for analytics

#### Generated Diagrams (Embedded in tldraw data)

- **Storage**: Part of existing notebook/canvas data structure

- **Fields**: Diagram type, generated content, source prompt reference

---

## 6. Constraints & Assumptions

### Technical Constraints

- **Runtime**: Cloudflare Workers Edge Runtime (no Node.js APIs)

- **Framework**: Next.js App Router with static export capability

- **LLM Provider**: OpenRouter API (initially GPT-4 or Claude)

- **Diagram Format**: Mermaid syntax converted to tldraw shapes

- **File Upload**: Limited to 5MB via Cloudflare R2

### Business Assumptions

- Users have basic familiarity with diagram concepts

- OpenRouter API will maintain <5s response times 95% of the time

- Mermaid syntax covers 80% of user diagram needs

- Chat context of 10-20 exchanges is sufficient per notebook

### Dependencies

- OpenRouter API availability and rate limits

- Mermaid.js library compatibility with tldraw

- Cloudflare Workers KV eventual consistency acceptable for chat history

---

## 7. Definition of Done

### Development Complete

- [ ] All M0 user stories pass acceptance criteria

- [ ] Unit tests achieve 80% code coverage

- [ ] Integration tests for OpenRouter API with mocks

- [ ] Error handling for all failure modes implemented

- [ ] Feature flag configuration working

- [ ] Performance benchmarks meet NFR targets

### Production Ready

- [ ] Canary deployment successful (5% traffic for 24 hours)

- [ ] Monitoring dashboards configured and alerting functional

- [ ] Rollback procedure tested and documented

- [ ] Security review completed (API key handling, rate limiting)

- [ ] Analytics tracking implemented and verified

- [ ] User documentation updated

### Success Validation

- [ ] Beta users successfully generate diagrams in 80% of attempts

- [ ] Average time-to-first-diagram under 30 seconds

- [ ] No critical performance regressions on existing features

- [ ] Error rate below 5% in production for 48 hours

---

## 8. Technical Architecture Notes

### API Flow

1. User submits prompt via chat interface
2. Next.js API route validates and forwards to Cloudflare Worker
3. Worker calls OpenRouter API with structured prompt
4. Response processed and converted to Mermaid syntax
5. Frontend renders Mermaid as tldraw shapes
6. Chat history persisted to KV store

### Error Handling Strategy

- **Network Errors**: Retry with exponential backoff (max 3 attempts)

- **API Rate Limits**: Queue requests with user feedback

- **Invalid AI Output**: Parse validation with helpful error messages

- **Timeout**: 10-second hard timeout with graceful failure

### Monitoring Strategy

- Real User Monitoring (RUM) for performance tracking

- Custom metrics for AI request success/failure rates

- Cloudflare Analytics for geographic usage patterns

- Error tracking with sanitized context for debugging