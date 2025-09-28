'use client';

import { useState, useCallback } from 'react';
import { Editor, TLShapeId } from 'tldraw';
import { MermaidToTldrawConverter } from '@/lib/ai/mermaid-converter';

interface UseAiDiagramOptions {
  onSuccess?: (shapeIds: string[]) => void;
  onError?: (error: string) => void;
}

interface UseAiDiagramReturn {
  addDiagramToCanvas: (editor: Editor, mermaidCode: string, position?: { x: number; y: number }) => Promise<string[]>;
  isConverting: boolean;
  error: string | null;
  clearError: () => void;
}

export function useAiDiagram(options: UseAiDiagramOptions = {}): UseAiDiagramReturn {
  const [isConverting, setIsConverting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addDiagramToCanvas = useCallback(async (
    editor: Editor,
    mermaidCode: string,
    position?: { x: number; y: number }
  ): Promise<string[]> => {
    if (!editor || !mermaidCode.trim()) {
      throw new Error('Editor and Mermaid code are required');
    }

    setIsConverting(true);
    setError(null);

    try {
      // Get current viewport center if no position specified
      const targetPosition = position || (() => {
        const viewport = editor.getViewportPageBounds();
        return {
          x: viewport.x + viewport.w / 2 - 100, // Center horizontally, offset left by half estimated width
          y: viewport.y + viewport.h / 2 - 50,  // Center vertically, offset up by half estimated height
        };
      })();

      // Convert Mermaid to TLDraw shapes
      const result = await MermaidToTldrawConverter.addDiagramToCanvas(
        editor,
        mermaidCode,
        targetPosition
      );

      // Select the newly created shapes
      if (result.shapeIds.length > 0) {
        editor.select(...result.shapeIds as TLShapeId[]);

        // Zoom to fit the new shapes with some padding
        setTimeout(() => {
          editor.zoomToSelection();
        }, 100);
      }

      options.onSuccess?.(result.shapeIds);
      return result.shapeIds;

    } catch (error) {
      console.error('Error adding diagram to canvas:', error);

      let errorMessage = 'Failed to add diagram to canvas';
      if (error instanceof Error) {
        if (error.message.includes('parse') || error.message.includes('syntax')) {
          errorMessage = 'Invalid diagram syntax. Please check the diagram code.';
        } else if (error.message.includes('render') || error.message.includes('convert')) {
          errorMessage = 'Failed to convert diagram. The diagram format may not be supported.';
        } else {
          errorMessage = error.message;
        }
      }

      setError(errorMessage);
      options.onError?.(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setIsConverting(false);
    }
  }, [options]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    addDiagramToCanvas,
    isConverting,
    error,
    clearError,
  };
}

// Helper hook for managing diagram state in the canvas
export function useCanvasDiagramIntegration() {
  const [selectedDiagramShapes, setSelectedDiagramShapes] = useState<string[]>([]);

  const selectAiDiagram = useCallback((shapeIds: string[], editor: Editor) => {
    setSelectedDiagramShapes(shapeIds);
    editor.select(...shapeIds as TLShapeId[]);
  }, []);

  const clearDiagramSelection = useCallback((editor: Editor) => {
    setSelectedDiagramShapes([]);
    editor.selectNone();
  }, []);

  const deleteSelectedDiagram = useCallback((editor: Editor) => {
    if (selectedDiagramShapes.length > 0) {
      editor.deleteShapes(selectedDiagramShapes as TLShapeId[]);
      setSelectedDiagramShapes([]);
    }
  }, [selectedDiagramShapes]);

  const groupDiagramShapes = useCallback((editor: Editor) => {
    if (selectedDiagramShapes.length > 1) {
      editor.groupShapes(selectedDiagramShapes as TLShapeId[]);
    }
  }, [selectedDiagramShapes]);

  return {
    selectedDiagramShapes,
    selectAiDiagram,
    clearDiagramSelection,
    deleteSelectedDiagram,
    groupDiagramShapes,
  };
}