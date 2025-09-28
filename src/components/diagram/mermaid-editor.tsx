'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent, PointerEvent as ReactPointerEvent } from 'react';
import mermaid from 'mermaid';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import {
  ArrowLeftIcon,
  CheckIcon,
  PencilIcon,
  RotateCcwIcon,
  SaveIcon,
  XIcon,
} from 'lucide-react';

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

export function MermaidEditor({ projectId, projectName, initialData }: MermaidEditorProps) {
  const router = useRouter();
  const [code, setCode] = useState(initialData?.code || DEFAULT_CODE);
  const [theme, setTheme] = useState<MermaidTheme>(
    (initialData?.theme as MermaidTheme) && THEMES.includes(initialData?.theme as MermaidTheme)
      ? (initialData?.theme as MermaidTheme)
      : 'default'
  );
  const [renderedSvg, setRenderedSvg] = useState<string>('');
  const [renderError, setRenderError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isDirty, setIsDirty] = useState(false);
  const [isEditingName, setIsEditingName] = useState(false);
  const [editedName, setEditedName] = useState(projectName);

  useEffect(() => {
    setEditedName(projectName);
  }, [projectName]);

  useEffect(() => {
    mermaid.initialize({ startOnLoad: false, securityLevel: 'loose', theme });
  }, [theme]);

  useEffect(() => {
    let cancelled = false;
    const timeout = window.setTimeout(async () => {
      try {
        const { svg } = await mermaid.render(
          `mermaid-diagram-${Date.now()}`,
          code,
          undefined,
          undefined,
          { theme }
        );
        if (!cancelled) {
          setRenderedSvg(svg);
          setRenderError(null);
        }
      } catch (error) {
        if (!cancelled) {
          setRenderError((error as Error).message ?? 'Failed to render diagram');
        }
      }
    }, 250);

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
    };
  }, [code, theme]);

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

  const preview = useMemo(() => ({ __html: renderedSvg }), [renderedSvg]);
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
      const nextRatio = Math.min(0.8, Math.max(0.2, startRatio + delta / width));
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
      <div className="bg-white border-b border-gray-200 px-4 py-2 flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Button variant="ghost" size="sm" onClick={() => router.push('/notebooks')}>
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
                <Button size="icon" variant="ghost" onClick={handleCancelEditing}>
                  <XIcon className="w-4 h-4" />
                </Button>
              </div>
            ) : (
              <>
                <h1 className="text-lg font-semibold text-gray-900 h-8 flex items-center">
                  {editedName}
                </h1>
                <Button size="icon" variant="ghost" onClick={handleStartEditing}>
                  <PencilIcon className="w-4 h-4" />
                </Button>
              </>
            )}
          </div>
        </div>
        <div className="flex items-center space-x-3">
          <div className="flex items-center space-x-2 text-sm text-gray-600">
            <label htmlFor="mermaid-theme" className="text-xs uppercase tracking-wide text-gray-500">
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
              className="border border-gray-300 rounded px-2 py-1 text-sm"
            >
              {THEMES.map((option) => (
                <option key={option} value={option}>
                  {option.charAt(0).toUpperCase() + option.slice(1)}
                </option>
              ))}
            </select>
          </div>

          {lastSaved && (
            <span className="text-xs text-gray-500">
              Last saved: {lastSaved.toLocaleTimeString()}
            </span>
          )}
          {saveError && <span className="text-xs text-red-500">{saveError}</span>}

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

      <div
        ref={containerRef}
        className="flex-1 flex flex-col lg:flex-row overflow-hidden bg-gray-50"
      >
        <div
          className="flex flex-col flex-grow border-b border-gray-200 lg:border-b-0 lg:border-r lg:border-gray-200"
          style={{ flexBasis: `${splitRatio * 100}%`, minWidth: 0 }}
        >
          <div className="px-4 py-3 border-b border-gray-200 bg-white">
            <h2 className="text-sm font-semibold text-gray-700">Diagram Definition</h2>
            <p className="text-xs text-gray-500">
              Powered by the Mermaid Live Editor. Write Mermaid syntax on the left and preview in real time on the right.
            </p>
          </div>
          <Textarea
            value={code}
            onChange={(event) => {
              setCode(event.target.value);
              setSaveError(null);
              setIsDirty(true);
            }}
            className="flex-1 resize-y rounded-none border-0 focus-visible:ring-0 font-mono text-sm"
          />
        </div>

        <div
          className="hidden lg:block w-1 bg-gray-200 cursor-col-resize hover:bg-gray-300 transition-colors"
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
          <div className="px-4 py-3 border-b border-gray-200 bg-white flex items-center justify-between">
            <h2 className="text-sm font-semibold text-gray-700">Live Preview</h2>
            {renderError ? (
              <span className="text-xs text-red-500">{renderError}</span>
            ) : (
              <span className="text-xs text-gray-500">Updates as you type</span>
            )}
          </div>
          <div className="flex-1 overflow-auto p-4">
            {renderError ? (
              <pre className="bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded p-3 whitespace-pre-wrap">
                {renderError}
              </pre>
            ) : (
              <div dangerouslySetInnerHTML={preview} className="max-w-full" />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
