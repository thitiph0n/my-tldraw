'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { Tldraw, TLAssetStore, Editor, TLStoreSnapshot } from 'tldraw';
import { useRouter } from 'next/navigation';
import { SaveIcon, PencilIcon, CheckIcon, XIcon, ArrowLeftIcon, MessageSquareIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { AiChatPanel } from '@/components/ai/ai-chat-panel';
import { AiErrorBoundary } from '@/components/ai/ai-error-boundary';
import { useAiDiagram } from '@/hooks/use-ai-diagram';
import { cn } from '@/lib/utils';
import 'tldraw/tldraw.css';

interface DrawingCanvasProps {
  projectId: string;
  initialData?: TLStoreSnapshot | null;
  projectName: string;
}

export function DrawingCanvas({
  projectId,
  initialData,
  projectName,
}: DrawingCanvasProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastSyncTime, setLastSyncTime] = useState<Date | null>(null);
  const [isEditingName, setIsEditingName] = useState(false);
  const [editedName, setEditedName] = useState(projectName);
  const [isAiPanelOpen, setIsAiPanelOpen] = useState(false);

  const [editorRef, setEditorRef] = useState<Editor | null>(null);

  // AI diagram integration
  const { addDiagramToCanvas, isConverting } = useAiDiagram({
    onSuccess: (shapeIds) => {
      console.log('Successfully added diagram with shapes:', shapeIds);
    },
    onError: (error) => {
      console.error('Failed to add diagram to canvas:', error);
    },
  });

  // Custom asset store for R2 uploads - memoized to prevent re-creation
  const assetStore: TLAssetStore = useMemo(
    () => ({
      async upload(asset, file, abortSignal) {
        console.log('Uploading asset to R2:', file.name);

        // Check if operation was cancelled
        if (abortSignal?.aborted) {
          throw new Error('Upload cancelled');
        }

        const formData = new FormData();
        formData.append('file', file);
        formData.append('projectId', projectId);

        try {
          const response = await fetch('/api/assets/upload', {
            method: 'POST',
            body: formData,
            signal: abortSignal, // Pass abort signal to fetch
          });

          if (!response.ok) {
            throw new Error(`Upload failed: ${response.statusText}`);
          }

          const result = await response.json() as { url: string };

          return {
            src: result.url,
            meta: {
              uploadedAt: Date.now(),
              projectId: projectId,
            },
          };
        } catch (error: unknown) {
          const errorObj = error as Error;
          if (errorObj.name === 'AbortError' || abortSignal?.aborted) {
            throw new Error('Upload cancelled');
          }

          console.error('Failed to upload asset:', error);

          // Fallback to base64 instead of throwing
          try {
            const base64 = await new Promise<string>((resolve, reject) => {
              const reader = new FileReader();
              reader.onload = () => resolve(reader.result as string);
              reader.onerror = reject;
              reader.readAsDataURL(file);
            });

            return { src: base64 };
          } catch (fallbackError) {
            console.error('Fallback base64 conversion failed:', fallbackError);
            throw new Error('Asset upload failed completely');
          }
        }
      },

      resolve(asset) {
        return asset.props.src || null;
      },
    }),
    [projectId]
  );

  // Auto-save functionality
  useEffect(() => {
    setEditedName(projectName);
  }, [projectName]);

  const handleAutoSave = useCallback(async () => {
    if (!editorRef) return;

    const snapshot = editorRef.getSnapshot();

    try {
      await fetch('/api/drawings/save', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          projectId,
          data: snapshot,
        }),
      });
      setLastSyncTime(new Date());
    } catch (error) {
      console.error('Failed to save drawing:', error);
    }
  }, [projectId, editorRef]);

  // Handle name editing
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

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSaveName();
    } else if (e.key === 'Escape') {
      handleCancelEditing();
    }
  };

  // Handle AI diagram addition
  const handleDiagramAdd = useCallback(async (mermaidCode: string, _messageId: string) => {
    if (!editorRef) {
      console.error('Editor not available');
      return;
    }

    try {
      await addDiagramToCanvas(editorRef, mermaidCode);
      // Auto-save after adding diagram
      handleAutoSave();
    } catch (error) {
      console.error('Failed to add diagram to canvas:', error);
    }
  }, [editorRef, addDiagramToCanvas, handleAutoSave]);

  // Toggle AI panel
  const handleToggleAiPanel = () => {
    setIsAiPanelOpen(!isAiPanelOpen);
  };

  // Get current drawing context for AI
  const getCurrentDrawingContext = useCallback(() => {
    if (!editorRef) return undefined;

    try {
      const allShapes = editorRef.getCurrentPageShapes();
      if (allShapes.length === 0) return undefined;

      // Create a simple description of the current drawing
      const shapeDescriptions = allShapes.map(shape => {
        if (shape.type === 'geo') {
          const geoProps = shape.props as { geo?: string; text?: string };
          return `${geoProps.geo || 'geometric'} shape with text: "${geoProps.text || 'no text'}"`;
        } else if (shape.type === 'text') {
          const textProps = shape.props as { text?: string };
          return `text: "${textProps.text || 'no text'}"`;
        } else if (shape.type === 'arrow') {
          return `arrow connecting shapes`;
        } else if (shape.type === 'line') {
          return `line shape`;
        } else if (shape.type === 'draw') {
          return `hand-drawn line`;
        } else {
          return `${shape.type} shape`;
        }
      });

      return `Current drawing contains: ${shapeDescriptions.join(', ')}`;
    } catch (error) {
      console.error('Error getting drawing context:', error);
      return undefined;
    }
  }, [editorRef]);

  // Set up auto-save interval
  useEffect(() => {
    if (!editorRef) return;

    const interval = setInterval(handleAutoSave, 30000); // Save every 30 seconds
    return () => clearInterval(interval);
  }, [handleAutoSave, editorRef]);

  // Add timeout for loading state
  useEffect(() => {
    const timeout = setTimeout(() => {
      if (isLoading) {
        setError(
          'Drawing canvas failed to load. This might be due to network issues with tldraw CDN. Please check your internet connection and refresh the page.'
        );
        setIsLoading(false);
      }
    }, 15000); // 15 second timeout for CDN issues

    return () => clearTimeout(timeout);
  }, [isLoading]);

  // Save on unload
  useEffect(() => {
    const handleBeforeUnload = () => {
      if (editorRef) {
        handleAutoSave();
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [handleAutoSave, editorRef]);

  // Handle Cmd+S / Ctrl+S keyboard shortcut
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 's') {
        e.preventDefault();
        handleAutoSave();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleAutoSave]);

  const handleMount = (editor: Editor) => {
    try {
      setEditorRef(editor);

      // Load initial data if available
      if (initialData) {
        try {
          editor.loadSnapshot(initialData);
        } catch (error) {
          console.error('Error loading initial data:', error);
          setError('Failed to load drawing data');
        }
      }

      // Mark as loaded
      setIsLoading(false);
    } catch (error) {
      console.error('Error mounting tldraw editor:', error);
      setError('Failed to initialize drawing canvas');
      setIsLoading(false);
    }
  };

  return (
    <div className="h-full w-full flex flex-col relative">
      {/* Header */}
      <div className="bg-white dark:bg-black border-b border-gray-200 dark:border-zinc-800 px-4 py-2 flex items-center justify-between flex-shrink-0 relative z-20">
        <div className="flex items-center space-x-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push('/notebooks')}
            className="flex items-center"
          >
            <ArrowLeftIcon className="w-4 h-4 mr-2" /> Back to Notebooks
          </Button>
          <div className="flex items-center space-x-2 h-8">
            {isEditingName ? (
              <div className="flex items-center space-x-2">
                <Input
                  value={editedName}
                  onChange={(e) => setEditedName(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className="h-8 w-[220px]"
                  autoFocus
                />
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={handleSaveName}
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
          {lastSyncTime && (
            <span className="text-xs text-gray-500 dark:text-zinc-400">
              Last saved: {lastSyncTime.toLocaleTimeString()}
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
            size="sm"
            onClick={handleAutoSave}
            className="flex items-center"
            disabled={isConverting}
          >
            <SaveIcon className="w-4 h-4" />
            <span>Save</span>
          </Button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-grow w-full relative min-h-0 flex">
        {/* Drawing Canvas */}
        <div className={cn(
          "flex-grow relative transition-all duration-300 ease-in-out",
          isAiPanelOpen ? "mr-80 md:mr-96" : "mr-0"
        )}>
          {error ? (
            <div className="flex items-center justify-center h-full w-full bg-gray-50">
              <div className="text-center">
                <div className="text-red-600 text-lg font-medium mb-2">
                  Error Loading Canvas
                </div>
                <div className="text-gray-600 mb-4">{error}</div>
                <button
                  onClick={() => window.location.reload()}
                  className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                >
                  Refresh Page
                </button>
              </div>
            </div>
          ) : (
            <Tldraw assets={assetStore} onMount={handleMount} />
          )}
        </div>

        {/* AI Chat Panel */}
        <AiErrorBoundary>
          <AiChatPanel
            notebookId={projectId}
            isOpen={isAiPanelOpen}
            onToggle={handleToggleAiPanel}
            onDiagramAdd={handleDiagramAdd}
            currentMermaidCode={getCurrentDrawingContext()}
          />
        </AiErrorBoundary>
      </div>

      {/* Loading overlay for diagram conversion */}
      {isConverting && (
        <div className="absolute inset-0 bg-black/20 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white dark:bg-zinc-900 rounded-lg p-6 shadow-xl border border-gray-200 dark:border-zinc-700">
            <div className="flex items-center gap-3">
              <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
              <span className="text-gray-900 dark:text-gray-100 font-medium">
                Adding diagram to canvas...
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}