'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { AiDiagramPreview } from './ai-diagram-preview';
import { UserIcon, BotIcon, PlusIcon, CopyIcon, CheckIcon } from 'lucide-react';
import { ChatMessage } from '@/lib/ai/schemas';
import { cn } from '@/lib/utils';

interface AiChatMessageProps {
  message: ChatMessage;
  onDiagramAdd?: (mermaidCode: string, messageId: string) => void;
}

export function AiChatMessage({ message, onDiagramAdd }: AiChatMessageProps) {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === 'user';
  const hasDiagram = message.metadata?.mermaidCode;

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error('Failed to copy text:', error);
    }
  };

  const handleAddDiagram = () => {
    if (hasDiagram && onDiagramAdd) {
      onDiagramAdd(message.metadata!.mermaidCode!, message.id);
    }
  };

  return (
    <div className={cn(
      "flex gap-3 max-w-full",
      isUser ? "flex-row-reverse" : "flex-row"
    )}>
      {/* Avatar */}
      <div className={cn(
        "flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-medium",
        isUser ? "bg-blue-600" : "bg-purple-600"
      )}>
        {isUser ? (
          <UserIcon className="w-4 h-4" />
        ) : (
          <BotIcon className="w-4 h-4" />
        )}
      </div>

      {/* Message Content */}
      <div className={cn(
        "flex-1 min-w-0",
        isUser ? "text-right" : "text-left"
      )}>
        {/* Message Bubble */}
        <div className={cn(
          "inline-block max-w-[85%] p-3 rounded-lg text-sm break-words",
          isUser
            ? "bg-blue-600 text-white rounded-br-sm"
            : "bg-gray-100 dark:bg-zinc-800 text-gray-900 dark:text-gray-100 rounded-bl-sm"
        )}>
          {/* Message Text */}
          <div className="whitespace-pre-wrap">{message.content}</div>

          {/* Diagram Preview */}
          {hasDiagram && !isUser && (
            <div className="mt-3 pt-3 border-t border-gray-200 dark:border-zinc-600">
              <AiDiagramPreview mermaidCode={message.metadata!.mermaidCode!} />
            </div>
          )}
        </div>

        {/* Message Actions */}
        {!isUser && (
          <div className="flex items-center gap-2 mt-2">
            {/* Copy Button */}
            <Button
              onClick={handleCopyText}
              size="sm"
              variant="ghost"
              className="h-6 px-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
            >
              {copied ? (
                <CheckIcon className="w-3 h-3" />
              ) : (
                <CopyIcon className="w-3 h-3" />
              )}
              <span className="ml-1 text-xs">
                {copied ? 'Copied' : 'Copy'}
              </span>
            </Button>

            {/* Add to Canvas Button */}
            {hasDiagram && (
              <Button
                onClick={handleAddDiagram}
                size="sm"
                variant="outline"
                className="h-6 px-2 text-blue-600 hover:text-blue-700 border-blue-200 hover:border-blue-300"
              >
                <PlusIcon className="w-3 h-3" />
                <span className="ml-1 text-xs">Add to Canvas</span>
              </Button>
            )}
          </div>
        )}

        {/* Timestamp */}
        <div className={cn(
          "text-xs text-gray-500 dark:text-gray-400 mt-1",
          isUser ? "text-right" : "text-left"
        )}>
          {new Date(message.timestamp).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit'
          })}
        </div>
      </div>
    </div>
  );
}