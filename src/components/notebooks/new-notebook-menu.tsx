import Link from 'next/link';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { PlusIcon, PencilRulerIcon, WorkflowIcon } from 'lucide-react';

interface NewNotebookMenuProps {
  parentId?: string;
  variant?: 'default' | 'outline';
  size?: 'default' | 'sm';
}

export function NewNotebookMenu({
  parentId,
  variant = 'default',
  size = 'default',
}: NewNotebookMenuProps) {
  const parentQuery = parentId ? `&parent=${parentId}` : '';

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant={variant} size={size}>
          <PlusIcon className="w-4 h-4 mr-2" />
          New Notebook
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-[220px]">
        <DropdownMenuItem asChild>
          <Link
            href={`/notebooks/new?type=drawing${parentQuery}`}
            className="flex flex-col gap-0.5"
          >
            <span className="flex items-center gap-2 text-sm font-medium text-foreground">
              <PencilRulerIcon className="w-4 h-4" /> Drawing Canvas
            </span>
            <span className="text-xs text-muted-foreground">
              Sketch freely using the tldraw editor
            </span>
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link
            href={`/notebooks/new?type=diagram${parentQuery}`}
            className="flex flex-col gap-0.5"
          >
            <span className="flex items-center gap-2 text-sm font-medium text-foreground">
              <WorkflowIcon className="w-4 h-4" /> Mermaid Diagram
            </span>
            <span className="text-xs text-muted-foreground">
              Structure flows with the Mermaid live editor
            </span>
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
