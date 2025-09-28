// Server component wrapper that fetches data; client list moved to separate component

import { auth } from '@/lib/auth';
import { getDbFromContext } from '@/lib/db-utils';
import { projects } from '@/lib/db-schema';
import { eq, desc, and, isNull } from 'drizzle-orm';
import ProjectsListClient from '@/app/notebooks/(list)/projects-list-client';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: "Notebooks • Draw • Thitiphon",
  description: "Manage your notebooks and folders. Create, organize, and access your digital notebooks with cloud synchronization.",
};

export default async function ProjectsPage() {
  const session = await auth();
  if (!session?.user?.id) return null;

  const db = getDbFromContext();

  try {
    const userProjects = await db
      .select()
      .from(projects)
      .where(
        and(
          eq(projects.userId, session.user.id),
          isNull(projects.parentId)
        )
      )
      .orderBy(desc(projects.updatedAt));

    const serializedProjects = userProjects.map((project) => ({
      ...project,
      createdAt: project.createdAt
        ? new Date(project.createdAt).toISOString()
        : null,
      updatedAt: project.updatedAt
        ? new Date(project.updatedAt).toISOString()
        : null,
    }));

    return <ProjectsListClient initialProjects={serializedProjects} />;
  } catch (error) {
    console.error('Database query error:', error);
    console.error('User ID that caused error:', session.user.id);

    // Return empty list on error
    return <ProjectsListClient initialProjects={[]} />;
  }
}
