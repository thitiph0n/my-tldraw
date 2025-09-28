'use server'

import { revalidatePath } from 'next/cache'
import { assets, projects } from './db-schema'
import { auth } from './auth'
import { and, eq, inArray } from 'drizzle-orm'
import { getDbFromContext } from './db-utils'
import { getCloudflareContext } from '@opennextjs/cloudflare'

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

    // Collect assets tied to the projects we are deleting
    const projectAssets = idsToDelete.length
      ? await db
          .select()
          .from(assets)
          .where(and(inArray(assets.projectId, idsToDelete), eq(assets.userId, userId)))
      : []

    let r2Bucket: R2Bucket | null = null
    try {
      const { env } = getCloudflareContext()
      r2Bucket = env?.ASSETS_BUCKET ?? null
    } catch (error) {
      console.warn('Cloudflare context unavailable during asset cleanup:', error)
    }

    if (projectAssets.length > 0) {
      await Promise.all(
        projectAssets.map(async (asset) => {
          if (!r2Bucket || asset.url.startsWith('data:')) return

          const extension = asset.fileName.split('.').pop() || ''
          const objectKey = extension
            ? `${asset.projectId}/${asset.id}.${extension}`
            : `${asset.projectId}/${asset.id}`

          try {
            await r2Bucket.delete(objectKey)
          } catch (error) {
            console.error(`Failed to delete asset ${asset.id} from R2:`, error)
          }
        })
      )

      await db
        .delete(assets)
        .where(and(inArray(assets.id, projectAssets.map((asset) => asset.id)), eq(assets.userId, userId)))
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
