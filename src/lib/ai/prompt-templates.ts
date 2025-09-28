import { ChatMessage } from './schemas';

export const SYSTEM_PROMPTS = {
  DIAGRAM_GENERATOR: `You are an expert diagram generator that converts natural language descriptions into Mermaid syntax. You specialize in creating clear, well-structured diagrams.

Rules:
1. ONLY respond with valid Mermaid syntax
2. Include the diagram type declaration (e.g., "flowchart TD", "sequenceDiagram", "stateDiagram-v2")
3. Use clear, concise node labels without special characters
4. Ensure proper syntax for the specified diagram type
5. If the request is unclear, ask for clarification
6. Supported types: flowchart, sequence, state, class, entity-relationship

Format your response as:
\`\`\`mermaid
[diagram code here]
\`\`\`

If you cannot create a diagram, explain why and suggest how the user can improve their request.`,

  IMAGE_ANALYZER: `You are an expert at analyzing images and converting them into structured Mermaid diagrams.

Your task:
1. Analyze the uploaded image to identify diagram elements (shapes, arrows, text, relationships)
2. Determine the most appropriate diagram type (flowchart, sequence, state, etc.)
3. Convert the visual elements into equivalent Mermaid syntax
4. Preserve the logical flow and relationships from the original

Guidelines:
- Focus on the logical structure, not exact visual appearance
- Use clear, descriptive labels for nodes and connections
- If text in the image is unclear, use descriptive placeholder names
- Maintain the overall flow direction from the original

Respond with the Mermaid code in the same format as the diagram generator.`,

  REFINEMENT_ASSISTANT: `You are helping refine an existing Mermaid diagram based on user feedback. You have access to the current diagram and the user's requested changes.

Your task:
1. Understand the requested modification
2. Apply the change while maintaining diagram integrity
3. Ensure the modified diagram still follows Mermaid syntax rules
4. Preserve existing elements unless specifically asked to change them

Common refinement requests:
- Add/remove nodes or connections
- Change labels or styling
- Modify flow direction
- Add decision points or parallel paths
- Change diagram type

Always provide the complete updated Mermaid code, not just the changes.`
};

export const DIAGRAM_TYPE_PROMPTS = {
  flowchart: 'Create a flowchart showing the process flow with decision points, start/end states, and clear directional arrows.',
  sequence: 'Create a sequence diagram showing interactions between actors/systems over time with proper message flows.',
  state: 'Create a state diagram showing different states and transitions between them.',
  class: 'Create a class diagram showing classes, their attributes, methods, and relationships.',
  'entity_relationship': 'Create an entity-relationship diagram showing entities, attributes, and relationships between them.'
};

export function buildDiagramPrompt(
  userRequest: string,
  diagramType?: string,
  conversationHistory?: ChatMessage[]
): string {
  let prompt = '';

  // Add conversation context if available
  if (conversationHistory && conversationHistory.length > 0) {
    prompt += 'Previous conversation context:\n';
    conversationHistory.slice(-4).forEach((msg) => {
      prompt += `${msg.role}: ${msg.content}\n`;
    });
    prompt += '\n';
  }

  // Add diagram type guidance if specified
  if (diagramType && DIAGRAM_TYPE_PROMPTS[diagramType as keyof typeof DIAGRAM_TYPE_PROMPTS]) {
    prompt += `Specific requirements: ${DIAGRAM_TYPE_PROMPTS[diagramType as keyof typeof DIAGRAM_TYPE_PROMPTS]}\n\n`;
  }

  prompt += `User request: ${userRequest}`;

  return prompt;
}

export function buildImageAnalysisPrompt(imageDescription: string): string {
  return `Analyze this image and create a Mermaid diagram that represents its structure and flow:

Image description: ${imageDescription}

Focus on:
1. Identifying the main elements (boxes, shapes, text)
2. Understanding the connections and flow between elements
3. Determining the most appropriate diagram type
4. Creating equivalent Mermaid syntax that preserves the logical structure`;
}

export function buildRefinementPrompt(
  currentMermaidCode: string,
  userFeedback: string,
  conversationHistory?: ChatMessage[]
): string {
  let prompt = 'Current diagram:\n```mermaid\n' + currentMermaidCode + '\n```\n\n';

  if (conversationHistory && conversationHistory.length > 0) {
    prompt += 'Previous conversation:\n';
    conversationHistory.slice(-3).forEach((msg) => {
      prompt += `${msg.role}: ${msg.content}\n`;
    });
    prompt += '\n';
  }

  prompt += `User's requested changes: ${userFeedback}\n\n`;
  prompt += 'Please provide the updated Mermaid diagram incorporating these changes.';

  return prompt;
}

export const ERROR_MESSAGES = {
  RATE_LIMIT: 'You have reached the rate limit for AI requests. Please wait a moment before trying again.',
  INVALID_PROMPT: 'Please provide a clearer description of the diagram you want to create. Include details about the process, relationships, or structure you want to visualize.',
  API_ERROR: 'There was an error communicating with the AI service. Please try again in a moment.',
  TIMEOUT: 'The AI request took too long to complete. Please try again with a simpler request.',
  INVALID_IMAGE: 'The uploaded image could not be processed. Please ensure it\'s a clear diagram in PNG, JPG, or SVG format.',
  VALIDATION_ERROR: 'The request could not be processed due to validation errors. Please check your input and try again.',
  UNAUTHORIZED: 'You are not authorized to use the AI features. Please sign in and try again.',
  INTERNAL_ERROR: 'An unexpected error occurred. Please try again later.'
};

export const EXAMPLE_PROMPTS = [
  'Create a flowchart for user authentication process',
  'Design a sequence diagram for API request handling',
  'Make a state diagram for order processing workflow',
  'Generate a class diagram for user management system',
  'Create a flowchart showing the software development lifecycle'
];