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

  // Format message content with beautiful code blocks
  const formatMessageContent = (content: string) => {
    return content.replace(
      /```mermaid\n([\s\S]*?)\n```/g,
      (match, code) => {
        const cleanCode = code.trim();
        return `\n\`\`\`mermaid\n${cleanCode}\n\`\`\`\n`;
      }
    );
  };

  // Simple markdown renderer for basic formatting
  const renderMarkdown = (text: string) => {
    const parts = [];
    let currentIndex = 0;

    // Pattern to match **bold**, *italic*, and `code`
    const markdownRegex = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
    let match;

    while ((match = markdownRegex.exec(text)) !== null) {
      // Add text before the match
      if (match.index > currentIndex) {
        parts.push(text.slice(currentIndex, match.index));
      }

      const matchedText = match[1];
      if (matchedText.startsWith('**') && matchedText.endsWith('**')) {
        // Bold text
        parts.push(<strong key={match.index}>{matchedText.slice(2, -2)}</strong>);
      } else if (matchedText.startsWith('*') && matchedText.endsWith('*')) {
        // Italic text
        parts.push(<em key={match.index}>{matchedText.slice(1, -1)}</em>);
      } else if (matchedText.startsWith('`') && matchedText.endsWith('`')) {
        // Inline code
        parts.push(
          <code key={match.index} className="bg-gray-200 dark:bg-gray-700 px-1 py-0.5 rounded text-sm font-mono">
            {matchedText.slice(1, -1)}
          </code>
        );
      }

      currentIndex = match.index + matchedText.length;
    }

    // Add remaining text
    if (currentIndex < text.length) {
      parts.push(text.slice(currentIndex));
    }

    return parts.length > 0 ? parts : [text];
  };

  const formattedContent = formatMessageContent(message.content);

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
      "flex gap-3 w-full",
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
        "flex-1 min-w-0 max-w-[calc(100%-3rem)]",
        isUser ? "text-right" : "text-left"
      )}>
        {/* Message Bubble */}
        <div className={cn(
          "p-3 rounded-lg text-sm break-words",
          isUser
            ? "inline-block max-w-[85%] bg-blue-600 text-white rounded-br-sm"
            : "block w-full bg-gray-100 dark:bg-zinc-800 text-gray-900 dark:text-gray-100 rounded-bl-sm"
        )}>
          {/* Message Text with Beautiful Code Blocks */}
          <div className="whitespace-pre-wrap">
            {isUser ? (
              // For user messages, show content with basic markdown formatting
              <span>{renderMarkdown(message.content)}</span>
            ) : (
              // For AI messages, process and format code blocks with markdown
              formattedContent.split(/(\n```mermaid\n[\s\S]*?\n```\n)/).map((part, index) => {
                if (part.match(/\n```mermaid\n[\s\S]*?\n```\n/)) {
                  const codeMatch = part.match(/\n```mermaid\n([\s\S]*?)\n```\n/);
                  if (codeMatch) {
                    const code = codeMatch[1].trim();
                    return (
                      <div key={index} className="my-3 w-full">
                        <div className="bg-gray-900 dark:bg-gray-800 rounded-lg overflow-hidden w-full">
                          <div className="flex items-center justify-between px-3 py-2 bg-gray-800 dark:bg-gray-700 border-b border-gray-700">
                            <span className="text-xs font-medium text-gray-300">mermaid</span>
                            <Button
                              onClick={() => navigator.clipboard.writeText(code)}
                              size="sm"
                              variant="ghost"
                              className="h-6 px-2 text-gray-400 hover:text-gray-200 flex-shrink-0"
                            >
                              <CopyIcon className="w-3 h-3" />
                            </Button>
                          </div>
                          <div className="w-full overflow-x-auto">
                            <pre className="p-3 text-[10px] leading-tight text-gray-100 whitespace-pre min-w-0" style={{fontSize: '10px'}}>
                              <code className="block break-all">{code}</code>
                            </pre>
                          </div>
                        </div>
                      </div>
                    );
                  }
                }
                return <span key={index}>{renderMarkdown(part)}</span>;
              })
            )}
          </div>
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