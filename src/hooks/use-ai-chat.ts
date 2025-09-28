'use client';

import { useState, useEffect, useCallback } from 'react';
import { ChatMessage, AiChatRequest, AiChatResponse, ErrorResponse } from '@/lib/ai/schemas';

interface UseAiChatOptions {
  initialMessages?: ChatMessage[];
  onError?: (error: string) => void;
}

interface RateLimitInfo {
  remaining: number;
  resetTime: number;
}

interface ChatHistoryResponse {
  success: boolean;
  messages: ChatMessage[];
}

type ChatApiResponse = AiChatResponse | ErrorResponse;

interface UseAiChatReturn {
  messages: ChatMessage[];
  isLoading: boolean;
  error: string | null;
  sendMessage: (message: string, imageUrl?: string, context?: string) => Promise<void>;
  clearMessages: () => Promise<void>;
  clearError: () => void;
  rateLimitInfo: RateLimitInfo | null;
}

export function useAiChat(notebookId: string, options: UseAiChatOptions = {}): UseAiChatReturn {
  const [messages, setMessages] = useState<ChatMessage[]>(options.initialMessages || []);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rateLimitInfo, setRateLimitInfo] = useState<RateLimitInfo | null>(null);

  // Load chat history on mount
  useEffect(() => {
    loadChatHistory();
  }, [notebookId]);

  const loadChatHistory = useCallback(async () => {
    try {
      const response = await fetch(`/api/ai/history/${notebookId}`);

      if (response.ok) {
        const data = await response.json() as ChatHistoryResponse;
        if (data.success && data.messages) {
          setMessages(data.messages);
        }
      } else if (response.status !== 404) {
        // 404 is expected for new notebooks with no history
        console.error('Failed to load chat history:', response.statusText);
      }
    } catch (error) {
      console.error('Error loading chat history:', error);
      // Don't show this error to user as it's not critical
    }
  }, [notebookId]);

  const sendMessage = useCallback(async (message: string, imageUrl?: string, context?: string) => {
    const trimmedMessage = message.trim();
    const normalizedMessage = trimmedMessage || (imageUrl ? 'Please analyze the attached image.' : '');

    if (!normalizedMessage) return;

    setIsLoading(true);
    setError(null);

    // Prepare the final message with context if provided
    let finalMessage = normalizedMessage;
    if (context && context.trim()) {
      if (context.includes('Current drawing contains:')) {
        // This is drawing context from tldraw canvas
        finalMessage = `${context.trim()}\n\nUser request: ${normalizedMessage}`;
      } else {
        // This is mermaid code context
        finalMessage = `Current diagram code:\n\`\`\`mermaid\n${context.trim()}\n\`\`\`\n\nUser request: ${normalizedMessage}`;
      }
    }

    // Create user message
    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: normalizedMessage, // Store original message for display
      timestamp: Date.now(),
      metadata: imageUrl ? { imageUrl } : undefined,
    };

    // Optimistically add user message (check for duplicates)
    setMessages(prev => {
      const existingMessage = prev.find(msg => msg.id === userMessage.id);
      if (existingMessage) {
        console.warn('Duplicate user message detected, skipping:', userMessage.id);
        return prev;
      }
      return [...prev, userMessage];
    });

    try {
      const requestBody: AiChatRequest = {
        notebookId,
        message: finalMessage, // Send enriched message with context
        messageType: imageUrl ? 'image' : 'text',
        imageUrl,
        conversationHistory: [...messages, userMessage],
      };

      const response = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      const data = await response.json() as ChatApiResponse;

      if (response.ok && 'success' in data && data.success) {
        const aiResponse: AiChatResponse = data;

        if (aiResponse.message) {
          // Add AI message to the conversation with required properties
          const completeMessage: ChatMessage = {
            id: aiResponse.message.id,
            content: aiResponse.message.content,
            role: 'assistant' as const,
            timestamp: Date.now(),
            metadata: aiResponse.message.metadata ? {
              ...aiResponse.message.metadata,
              diagramType: aiResponse.message.metadata.diagramType as 'flowchart' | 'sequence' | 'state' | 'entity_relationship' | 'class' | undefined,
            } : undefined,
          };

          // Check for duplicates before adding
          setMessages(prev => {
            const existingMessage = prev.find(msg => msg.id === completeMessage.id);
            if (existingMessage) {
              console.warn('Duplicate message detected, skipping:', completeMessage.id);
              return prev;
            }
            return [...prev, completeMessage];
          });
        }

        if (aiResponse.rateLimitInfo) {
          setRateLimitInfo(aiResponse.rateLimitInfo);
        }
      } else {
        // Handle API errors
        const errorMessage = 'error' in data && typeof data.error === 'string'
          ? data.error
          : 'Failed to send message';

        setError(errorMessage);
        options.onError?.(errorMessage);

        // Remove optimistic user message on error
        setMessages(prev => prev.slice(0, -1));

        // Handle rate limiting if data is ErrorResponse
        if ('code' in data && data.code === 'RATE_LIMIT_EXCEEDED' && 'retryAfter' in data && data.retryAfter) {
          setRateLimitInfo({
            remaining: 0,
            resetTime: data.retryAfter,
          });
        }
      }
    } catch (error) {
      console.error('Error sending message:', error);
      const errorMessage = error instanceof Error ? error.message : 'Network error occurred';

      setError(errorMessage);
      options.onError?.(errorMessage);

      // Remove optimistic user message on error
      setMessages(prev => prev.slice(0, -1));
    } finally {
      setIsLoading(false);
    }
  }, [notebookId, messages, options]);

  const clearMessages = useCallback(async () => {
    try {
      // Call API to clear chat history from database
      const response = await fetch(`/api/ai/history/${notebookId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error('Failed to clear chat history');
      }

      // Clear local state only after successful API call
      setMessages([]);
      setError(null);
    } catch (error) {
      console.error('Failed to clear chat history:', error);
      // Still clear local state even if API call fails
      setMessages([]);
      setError(null);
      options.onError?.('Failed to clear chat history from server, but cleared locally');
    }
  }, [notebookId, options]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  // Update rate limit info when it expires
  useEffect(() => {
    if (!rateLimitInfo || rateLimitInfo.remaining > 0) return;

    const timeUntilReset = rateLimitInfo.resetTime - Date.now();
    if (timeUntilReset <= 0) {
      setRateLimitInfo(null);
      return;
    }

    const timeout = setTimeout(() => {
      setRateLimitInfo(null);
    }, timeUntilReset);

    return () => clearTimeout(timeout);
  }, [rateLimitInfo]);

  return {
    messages,
    isLoading,
    error,
    sendMessage,
    clearMessages,
    clearError,
    rateLimitInfo,
  };
}
