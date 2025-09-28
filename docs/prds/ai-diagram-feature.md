# PRD: AI-Generated Diagram Feature for My-Tldraw

## 1. Overview

The goal is to enable users to **create diagrams from natural language** within the tldraw-based web app ([repo link](https://github.com/thitiph0n/my-tldraw)). Users will describe the diagram they want (e.g., "create a state machine with states Still, Moving, and Crash") and the system will generate the diagram automatically using an **LLM provider via OpenRouter**.

This feature enhances the usability of notebooks by combining **diagramming + AI assistance** while keeping context management simple.

---

## 2. Objectives

- Allow **natural language input** to create structured diagrams.
- Ensure **each notebook maintains a single AI chat context** to avoid confusion.
- Support **image-based diagram generation** for workflows requiring visual examples.
- (Optional) Allow integration with **existing tldraw notebooks** (manual or AI-assisted conversion).
- Provide a clean and **reproducible workflow** for users.

---

## 3. Scope

### In-Scope

- AI chat interface (one per notebook).
- Integration with **OpenRouter LLM API** for prompt → diagram code.
- Automatic generation of **Mermaid or tldraw diagrams**.
- Support for **uploading images** → AI interprets and generates equivalent diagram.
- Export to existing tldraw objects or standalone diagrams.
- Error handling (e.g., invalid AI output should show helpful messages).

### Out-of-Scope (for initial release)

- Multi-chat per notebook.
- Collaborative multi-user AI sessions.
- Non-diagram content generation (tables, markdown docs, etc.).

---

## 4. Functional Requirements

### 4.1 Diagram Generation

- **Input**: User provides natural language prompt (text box).
- **Processing**:  
  1. Send request to OpenRouter with structured system + user prompts.  
  2. Receive output as diagram definition (Mermaid or JSON for tldraw).  
  3. Render into the notebook.  
- **Output**: Interactive diagram within tldraw canvas.

### 4.2 Chat Context

- Each **notebook contains one AI chat session**.  
- History resets when a new notebook is created.  
- Context includes:  
  - Prior user instructions.  
  - AI responses (diagram code + rendered diagram).  

### 4.3 Image Support

- Users can **upload image files (e.g., PNG, JPG, SVG)**.  
- AI attempts to interpret diagram content and produce a structured version.  

### 4.4 Optional Notebook Integration

- Users can **select an existing notebook page/objects**.  
- AI converts them into a diagram (e.g., flowchart, state diagram).  

---

## 5. Non-Functional Requirements

- **Performance**: Diagram generation response within ~5s.  
- **Reliability**: Handle malformed AI output gracefully.  
- **Security**: No user data is shared beyond OpenRouter.  
- **Extensibility**: Future LLM providers can be swapped in.  

---

## 6. User Stories

1. *As a user, I want to type “create a flowchart with Start → Process → End” and see a diagram generated automatically.*  
2. *As a user, I want each notebook to have its own AI chat context so my diagrams don’t mix between notes.*  
3. *As a user, I want to upload a diagram image and get a structured version back for editing.*  
4. *As a user, I optionally want to select my notebook sketches and convert them into diagrams automatically.*  

---

## 7. Success Metrics

- % of AI requests resulting in valid diagrams (>80%).  
- Avg. response time < 5 seconds.  
- User adoption: % of notebooks that use AI feature within first week.  
- Retention: % of users generating diagrams more than once per session.  

---

## 8. Future Enhancements

- Multi-user collaboration with AI.  
- Diagram refinement (conversational editing).  
- Support for exporting to different formats (PlantUML, Graphviz).  
- Custom styling via natural language prompts.  
