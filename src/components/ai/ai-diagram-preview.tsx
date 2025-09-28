'use client';

import { useEffect, useRef, useState } from 'react';
import mermaid from 'mermaid';
import { Button } from '@/components/ui/button';
import { EyeIcon, CodeIcon, AlertTriangleIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface AiDiagramPreviewProps {
  mermaidCode: string;
  className?: string;
}

export function AiDiagramPreview({
  mermaidCode,
  className,
}: AiDiagramPreviewProps) {
  const [isPreviewMode, setIsPreviewMode] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const mermaidRef = useRef<HTMLDivElement>(null);
  const codeRef = useRef<HTMLPreElement>(null);

  useEffect(() => {
    // Initialize Mermaid with configuration
    mermaid.initialize({
      startOnLoad: false,
      theme: 'default',
      themeVariables: {
        primaryColor: '#3b82f6',
        primaryTextColor: '#1f2937',
        primaryBorderColor: '#e5e7eb',
        lineColor: '#6b7280',
        secondaryColor: '#f3f4f6',
        tertiaryColor: '#ffffff',
        fontFamily: '"Inter", sans-serif',
      },
      flowchart: {
        htmlLabels: true,
        curve: 'basis',
        padding: 10,
      },
      sequence: {
        diagramMarginX: 50,
        diagramMarginY: 10,
        actorMargin: 50,
        width: 150,
        height: 65,
        boxMargin: 10,
        boxTextMargin: 5,
        noteMargin: 10,
        messageMargin: 35,
      },
      gantt: {
        titleTopMargin: 25,
        barHeight: 20,
        fontSize: 11,
        gridLineStartPadding: 35,
        leftPadding: 75,
        topPadding: 50,
        rightPadding: 35,
      },
    });
  }, []);

  useEffect(() => {
    if (isPreviewMode && mermaidRef.current) {
      renderMermaidDiagram();
    }
  }, [mermaidCode, isPreviewMode]);

  const renderMermaidDiagram = async () => {
    if (!mermaidRef.current) return;

    setIsLoading(true);
    setError(null);

    try {
      // Clear previous content
      mermaidRef.current.innerHTML = '';

      // Generate unique ID for this diagram
      const diagramId = `mermaid-${Date.now()}-${Math.random()
        .toString(36)
        .substr(2, 9)}`;

      // Validate and render the diagram
      const { svg } = await mermaid.render(diagramId, mermaidCode);

      if (mermaidRef.current) {
        mermaidRef.current.innerHTML = svg;

        // Style the SVG for better appearance
        const svgElement = mermaidRef.current.querySelector('svg');
        if (svgElement) {
          svgElement.style.maxWidth = '100%';
          svgElement.style.height = 'auto';
          svgElement.style.backgroundColor = 'transparent';
        }
      }
    } catch (err) {
      console.error('Mermaid rendering error:', err);
      setError(err instanceof Error ? err.message : 'Failed to render diagram');
    } finally {
      setIsLoading(false);
    }
  };

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(mermaidCode);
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
              {mermaidCode}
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
