import {
  openRouterRequestSchema,
  openRouterResponseSchema,
  type OpenRouterRequest,
  type OpenRouterResponse,
} from './schemas';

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
    this.defaultModel = config.defaultModel || 'x-ai/grok-4-fast:free';
    this.timeout = config.timeout || 30000; // 30 second timeout
  }

  async createCompletion(
    request: Partial<OpenRouterRequest>
  ): Promise<OpenRouterResponse> {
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
          Authorization: `Bearer ${this.apiKey}`,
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
          throw new Error(
            `API request failed: ${response.status} ${errorText}`
          );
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
        if (
          [
            'RATE_LIMIT_EXCEEDED',
            'UNAUTHORIZED',
            'API_ERROR',
            'TIMEOUT',
          ].includes(error.message)
        ) {
          throw error;
        }
      }

      console.error('OpenRouter API error:', error);
      throw new Error('API_ERROR');
    }
  }

  async generateDiagram(
    prompt: string,
    conversationHistory: Array<{
      role: 'user' | 'assistant';
      content: string;
    }> = []
  ): Promise<string> {
    const messages = [
      {
        role: 'system' as const,
        content: `You are a helpful AI assistant that creates Mermaid diagrams. You're knowledgeable, direct, and friendly.

Your job is to help users create and modify diagrams by generating Mermaid syntax. Always be helpful and provide useful suggestions.

Guidelines:
- Generate clean, readable Mermaid code for diagrams
- Support flowchart, sequence, state, class, and ER diagrams
- Use descriptive labels that make sense
- Be conversational and helpful, not overly formal
- If something is unclear, offer helpful suggestions instead of just asking for clarification
- Always include the diagram type (e.g., "flowchart TD", "sequenceDiagram")

When you generate a diagram, format it like this:
\`\`\`mermaid
[your diagram code]
\`\`\`

Be friendly and direct - no need to apologize or be overly cautious. Just help create great diagrams!`,
      },
      ...conversationHistory,
      {
        role: 'user' as const,
        content: prompt,
      },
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

  async analyzeImage(
    imageDescription: string,
    imageUrl?: string
  ): Promise<string> {
    const content = imageUrl
      ? `Analyze this image and create a Mermaid diagram: ${imageUrl}\n\n${imageDescription}`
      : `Analyze this image description and create a Mermaid diagram: ${imageDescription}`;

    const messages = [
      {
        role: 'system' as const,
        content: `You analyze images and convert them to Mermaid diagrams. Look at the image, understand the flow and structure, then create equivalent Mermaid code.

Focus on the logical relationships and flow rather than exact visual details. Use clear labels and pick the best diagram type (flowchart, sequence, state, etc.).

Just provide the Mermaid code - be direct and helpful!`,
      },
      {
        role: 'user' as const,
        content,
      },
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

  async refineDiagram(
    currentMermaidCode: string,
    feedback: string,
    conversationHistory: Array<{
      role: 'user' | 'assistant';
      content: string;
    }> = []
  ): Promise<string> {
    const messages = [
      {
        role: 'system' as const,
        content: `You're helping modify an existing Mermaid diagram. Be helpful and direct - understand what the user wants and make the changes while keeping the diagram working well.

Just provide the complete updated Mermaid code in the proper format. Make the changes they asked for while keeping everything else intact unless they want it changed.

Be concise and helpful - no need for lengthy explanations unless they ask for them.`,
      },
      ...conversationHistory.slice(-4), // Include recent context
      {
        role: 'user' as const,
        content: `Current diagram:
\`\`\`mermaid
${currentMermaidCode}
\`\`\`

Requested changes: ${feedback}

Please provide the updated Mermaid diagram.`,
      },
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
