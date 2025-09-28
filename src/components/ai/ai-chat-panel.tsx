'use client';

import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { MessageSquareIcon, SendIcon, ImageIcon, XIcon, Trash2Icon } from 'lucide-react';
import { AiChatMessage } from './ai-chat-message';
import { AiImageUpload } from './ai-image-upload';
import { useAiChat } from '@/hooks/use-ai-chat';
import { cn } from '@/lib/utils';

interface AiChatPanelProps {
  notebookId: string;
  isOpen: boolean;
  onToggle: () => void;
  onDiagramAdd?: (mermaidCode: string, messageId: string) => void;
  currentMermaidCode?: string;
}

export function AiChatPanel({ notebookId, isOpen, onToggle, onDiagramAdd, currentMermaidCode }: AiChatPanelProps) {
  const [message, setMessage] = useState('');
  const [showImageUpload, setShowImageUpload] = useState(false);
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const {
    messages,
    isLoading,
    error,
    sendMessage,
    clearMessages,
    clearError,
    rateLimitInfo,
  } = useAiChat(notebookId);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async () => {
    if (!message.trim() && !uploadedImageUrl) return;

    try {
      await sendMessage(
        message.trim(),
        uploadedImageUrl || undefined,
        currentMermaidCode || undefined
      );
      setMessage('');
      setUploadedImageUrl(null);
      setShowImageUpload(false);
    } catch (error) {
      console.error('Failed to send message:', error);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleImageUpload = (imageUrl: string) => {
    setUploadedImageUrl(imageUrl);
    setShowImageUpload(false);
  };

  const handleDiagramAdd = (mermaidCode: string, messageId: string) => {
    onDiagramAdd?.(mermaidCode, messageId);
  };

  return (
    <>
      {/* Toggle Button - Fixed positioned when closed */}
      {!isOpen && (
        <Button
          onClick={onToggle}
          size="icon"
          className={cn(
            "fixed right-4 top-1/2 -translate-y-1/2 z-50",
            "bg-blue-600 hover:bg-blue-700 text-white shadow-lg",
            "border-0 rounded-full"
          )}
          title="Open AI Assistant"
        >
          <MessageSquareIcon className="w-5 h-5" />
        </Button>
      )}

      {/* Chat Panel */}
      <div
        className={cn(
          "fixed right-0 top-0 h-full bg-white dark:bg-zinc-900 border-l border-gray-200 dark:border-zinc-700 shadow-xl z-40 transition-transform duration-300 ease-in-out",
          isOpen ? "translate-x-0" : "translate-x-full",
          "w-96 md:w-[500px]"
        )}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-zinc-700">
          <div className="flex items-center space-x-2">
            <MessageSquareIcon className="w-5 h-5 text-blue-600" />
            <h2 className="font-semibold text-gray-900 dark:text-gray-100">AI Assistant</h2>
          </div>
          <div className="flex items-center space-x-1">
            <Button
              onClick={() => clearMessages()}
              size="icon"
              variant="ghost"
              className="h-8 w-8"
              title="Clear Chat"
            >
              <Trash2Icon className="w-4 h-4" />
            </Button>
            <Button
              onClick={onToggle}
              size="icon"
              variant="ghost"
              className="h-8 w-8"
              title="Close"
            >
              <XIcon className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Messages */}
        <ScrollArea className="flex-1 h-[calc(100vh-140px)]">
          <div className="p-4 space-y-4 overflow-x-hidden">
            {messages.length === 0 && (
              <div className="text-center text-gray-500 dark:text-gray-400 py-8">
                <MessageSquareIcon className="w-12 h-12 mx-auto mb-4 text-gray-300 dark:text-gray-600" />
                <p className="text-sm">
                  {currentMermaidCode && currentMermaidCode.trim()
                    ? currentMermaidCode.includes('Current drawing contains:')
                      ? "I can see your current drawing! Ask me to modify it or create new diagrams."
                      : "I can see your current diagram! Ask me to modify it or create a new one."
                    : "Ask me to create diagrams from text descriptions or images!"}
                </p>
                <p className="text-xs mt-2 text-gray-400 dark:text-gray-500">
                  {currentMermaidCode && currentMermaidCode.trim()
                    ? currentMermaidCode.includes('Current drawing contains:')
                      ? "Try: \"Add a rectangle with 'Hello'\" or \"Create a flowchart\""
                      : "Try: \"Add a new node\" or \"Change the colors to blue\""
                    : "Try: \"Create a flowchart for user authentication\""}
                </p>
              </div>
            )}

            {messages.map((msg) => (
              <AiChatMessage
                key={msg.id}
                message={msg}
                onDiagramAdd={handleDiagramAdd}
              />
            ))}

            {isLoading && (
              <div className="flex items-center space-x-2 text-gray-500 dark:text-gray-400">
                <div className="flex space-x-1">
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" />
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce [animation-delay:0.1s]" />
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce [animation-delay:0.2s]" />
                </div>
                <span className="text-sm">AI is thinking...</span>
              </div>
            )}

            {error && (
              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3">
                <p className="text-sm text-red-700 dark:text-red-400">{error}</p>
                <Button
                  onClick={clearError}
                  size="sm"
                  variant="ghost"
                  className="mt-2 h-6 px-2 text-red-600 hover:text-red-700"
                >
                  Dismiss
                </Button>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        </ScrollArea>

        {/* Input Area */}
        <div className="border-t border-gray-200 dark:border-zinc-700 p-4">
          {/* Rate Limit Info */}
          {rateLimitInfo && rateLimitInfo.remaining <= 2 && (
            <div className="mb-3 p-2 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded text-xs text-amber-700 dark:text-amber-400">
              {rateLimitInfo.remaining === 0
                ? "Rate limit reached. Please wait before sending another message."
                : `${rateLimitInfo.remaining} requests remaining.`
              }
            </div>
          )}

          {/* Image Upload Preview */}
          {uploadedImageUrl && (
            <div className="mb-3 p-2 bg-gray-50 dark:bg-zinc-800 rounded-lg">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <ImageIcon className="w-4 h-4 text-gray-500" />
                  <span className="text-sm text-gray-600 dark:text-gray-400">Image attached</span>
                </div>
                <Button
                  onClick={() => setUploadedImageUrl(null)}
                  size="icon"
                  variant="ghost"
                  className="h-6 w-6"
                >
                  <XIcon className="w-3 h-3" />
                </Button>
              </div>
            </div>
          )}

          {/* Image Upload Modal */}
          {showImageUpload && (
            <AiImageUpload
              notebookId={notebookId}
              onImageUploaded={handleImageUpload}
              onCancel={() => setShowImageUpload(false)}
            />
          )}

          {/* Input Controls */}
          <div className="flex space-x-2">
            <div className="flex-1">
              <Input
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder={currentMermaidCode && currentMermaidCode.trim()
                  ? currentMermaidCode.includes('Current drawing contains:')
                    ? "Ask me to modify your current drawing or create a new diagram..."
                    : "Ask me to modify your current diagram or create a new one..."
                  : "Describe the diagram you want to create..."}
                disabled={isLoading || (rateLimitInfo?.remaining === 0)}
                className="resize-none"
              />
            </div>

            <Button
              onClick={() => setShowImageUpload(true)}
              size="icon"
              variant="outline"
              disabled={isLoading || showImageUpload}
              title="Upload image"
            >
              <ImageIcon className="w-4 h-4" />
            </Button>

            <Button
              onClick={handleSendMessage}
              size="icon"
              disabled={isLoading || (!message.trim() && !uploadedImageUrl) || (rateLimitInfo?.remaining === 0)}
            >
              <SendIcon className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/20 backdrop-blur-sm z-30 md:hidden"
          onClick={onToggle}
        />
      )}
    </>
  );
}
