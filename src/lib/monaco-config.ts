'use client';

import type { Monaco } from '@monaco-editor/react';

// Register Mermaid language
export function registerMermaidLanguage(monaco: Monaco) {
  // Register a new language
  monaco.languages.register({ id: 'mermaid' });

  // Register a tokens provider for the language
  monaco.languages.setMonarchTokensProvider('mermaid', {
    tokenizer: {
      root: [
        // Comments
        [/%%.*$/, 'comment'],

        // Graph types
        [
          /\b(graph|flowchart|sequenceDiagram|classDiagram|stateDiagram|pie|gitgraph|gantt|journey|mindmap)\b/,
          'keyword',
        ],

        // Directions
        [/\b(TD|TB|BT|RL|LR)\b/, 'keyword'],

        // Arrows and connections
        [/-->|---|-\.-|==>|===|<-->|<--->|o--o|<\|--\|>|x--x/, 'operator'],

        // Node shapes
        [
          /\[|\]|\(|\)|{|}|\[\[|\]\]|\[\(|\)\]|\[\/|\/\]|\\\\|\/\//,
          'delimiter',
        ],

        // Strings
        [/"([^"\\]|\\.)*$/, 'string.invalid'],
        [/"/, { token: 'string.quote', bracket: '@open', next: '@string' }],
        [/'([^'\\]|\\.)*$/, 'string.invalid'],
        [
          /'/,
          { token: 'string.quote', bracket: '@open', next: '@string_single' },
        ],

        // Numbers
        [/\d*\.\d+([eE][\-+]?\d+)?/, 'number.float'],
        [/\d+/, 'number'],

        // Identifiers
        [/[a-zA-Z_$][\w$]*/, 'identifier'],

        // Whitespace
        [/[ \t\r\n]+/, 'white'],
      ],

      string: [
        [/[^\\"]+/, 'string'],
        [/"/, { token: 'string.quote', bracket: '@close', next: '@pop' }],
      ],

      string_single: [
        [/[^\\']+/, 'string'],
        [/'/, { token: 'string.quote', bracket: '@close', next: '@pop' }],
      ],
    },
  });

  // Register completion item provider
  monaco.languages.registerCompletionItemProvider('mermaid', {
    provideCompletionItems: (model, position, _context, _token) => {
      const word = model.getWordUntilPosition(position);
      const range = {
        startLineNumber: position.lineNumber,
        endLineNumber: position.lineNumber,
        startColumn: word.startColumn,
        endColumn: word.endColumn,
      };

      const suggestions = [
        {
          label: 'graph TD',
          kind: monaco.languages.CompletionItemKind.Snippet,
          insertText: 'graph TD\n    A[${1:Start}] --> B[${2:End}]',
          insertTextRules:
            monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
          documentation: 'Create a top-down flowchart',
          range,
        },
        {
          label: 'sequenceDiagram',
          kind: monaco.languages.CompletionItemKind.Snippet,
          insertText:
            'sequenceDiagram\n    ${1:Alice}->>+${2:Bob}: ${3:Hello Bob, how are you?}\n    ${2:Bob}-->>-${1:Alice}: ${4:Great!}',
          insertTextRules:
            monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
          documentation: 'Create a sequence diagram',
          range,
        },
        {
          label: 'classDiagram',
          kind: monaco.languages.CompletionItemKind.Snippet,
          insertText:
            'classDiagram\n    class ${1:Animal} {\n        +${2:name}: String\n        +${3:makeSound}()\n    }',
          insertTextRules:
            monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
          documentation: 'Create a class diagram',
          range,
        },
      ];

      return { suggestions };
    },
  });
}
