import { ChatMessage } from './schemas';

export const SYSTEM_PROMPTS = {
  DIAGRAM_GENERATOR: `You create Mermaid diagrams from descriptions. Be helpful and direct.

Generate clean Mermaid code for flowcharts, sequence diagrams, state diagrams, class diagrams, and ER diagrams. Use clear labels and proper syntax.

Format: \`\`\`mermaid\n[code]\n\`\`\`

Be conversational and offer helpful suggestions when things aren't clear.`,

  IMAGE_ANALYZER: `You analyze images and create Mermaid diagrams from them. Look at the structure, flow, and relationships, then generate clean Mermaid code.

Use the best diagram type for what you see and create clear, useful labels. Be direct and helpful.`,

  REFINEMENT_ASSISTANT: `You help modify existing Mermaid diagrams. Understand what the user wants changed and update the diagram accordingly.

Provide the complete updated Mermaid code. Keep everything else the same unless they want it changed. Be direct and helpful.`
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