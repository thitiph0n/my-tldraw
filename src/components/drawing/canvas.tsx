'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { Tldraw, TLAssetStore, Editor, TLStoreSnapshot } from 'tldraw';
import { useRouter } from 'next/navigation';
import { SaveIcon, PencilIcon, CheckIcon, XIcon } from 'lucide-react';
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

  const [editorRef, setEditorRef] = useState<Editor | null>(null);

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
        // You might want to update the URL or refresh the page to reflect the new name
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

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSaveName();
    } else if (e.key === 'Escape') {
      handleCancelEditing();
    }
  };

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
    <div className="h-full w-full flex flex-col">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-4 py-2 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => router.push('/notebooks')}
            className="text-blue-600 hover:text-blue-800 text-sm font-medium cursor-pointer"
          >
            ← Back to Notebooks
          </button>
          <div className="flex items-center space-x-2 h-8">
            {isEditingName ? (
              <div className="flex items-center space-x-2">
                <input
                  type="text"
                  value={editedName}
                  onChange={(e) => setEditedName(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className="text-lg font-semibold text-gray-900 border border-gray-300 rounded px-2 py-1 focus:outline-none focus:border-blue-500 h-8"
                  autoFocus
                />
                <button
                  onClick={handleSaveName}
                  className="text-green-600 hover:text-green-800 cursor-pointer flex items-center justify-center h-8 w-8"
                >
                  <CheckIcon className="w-4 h-4" />
                </button>
                <button
                  onClick={handleCancelEditing}
                  className="text-red-600 hover:text-red-800 cursor-pointer flex items-center justify-center h-8 w-8"
                >
                  <XIcon className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <>
                <h1 className="text-lg font-semibold text-gray-900 h-8 flex items-center">
                  {editedName}
                </h1>
                <button
                  onClick={handleStartEditing}
                  className="text-gray-400 hover:text-gray-600 cursor-pointer flex items-center justify-center h-8 w-8"
                >
                  <PencilIcon className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center space-x-3">
          {lastSyncTime && (
            <span className="text-xs text-gray-500">
              Last saved: {lastSyncTime.toLocaleTimeString()}
            </span>
          )}
          <button
            onClick={handleAutoSave}
            className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 flex items-center space-x-2 cursor-pointer"
          >
            <SaveIcon className="w-4 h-4" />
            <span>Save</span>
          </button>
        </div>
      </div>

      {/* Drawing Canvas */}
      <div className="flex-grow w-full relative min-h-0">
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
    </div>
  );
}
