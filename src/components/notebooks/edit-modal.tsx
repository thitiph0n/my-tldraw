'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'

interface Project {
  id: string
  name: string
  description?: string | null
  type: string
}

interface EditModalProps {
  project: Project
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function EditModal({ project, open, onOpenChange }: EditModalProps) {
  const [isLoading, setIsLoading] = useState(false)
  const router = useRouter()

  const itemType = project.type === 'folder' ? 'Folder' : project.type === 'diagram' ? 'Diagram' : 'Notebook'

  async function handleSubmit(formData: FormData) {
    setIsLoading(true)
    
    try {
      const response = await fetch(`/api/projects/${project.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: formData.get('name'),
          description: formData.get('description'),
        }),
      })

      if (response.ok) {
        onOpenChange(false)
        router.refresh()
      }
    } catch (error) {
      console.error('Failed to update item:', error)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Edit {itemType}</DialogTitle>
          <DialogDescription>
            Update the {itemType.toLowerCase()} name and description.
          </DialogDescription>
        </DialogHeader>
        <form action={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">{itemType} Name *</Label>
            <Input
              id="name"
              name="name"
              defaultValue={project.name}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="description">Description (optional)</Label>
            <Textarea
              id="description"
              name="description"
              defaultValue={project.description || ''}
              placeholder={`Describe your ${itemType.toLowerCase()}...`}
              rows={3}
            />
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? 'Saving...' : 'Save Changes'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
