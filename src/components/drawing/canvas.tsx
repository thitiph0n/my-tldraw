'use client'

import { useState, useEffect, useCallback } from 'react'
import { Tldraw, useEditor } from 'tldraw'
import { useRouter } from 'next/navigation'
import 'tldraw/tldraw.css'

interface DrawingCanvasProps {
  projectId: string
  initialData?: any
  projectName: string
}

export function DrawingCanvas({ projectId, initialData, projectName }: DrawingCanvasProps) {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  

  const [editorRef, setEditorRef] = useState<any>(null)

  // Auto-save functionality
  const handleAutoSave = useCallback(async () => {
    if (!editorRef) return
    
    const snapshot = editorRef.getSnapshot()
    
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
      })
    } catch (error) {
      console.error('Failed to save drawing:', error)
    }
  }, [projectId, editorRef])

  // Set up auto-save interval
  useEffect(() => {
    if (!editorRef) return
    
    const interval = setInterval(handleAutoSave, 30000) // Save every 30 seconds
    return () => clearInterval(interval)
  }, [handleAutoSave, editorRef])

  // Add timeout for loading state
  useEffect(() => {
    const timeout = setTimeout(() => {
      if (isLoading) {
        setError('Drawing canvas failed to load. Please refresh the page.')
        setIsLoading(false)
      }
    }, 10000) // 10 second timeout

    return () => clearTimeout(timeout)
  }, [isLoading])

  // Save on unload
  useEffect(() => {
    const handleBeforeUnload = () => {
      if (editorRef) {
        handleAutoSave()
      }
    }

    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [handleAutoSave, editorRef])

  const handleMount = (editor: any) => {
    try {
      setEditorRef(editor)
      
      // Load initial data if available
      if (initialData) {
        try {
          editor.loadSnapshot(initialData)
        } catch (error) {
          console.error('Error loading initial data:', error)
          setError('Failed to load drawing data')
        }
      }
      
      // Mark as loaded
      setIsLoading(false)
    } catch (error) {
      console.error('Error mounting tldraw editor:', error)
      setError('Failed to initialize drawing canvas')
      setIsLoading(false)
    }
  }

  return (
    <div className="h-full w-full flex flex-col">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-4 py-2 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => router.push('/notebooks')}
            className="text-blue-600 hover:text-blue-800 text-sm font-medium"
          >
            ← Back to Notebooks
          </button>
          <h1 className="text-lg font-semibold text-gray-900">{projectName}</h1>
        </div>
        
        <div className="flex items-center space-x-3">
          <button
            onClick={handleAutoSave}
            className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Save
          </button>
        </div>
      </div>

      {/* Drawing Canvas */}
      <div className="flex-grow w-full relative min-h-0">
        {error ? (
          <div className="flex items-center justify-center h-full w-full bg-gray-50">
            <div className="text-center">
              <div className="text-red-600 text-lg font-medium mb-2">Error Loading Canvas</div>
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
          <Tldraw
            onMount={handleMount}
          />
        )}
      </div>
    </div>
  )
}