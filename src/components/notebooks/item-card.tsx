'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu'
import { FolderIcon, FileImageIcon, WorkflowIcon, MoreHorizontalIcon, EditIcon, TrashIcon } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { EditModal } from './edit-modal'
import { deleteProject } from '@/lib/actions'

interface Project {
  id: string
  name: string
  description?: string | null
  type: string
  thumbnailUrl?: string | null
  updatedAt: Date | null
}

interface ItemCardProps {
  project: Project
}

export function ItemCard({ project }: ItemCardProps) {
  const isFolder = project.type === 'folder'
  const isDiagram = project.type === 'diagram'
  const href = `/notebooks/${project.id}`
  const [editModalOpen, setEditModalOpen] = useState(false)
  const [isPending, startTransition] = useTransition()

  const handleDelete = () => {
    if (confirm('Are you sure you want to delete this item and all its contents?')) {
      startTransition(() => {
        deleteProject(project.id)
      })
    }
  }

  return (
    <Card className={`group hover:shadow-md transition-shadow bg-white dark:bg-zinc-900 border-gray-200 dark:border-zinc-700 ${isPending ? 'opacity-50' : ''}`}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center space-x-3 flex-1 min-w-0">
            {isFolder ? (
              <FolderIcon className="w-6 h-6 text-blue-600 flex-shrink-0" />
            ) : isDiagram ? (
              <WorkflowIcon className="w-6 h-6 text-purple-600 flex-shrink-0" />
            ) : (
              <div className="w-6 h-6 flex-shrink-0">
                {project.thumbnailUrl ? (
                  <img 
                    src={project.thumbnailUrl} 
                    alt={project.name}
                    className="w-full h-full rounded object-cover"
                  />
                ) : (
                  <FileImageIcon className="w-6 h-6 text-green-600" />
                )}
              </div>
            )}
            
            <div className="min-w-0 flex-1">
              <Link
                href={href}
                className="block text-sm font-medium text-gray-900 dark:text-gray-100 hover:text-blue-600 dark:hover:text-blue-400 truncate"
              >
                {project.name}
              </Link>
              {project.description && (
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 line-clamp-2">
                  {project.description}
                </p>
              )}
            </div>
          </div>
          
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="opacity-0 group-hover:opacity-100 data-[state=open]:opacity-100 transition-opacity h-8 w-8 text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
              >
                <MoreHorizontalIcon className="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="bg-white dark:bg-zinc-900 border-gray-200 dark:border-zinc-700">
              <DropdownMenuItem
                onClick={() => setEditModalOpen(true)}
                className="text-gray-900 dark:text-zinc-100 hover:bg-gray-100 dark:hover:bg-zinc-800"
              >
                <EditIcon className="w-4 h-4 mr-2" />
                Rename
              </DropdownMenuItem>
              <DropdownMenuItem
                className="text-destructive hover:bg-red-50 dark:hover:bg-red-900/20"
                onClick={handleDelete}
              >
                <TrashIcon className="w-4 h-4 mr-2" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        
        <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
          <span className="capitalize">{project.type}</span>
          {project.updatedAt && (
            <span>{formatDistanceToNow(new Date(project.updatedAt), { addSuffix: true })}</span>
          )}
        </div>
      </CardContent>
      
      <EditModal 
        project={project}
        open={editModalOpen}
        onOpenChange={setEditModalOpen}
      />
    </Card>
  )
}
