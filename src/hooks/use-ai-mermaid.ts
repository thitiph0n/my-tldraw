'use client';

import { useState, useCallback } from 'react';

// Helper function to clean mermaid code
const cleanMermaidCode = (code: string): string => {
  let cleanCode = code.trim();

  // Remove markdown code blocks if they exist
  const codeBlockMatch = cleanCode.match(/```mermaid\s*([\s\S]*?)\s*```/i);
  if (codeBlockMatch) {
    cleanCode = codeBlockMatch[1].trim();
  }

  // Remove any remaining backticks at the start/end
  cleanCode = cleanCode.replace(/^```\w*\s*/, '').replace(/\s*```$/, '').trim();

  return cleanCode;
};

interface UseAiMermaidOptions {
  onSuccess?: (mermaidCode: string) => void;
  onError?: (error: string) => void;
}

interface UseAiMermaidReturn {
  addMermaidCode: (mermaidCode: string) => void;
  isProcessing: boolean;
  error: string | null;
  clearError: () => void;
}

export function useAiMermaid(options: UseAiMermaidOptions = {}): UseAiMermaidReturn {
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addMermaidCode = useCallback((mermaidCode: string) => {
    if (!mermaidCode.trim()) {
      setError('No mermaid code provided');
      options.onError?.('No mermaid code provided');
      return;
    }

    setIsProcessing(true);
    setError(null);

    try {
      // Clean the mermaid code first
      const cleanCode = cleanMermaidCode(mermaidCode);

      if (!cleanCode) {
        throw new Error('No valid mermaid code found after cleaning');
      }

      // Validate that it's proper mermaid syntax (basic check)
      const trimmedCode = cleanCode.trim();
      if (!trimmedCode.includes('graph') &&
          !trimmedCode.includes('flowchart') &&
          !trimmedCode.includes('sequenceDiagram') &&
          !trimmedCode.includes('classDiagram') &&
          !trimmedCode.includes('gantt') &&
          !trimmedCode.includes('pie') &&
          !trimmedCode.includes('gitgraph') &&
          !trimmedCode.includes('erDiagram') &&
          !trimmedCode.includes('journey')) {
        throw new Error('Invalid mermaid diagram type. Please ensure the code starts with a valid mermaid diagram type (graph, flowchart, sequenceDiagram, etc.)');
      }

      options.onSuccess?.(cleanCode);
    } catch (error) {
      console.error('Error processing mermaid code:', error);

      let errorMessage = 'Failed to process mermaid code';
      if (error instanceof Error) {
        errorMessage = error.message;
      }

      setError(errorMessage);
      options.onError?.(errorMessage);
    } finally {
      setIsProcessing(false);
    }
  }, [options]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    addMermaidCode,
    isProcessing,
    error,
    clearError,
  };
}