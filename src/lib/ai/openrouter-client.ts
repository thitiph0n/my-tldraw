import { openRouterRequestSchema, openRouterResponseSchema, type OpenRouterRequest, type OpenRouterResponse } from './schemas';

interface OpenRouterClientConfig {
  apiKey: string;
  baseUrl?: string;
  defaultModel?: string;
  timeout?: number;
}

export class OpenRouterClient {
  private apiKey: string;
  private baseUrl: string;
  private defaultModel: string;
  private timeout: number;

  constructor(config: OpenRouterClientConfig) {
    this.apiKey = config.apiKey;
    this.baseUrl = config.baseUrl || 'https://openrouter.ai/api/v1';
    this.defaultModel = config.defaultModel || 'anthropic/claude-3-haiku';
    this.timeout = config.timeout || 30000; // 30 second timeout
  }

  async createCompletion(request: Partial<OpenRouterRequest>): Promise<OpenRouterResponse> {
    // Validate and merge with defaults
    const validatedRequest = openRouterRequestSchema.parse({
      model: this.defaultModel,
      ...request,
    });

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'https://draw.thitiphon.me',
          'X-Title': 'My TLDraw - AI Diagram Generator',
        },
        body: JSON.stringify(validatedRequest),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorText = await response.text();

        // Handle specific OpenRouter errors
        if (response.status === 429) {
          throw new Error('RATE_LIMIT_EXCEEDED');
        } else if (response.status === 401) {
          throw new Error('UNAUTHORIZED');
        } else if (response.status >= 500) {
          throw new Error('API_ERROR');
        } else {
          throw new Error(`API request failed: ${response.status} ${errorText}`);
        }
      }

      const data = await response.json();
      return openRouterResponseSchema.parse(data);

    } catch (error) {
      clearTimeout(timeoutId);

      if (error instanceof Error) {
        if (error.name === 'AbortError') {
          throw new Error('TIMEOUT');
        }

        // Re-throw known error types
        if (['RATE_LIMIT_EXCEEDED', 'UNAUTHORIZED', 'API_ERROR', 'TIMEOUT'].includes(error.message)) {
          throw error;
        }
      }

      console.error('OpenRouter API error:', error);
      throw new Error('API_ERROR');
    }
  }

  async generateDiagram(prompt: string, conversationHistory: Array<{ role: 'user' | 'assistant'; content: string }> = []): Promise<string> {
    const messages = [
      {
        role: 'system' as const,
        content: `You are an expert diagram generator that converts natural language descriptions into Mermaid syntax. You specialize in creating clear, well-structured diagrams.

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

If you cannot create a diagram, explain why and suggest how the user can improve their request.`
      },
      ...conversationHistory,
      {
        role: 'user' as const,
        content: prompt
      }
    ];

    const response = await this.createCompletion({
      messages,
      max_tokens: 2000,
      temperature: 0.1,
    });

    if (!response.choices || response.choices.length === 0) {
      throw new Error('No response from AI model');
    }

    return response.choices[0].message.content;
  }

  async analyzeImage(imageDescription: string, imageUrl?: string): Promise<string> {
    const content = imageUrl
      ? `Analyze this image and create a Mermaid diagram: ${imageUrl}\n\n${imageDescription}`
      : `Analyze this image description and create a Mermaid diagram: ${imageDescription}`;

    const messages = [
      {
        role: 'system' as const,
        content: `You are an expert at analyzing images and converting them into structured Mermaid diagrams.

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

Respond with the Mermaid code in the same format as the diagram generator.`
      },
      {
        role: 'user' as const,
        content
      }
    ];

    const response = await this.createCompletion({
      messages,
      max_tokens: 2000,
      temperature: 0.1,
    });

    if (!response.choices || response.choices.length === 0) {
      throw new Error('No response from AI model');
    }

    return response.choices[0].message.content;
  }

  async refineDiagram(currentMermaidCode: string, feedback: string, conversationHistory: Array<{ role: 'user' | 'assistant'; content: string }> = []): Promise<string> {
    const messages = [
      {
        role: 'system' as const,
        content: `You are helping refine an existing Mermaid diagram based on user feedback. You have access to the current diagram and the user's requested changes.

Your task:
1. Understand the requested modification
2. Apply the change while maintaining diagram integrity
3. Ensure the modified diagram still follows Mermaid syntax rules
4. Preserve existing elements unless specifically asked to change them

Always provide the complete updated Mermaid code, not just the changes.`
      },
      ...conversationHistory.slice(-4), // Include recent context
      {
        role: 'user' as const,
        content: `Current diagram:
\`\`\`mermaid
${currentMermaidCode}
\`\`\`

Requested changes: ${feedback}

Please provide the updated Mermaid diagram.`
      }
    ];

    const response = await this.createCompletion({
      messages,
      max_tokens: 2000,
      temperature: 0.1,
    });

    if (!response.choices || response.choices.length === 0) {
      throw new Error('No response from AI model');
    }

    return response.choices[0].message.content;
  }
}