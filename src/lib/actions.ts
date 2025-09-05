'use server'

import { revalidatePath } from 'next/cache'
import { projects } from './db-schema'
import { auth } from './auth'
import { and, eq, inArray } from 'drizzle-orm'
import { getDbFromContext } from './db-utils'

// Helper function to recursively get all child project IDs
async function getChildProjectIds(projectId: string, userId: string): Promise<string[]> {
  const db = getDbFromContext()
  const children = await db
    .select({ id: projects.id })
    .from(projects)
    .where(and(eq(projects.parentId, projectId), eq(projects.userId, userId)))

  const childIds = children.map((child) => child.id)
  
  let descendantIds: string[] = []
  for (const childId of childIds) {
    descendantIds = descendantIds.concat(await getChildProjectIds(childId, userId))
  }

  return childIds.concat(descendantIds)
}

export async function deleteProject(projectId: string) {
  const session = await auth()
  const userId = session?.user?.id

  if (!userId) {
    return { error: 'Unauthorized' }
  }

  try {
    const db = getDbFromContext()
    // Find the project to be deleted
    const [projectToDelete] = await db
      .select()
      .from(projects)
      .where(and(eq(projects.id, projectId), eq(projects.userId, userId)))

    if (!projectToDelete) {
      return { error: 'Project not found' }
    }

    // If it's a folder, find all descendant projects
    let idsToDelete = [projectId]
    if (projectToDelete.type === 'folder') {
      const descendantIds = await getChildProjectIds(projectId, userId)
      idsToDelete = idsToDelete.concat(descendantIds)
    }

    // Delete the project and all its descendants
    if (idsToDelete.length > 0) {
      await db
        .delete(projects)
        .where(and(inArray(projects.id, idsToDelete), eq(projects.userId, userId)))
    }

    revalidatePath('/notebooks')
    return { success: true }
  } catch (error) {
    console.error('Failed to delete project:', error)
    return { error: 'Failed to delete project' }
  }
}
