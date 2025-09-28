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
  sendMessage: (message: string, imageUrl?: string) => Promise<void>;
  clearMessages: () => void;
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

  const sendMessage = useCallback(async (message: string, imageUrl?: string) => {
    const trimmedMessage = message.trim();
    const normalizedMessage = trimmedMessage || (imageUrl ? 'Please analyze the attached image.' : '');

    if (!normalizedMessage) return;

    setIsLoading(true);
    setError(null);

    // Create user message
    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: normalizedMessage,
      timestamp: Date.now(),
      metadata: imageUrl ? { imageUrl } : undefined,
    };

    // Optimistically add user message
    setMessages(prev => [...prev, userMessage]);

    try {
      const requestBody: AiChatRequest = {
        notebookId,
        message: normalizedMessage,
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
          setMessages(prev => [...prev, completeMessage]);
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

  const clearMessages = useCallback(() => {
    setMessages([]);
    setError(null);
  }, []);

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
