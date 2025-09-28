'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import mermaid from 'mermaid';
import { Button } from '@/components/ui/button';
import { EyeIcon, CodeIcon, AlertTriangleIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface AiDiagramPreviewProps {
  mermaidCode: string;
  className?: string;
}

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

export function AiDiagramPreview({
  mermaidCode,
  className,
}: AiDiagramPreviewProps) {
  const [isPreviewMode, setIsPreviewMode] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const mermaidRef = useRef<HTMLDivElement>(null);
  const codeRef = useRef<HTMLPreElement>(null);

  // Don't initialize mermaid here - it should already be initialized by the main editor
  // useEffect(() => {
  //   // Mermaid initialization is handled by the main editor
  // }, []);

  const renderMermaidDiagram = useCallback(async () => {
    if (!mermaidRef.current) {
      console.log('No mermaid ref found');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      // Clear previous content
      mermaidRef.current.innerHTML = '';

      // Clean and validate mermaid code
      const cleanCode = cleanMermaidCode(mermaidCode);

      console.log('AI Preview - Original mermaid code:', mermaidCode);
      console.log('AI Preview - Cleaned mermaid code:', cleanCode);

      if (!cleanCode) {
        throw new Error('No mermaid code found after cleaning');
      }

      // Generate unique ID for this diagram
      const diagramId = `ai-preview-${Date.now()}-${Math.random()
        .toString(36)
        .substr(2, 9)}`;

      console.log('AI Preview - Rendering with ID:', diagramId);

      // Don't re-initialize mermaid - use existing configuration from main editor
      // Validate and render the diagram
      const { svg } = await mermaid.render(diagramId, cleanCode);

      console.log('AI Preview - Rendered SVG length:', svg.length);

      if (mermaidRef.current) {
        mermaidRef.current.innerHTML = svg;

        // Style the SVG for better appearance
        const svgElement = mermaidRef.current.querySelector('svg');
        if (svgElement) {
          svgElement.style.maxWidth = '100%';
          svgElement.style.height = 'auto';
          svgElement.style.backgroundColor = 'transparent';
          console.log('AI Preview - SVG styled successfully');
        } else {
          console.warn('AI Preview - No SVG element found in rendered content');
        }
      }
    } catch (err) {
      console.error('AI Preview - Mermaid rendering error:', err);
      setError(err instanceof Error ? err.message : 'Failed to render diagram');
    } finally {
      setIsLoading(false);
    }
  }, [mermaidCode]);

  useEffect(() => {
    if (isPreviewMode && mermaidRef.current && mermaidCode) {
      renderMermaidDiagram();
    }
  }, [mermaidCode, isPreviewMode, renderMermaidDiagram]);


  const copyCode = async () => {
    try {
      const cleanCode = cleanMermaidCode(mermaidCode);
      await navigator.clipboard.writeText(cleanCode);
    } catch (error) {
      console.error('Failed to copy code:', error);
    }
  };

  return (
    <div className={cn('w-full', className)}>
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 bg-green-500 rounded-full" />
          <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
            Generated Diagram
          </span>
        </div>

        <div className="flex items-center gap-1">
          <Button
            onClick={() => setIsPreviewMode(true)}
            size="sm"
            variant={isPreviewMode ? 'default' : 'ghost'}
            className="h-6 px-2"
          >
            <EyeIcon className="w-3 h-3" />
            <span className="ml-1 text-xs">Preview</span>
          </Button>
          <Button
            onClick={() => setIsPreviewMode(false)}
            size="sm"
            variant={!isPreviewMode ? 'default' : 'ghost'}
            className="h-6 px-2"
          >
            <CodeIcon className="w-3 h-3" />
            <span className="ml-1 text-xs">Code</span>
          </Button>
        </div>
      </div>

      {/* Content */}
      <div className="border border-gray-200 dark:border-zinc-600 rounded-lg overflow-hidden bg-white dark:bg-zinc-800">
        {isPreviewMode ? (
          <div className="p-4">
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400">
                  <div className="w-4 h-4 border-2 border-gray-300 border-t-blue-600 rounded-full animate-spin" />
                  <span className="text-sm">Rendering diagram...</span>
                </div>
              </div>
            ) : error ? (
              <div className="flex items-center gap-2 py-4 text-red-600 dark:text-red-400">
                <AlertTriangleIcon className="w-4 h-4 flex-shrink-0" />
                <div>
                  <p className="text-sm font-medium">
                    Failed to render diagram
                  </p>
                  <p className="text-xs text-red-500 dark:text-red-400 mt-1">
                    {error}
                  </p>
                </div>
              </div>
            ) : (
              <div
                ref={mermaidRef}
                className="flex justify-center items-center min-h-[100px] w-full overflow-auto"
              />
            )}
          </div>
        ) : (
          <div className="relative">
            <pre
              ref={codeRef}
              className="p-4 text-xs text-gray-800 dark:text-gray-200 bg-gray-50 dark:bg-zinc-900 overflow-auto max-h-40 whitespace-pre-wrap font-mono"
            >
              {cleanMermaidCode(mermaidCode)}
            </pre>
            <Button
              onClick={copyCode}
              size="sm"
              variant="ghost"
              className="absolute top-2 right-2 h-6 px-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
            >
              <CodeIcon className="w-3 h-3" />
              <span className="ml-1 text-xs">Copy</span>
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
