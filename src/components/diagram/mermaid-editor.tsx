'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent, PointerEvent as ReactPointerEvent } from 'react';
import dynamic from 'next/dynamic';
import mermaid from 'mermaid';
import { useRouter } from 'next/navigation';
import { useTheme } from 'next-themes';
import { TransformWrapper, TransformComponent } from 'react-zoom-pan-pinch';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import {
  ArrowLeftIcon,
  CheckIcon,
  PencilIcon,
  RotateCcwIcon,
  SaveIcon,
  XIcon,
  ZoomInIcon,
  ZoomOutIcon,
  RotateCwIcon,
  MessageSquareIcon,
} from 'lucide-react';

// Dynamically import Monaco Editor to avoid SSR issues
const MonacoEditor = dynamic(() => import('@monaco-editor/react'), {
  ssr: false,
  loading: () => (
    <div className="flex-1 flex items-center justify-center bg-gray-50 dark:bg-gray-900">
      <div className="text-gray-500 dark:text-gray-400">Loading editor...</div>
    </div>
  ),
});

// Import AI components
import { AiChatPanel } from '@/components/ai/ai-chat-panel';
import { AiErrorBoundary } from '@/components/ai/ai-error-boundary';
import { useAiMermaid } from '@/hooks/use-ai-mermaid';

interface MermaidDiagramData {
  code: string;
  theme?: string;
}

interface MermaidEditorProps {
  projectId: string;
  projectName: string;
  initialData?: MermaidDiagramData | null;
}

const DEFAULT_CODE = `graph TD
  A[Start] --> B{Decision}
  B -->|Yes| C[Keep going]
  B -->|No| D[Stop]
`;

const THEMES = ['default', 'forest', 'dark', 'neutral'] as const;
type MermaidTheme = (typeof THEMES)[number];

// Monaco Editor theme mapping
const getMonacoTheme = (isDark: boolean) => (isDark ? 'vs-dark' : 'vs-light');

// Mermaid theme mapping based on app theme
const getMermaidTheme = (isDark: boolean, selectedTheme: MermaidTheme) => {
  if (selectedTheme === 'dark') return 'dark';
  if (selectedTheme === 'default' && isDark) return 'dark';
  return selectedTheme;
};

export function MermaidEditor({
  projectId,
  projectName,
  initialData,
}: MermaidEditorProps) {
  const router = useRouter();
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const isDarkMode = mounted ? resolvedTheme === 'dark' : false;

  const [code, setCode] = useState(initialData?.code || DEFAULT_CODE);
  const [theme, setTheme] = useState<MermaidTheme>(
    (initialData?.theme as MermaidTheme) &&
      THEMES.includes(initialData?.theme as MermaidTheme)
      ? (initialData?.theme as MermaidTheme)
      : 'default'
  );
  const [editorMounted, setEditorMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);
  const [renderedSvg, setRenderedSvg] = useState<string>('');
  const [renderError, setRenderError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isDirty, setIsDirty] = useState(false);
  const [isEditingName, setIsEditingName] = useState(false);
  const [editedName, setEditedName] = useState(projectName);
  const [previewBackground, setPreviewBackground] = useState<string>('#ffffff');
  const [isAiPanelOpen, setIsAiPanelOpen] = useState(false);

  useEffect(() => {
    setEditedName(projectName);
  }, [projectName]);

  // AI mermaid integration
  const { addMermaidCode, isProcessing } = useAiMermaid({
    onSuccess: (mermaidCode) => {
      setCode(mermaidCode);
      setIsDirty(true);
      setSaveError(null);
    },
    onError: (error) => {
      console.error('Failed to add mermaid diagram:', error);
    },
  });

  // Handle AI diagram addition
  const handleDiagramAdd = useCallback((mermaidCode: string, messageId: string) => {
    addMermaidCode(mermaidCode);
  }, [addMermaidCode]);

  // Toggle AI panel
  const handleToggleAiPanel = () => {
    setIsAiPanelOpen(!isAiPanelOpen);
  };

  useEffect(() => {
    const effectiveTheme = getMermaidTheme(isDarkMode, theme);
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: 'loose',
      theme: effectiveTheme,
      darkMode: isDarkMode,
    });
  }, [theme, isDarkMode]);

  useEffect(() => {
    let cancelled = false;
    const effectiveTheme = getMermaidTheme(isDarkMode, theme);
    const fallbackBackground =
      effectiveTheme === 'dark' ? '#333333' : '#ffffff';

    setPreviewBackground(fallbackBackground);
    const timeout = window.setTimeout(async () => {
      const renderId = `mermaid-diagram-${Date.now()}`;
      const cleanupMermaidArtifacts = () => {
        const idsToRemove = [renderId, `i${renderId}`, `d${renderId}`];
        idsToRemove.forEach((targetId) => {
          const element = document.getElementById(targetId);
          if (element) {
            element.remove();
          }
        });
      };
      try {
        const { svg } = await mermaid.render(renderId, code);
        if (!cancelled) {
          setRenderedSvg(svg);
          setRenderError(null);
          const siteConfig = mermaid.mermaidAPI?.getSiteConfig?.();
          const backgroundColor = siteConfig?.themeVariables?.background;
          setPreviewBackground(backgroundColor ?? fallbackBackground);
        }
        cleanupMermaidArtifacts();
      } catch (error) {
        if (!cancelled) {
          setRenderError(
            (error as Error).message ?? 'Failed to render diagram'
          );
          setPreviewBackground(fallbackBackground);
        }
        cleanupMermaidArtifacts();
      }
    }, 250);

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
    };
  }, [code, theme, isDarkMode]);

  const handleSave = useCallback(async () => {
    if (isSaving) return;

    setIsSaving(true);
    setSaveError(null);

    try {
      const response = await fetch('/api/diagrams/save', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          projectId,
          data: {
            code,
            theme,
          },
        }),
      });

      if (!response.ok) {
        throw new Error(`Save failed: ${response.statusText}`);
      }

      setLastSaved(new Date());
      setIsDirty(false);
    } catch (error) {
      console.error('Failed to save diagram:', error);
      setSaveError((error as Error).message ?? 'Failed to save diagram');
    } finally {
      setIsSaving(false);
    }
  }, [code, projectId, theme, isSaving]);

  useEffect(() => {
    if (!isDirty) return;
    const interval = window.setInterval(() => {
      void handleSave();
    }, 30000);

    return () => window.clearInterval(interval);
  }, [handleSave, isDirty]);

  useEffect(() => {
    const beforeUnload = () => {
      if (isDirty) {
        void handleSave();
      }
    };

    window.addEventListener('beforeunload', beforeUnload);
    return () => window.removeEventListener('beforeunload', beforeUnload);
  }, [handleSave, isDirty]);

  const handleStartEditing = () => {
    setIsEditingName(true);
    setEditedName(projectName);
  };

  const handleSaveName = async () => {
    if (!editedName.trim()) return;

    try {
      const response = await fetch(`/api/projects/${projectId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: editedName.trim(),
        }),
      });

      if (response.ok) {
        setIsEditingName(false);
        setEditedName(editedName.trim());
        router.refresh();
      } else {
        console.error('Failed to update project name');
      }
    } catch (error) {
      console.error('Error updating project name:', error);
    }
  };

  const handleCancelEditing = () => {
    setIsEditingName(false);
    setEditedName(projectName);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      void handleSaveName();
    }
    if (event.key === 'Escape') {
      handleCancelEditing();
    }
  };

  const handleReset = () => {
    setCode(DEFAULT_CODE);
    setSaveError(null);
    setIsDirty(true);
  };

  const preview = useMemo(() => {
    if (!renderedSvg) return { __html: '' };

    const normalizeSvg = (input: string) => {
      try {
        if (typeof window === 'undefined' || typeof DOMParser === 'undefined') {
          return null;
        }

        const parser = new DOMParser();
        const doc = parser.parseFromString(input, 'image/svg+xml');
        const svgElement = doc.querySelector('svg');

        if (!svgElement) {
          return null;
        }

        svgElement.removeAttribute('width');
        svgElement.removeAttribute('height');

        const existingStyle = svgElement.getAttribute('style') ?? '';
        const mergedStyle = existingStyle
          .split(';')
          .map((rule) => rule.trim())
          .filter((rule) => rule && !/max-width/i.test(rule));

        mergedStyle.push('width: 100%', 'height: auto', 'display: block');
        svgElement.setAttribute(
          'style',
          Array.from(new Set(mergedStyle)).join('; ')
        );
        svgElement.setAttribute('preserveAspectRatio', 'xMinYMin meet');

        const serializer = new XMLSerializer();
        return serializer.serializeToString(svgElement);
      } catch (error) {
        console.error('Failed to normalize Mermaid SVG output', error);
        return null;
      }
    };

    const normalisedSvg = normalizeSvg(renderedSvg);
    const svgMarkup = normalisedSvg ?? renderedSvg;

    return {
      __html: `<style>
        .mermaid-diagram-container svg { width: 100% !important; height: auto !important; max-width: none !important; }
        .mermaid-diagram-container g { transform-origin: top left !important; }
      </style>${svgMarkup}`,
    };
  }, [renderedSvg]);
  const containerRef = useRef<HTMLDivElement>(null);
  const [splitRatio, setSplitRatio] = useState(0.5);

  const handleResizeStart = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!containerRef.current) return;
    event.preventDefault();

    const container = containerRef.current;
    const { width } = container.getBoundingClientRect();
    if (width <= 0) return;

    const startX = event.clientX;
    const startRatio = splitRatio;

    const handleMove = (moveEvent: PointerEvent) => {
      const delta = moveEvent.clientX - startX;
      const nextRatio = Math.min(
        0.8,
        Math.max(0.2, startRatio + delta / width)
      );
      setSplitRatio(nextRatio);
    };

    const handleUp = () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp, { once: true });
  };

  const handleResizeDoubleClick = () => setSplitRatio(0.5);

  return (
    <div className="h-screen w-screen flex flex-col">
      <div className="bg-white dark:bg-black border-b border-gray-200 dark:border-zinc-800 px-4 py-2 flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push('/notebooks')}
          >
            <ArrowLeftIcon className="w-4 h-4 mr-2" /> Back to Notebooks
          </Button>
          <div className="flex items-center space-x-2 h-8">
            {isEditingName ? (
              <div className="flex items-center space-x-2">
                <Input
                  value={editedName}
                  onChange={(event) => setEditedName(event.target.value)}
                  onKeyDown={handleKeyDown}
                  className="h-8 w-[220px]"
                  autoFocus
                />
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => void handleSaveName()}
                >
                  <CheckIcon className="w-4 h-4" />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={handleCancelEditing}
                >
                  <XIcon className="w-4 h-4" />
                </Button>
              </div>
            ) : (
              <>
                <h1 className="text-lg font-semibold text-gray-900 dark:text-zinc-100 h-8 flex items-center">
                  {editedName}
                </h1>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={handleStartEditing}
                >
                  <PencilIcon className="w-4 h-4" />
                </Button>
              </>
            )}
          </div>
        </div>
        <div className="flex items-center space-x-3">
          <div className="flex items-center space-x-2 text-sm text-gray-600">
            <label
              htmlFor="mermaid-theme"
              className="text-xs uppercase tracking-wide text-gray-500 dark:text-zinc-400"
            >
              Theme
            </label>
            <select
              id="mermaid-theme"
              value={theme}
              onChange={(event) => {
                setTheme(event.target.value as MermaidTheme);
                setSaveError(null);
                setIsDirty(true);
              }}
              className="border border-gray-300 dark:border-zinc-600 rounded px-2 py-1 text-sm bg-white dark:bg-zinc-900 text-gray-900 dark:text-zinc-100"
            >
              {THEMES.map((option) => (
                <option key={option} value={option}>
                  {option.charAt(0).toUpperCase() + option.slice(1)}
                </option>
              ))}
            </select>
          </div>

          {lastSaved && (
            <span className="text-xs text-gray-500 dark:text-zinc-400">
              Last saved: {lastSaved.toLocaleTimeString()}
            </span>
          )}
          {saveError && (
            <span className="text-xs text-red-500 dark:text-red-400">
              {saveError}
            </span>
          )}

          {/* AI Panel Toggle Button */}
          <Button
            onClick={handleToggleAiPanel}
            size="sm"
            variant={isAiPanelOpen ? "default" : "outline"}
            className={cn(
              "flex items-center",
              isAiPanelOpen && "bg-blue-600 text-white hover:bg-blue-700"
            )}
            title="Toggle AI Assistant"
          >
            <MessageSquareIcon className="w-4 h-4" />
            <span>AI Assistant</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handleReset}
            className="flex items-center"
          >
            <RotateCcwIcon className="w-4 h-4 mr-2" /> Reset Example
          </Button>

          <Button
            size="sm"
            onClick={() => void handleSave()}
            disabled={isSaving || !isDirty}
            className="flex items-center"
          >
            <SaveIcon className="w-4 h-4 mr-2" />
            {isSaving ? 'Saving…' : isDirty ? 'Save Changes' : 'Saved'}
          </Button>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden relative">
        {/* Main Content Area */}
        <div
          ref={containerRef}
          className={cn(
            "flex-1 flex flex-col lg:flex-row overflow-hidden bg-gray-50 dark:bg-black transition-all duration-300 ease-in-out",
            isAiPanelOpen ? "mr-96 md:mr-[500px]" : "mr-0"
          )}
        >
        <div
          className="flex flex-col flex-grow border-b border-gray-200 dark:border-zinc-700 lg:border-b-0 lg:border-r lg:border-gray-200 dark:lg:border-zinc-700"
          style={{ flexBasis: `${splitRatio * 100}%`, minWidth: 0 }}
        >
          <div className="px-4 py-3 border-b border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-900">
            <h2 className="text-sm font-semibold text-gray-700 dark:text-zinc-300">
              Diagram Definition
            </h2>
            <p className="text-xs text-gray-500 dark:text-zinc-400">
              Powered by Monaco Editor with Mermaid syntax highlighting. Write
              Mermaid syntax and preview in real time.
            </p>
          </div>
          <div className="flex-1">
            <MonacoEditor
              height="100%"
              defaultLanguage="mermaid"
              value={code}
              onChange={(value) => {
                setCode(value || '');
                setSaveError(null);
                setIsDirty(true);
              }}
              theme={getMonacoTheme(isDarkMode)}
              beforeMount={async (monaco) => {
                const { registerMermaidLanguage } = await import(
                  '@/lib/monaco-config'
                );
                registerMermaidLanguage(monaco);
              }}
              onMount={() => setEditorMounted(true)}
              options={{
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                fontSize: 14,
                fontFamily: 'var(--font-geist-mono)',
                lineNumbers: 'on',
                folding: true,
                wordWrap: 'on',
                automaticLayout: true,
                tabSize: 2,
                insertSpaces: true,
              }}
            />
          </div>
        </div>

        <div
          className="hidden lg:block w-1 bg-gray-200 dark:bg-zinc-700 cursor-col-resize hover:bg-gray-300 dark:hover:bg-zinc-600 transition-colors"
          onPointerDown={handleResizeStart}
          onDoubleClick={handleResizeDoubleClick}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              handleResizeDoubleClick();
            }
          }}
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize diagram editor"
          tabIndex={0}
        />

        <div
          className="flex flex-col flex-grow"
          style={{ flexBasis: `${(1 - splitRatio) * 100}%`, minWidth: 0 }}
        >
          <div className="px-4 py-3 border-b border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-gray-700 dark:text-zinc-300">
              Live Preview
            </h2>
            <div className="flex items-center space-x-2">
              {renderError ? (
                <span className="text-xs font-medium text-red-500 dark:text-red-400">
                  Rendering error
                </span>
              ) : (
                <span className="text-xs text-gray-500 dark:text-zinc-400">
                  Updates as you type
                </span>
              )}
            </div>
          </div>
          <div
            className="flex-1 overflow-hidden relative"
            style={{ backgroundColor: previewBackground }}
          >
            {renderError ? (
              <div
                className="h-full flex items-center justify-center p-4"
                style={{ backgroundColor: previewBackground }}
              >
                <pre className="bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-400 text-sm rounded p-3 whitespace-pre-wrap max-w-full">
                  {renderError}
                </pre>
              </div>
            ) : (
              <TransformWrapper
                initialScale={1}
                minScale={0.1}
                maxScale={5}
                wheel={{ step: 0.1 }}
                pinch={{ step: 5 }}
                doubleClick={{ mode: 'reset' }}
                panning={{ velocityDisabled: true }}
              >
                {({ zoomIn, zoomOut, resetTransform }) => (
                  <div className="relative w-full h-full">
                    <div className="absolute top-4 right-4 z-20 flex space-x-1">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => zoomIn()}
                        className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm border-gray-200 dark:border-gray-600"
                      >
                        <ZoomInIcon className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => zoomOut()}
                        className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm border-gray-200 dark:border-gray-600"
                      >
                        <ZoomOutIcon className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => resetTransform()}
                        className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm border-gray-200 dark:border-gray-600"
                      >
                        <RotateCwIcon className="h-4 w-4" />
                      </Button>
                    </div>
                    <TransformComponent
                      wrapperClass="w-full h-full"
                      contentClass="w-full h-full"
                      wrapperStyle={{
                        width: '100%',
                        height: '100%',
                        display: 'block',
                      }}
                      contentStyle={{
                        width: '100%',
                        height: '100%',
                        display: 'block',
                        backgroundColor: previewBackground,
                        padding: '1rem',
                      }}
                    >
                      <div
                        dangerouslySetInnerHTML={preview}
                        className="w-full h-full select-none mermaid-diagram-container"
                        style={{
                          display: 'block',
                          width: '100%',
                          height: '100%',
                        }}
                      />
                    </TransformComponent>
                  </div>
                )}
              </TransformWrapper>
            )}
          </div>
        </div>
        </div>

        {/* AI Chat Panel */}
        <AiErrorBoundary>
          <AiChatPanel
            notebookId={projectId}
            isOpen={isAiPanelOpen}
            onToggle={handleToggleAiPanel}
            onDiagramAdd={handleDiagramAdd}
            currentMermaidCode={code}
          />
        </AiErrorBoundary>

        {/* Loading overlay for mermaid processing */}
        {isProcessing && (
          <div className="absolute inset-0 bg-black/20 backdrop-blur-sm flex items-center justify-center z-50">
            <div className="bg-white dark:bg-zinc-900 rounded-lg p-6 shadow-xl border border-gray-200 dark:border-zinc-700">
              <div className="flex items-center gap-3">
                <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                <span className="text-gray-900 dark:text-gray-100 font-medium">
                  Processing mermaid diagram...
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
