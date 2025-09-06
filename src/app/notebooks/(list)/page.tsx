// Server component wrapper that fetches data; client list moved to separate component

import { auth } from '@/lib/auth';
import { getDbFromContext } from '@/lib/db-utils';
import { projects } from '@/lib/db-schema';
import { eq, desc } from 'drizzle-orm';
import ProjectsListClient from '@/app/notebooks/(list)/projects-list-client';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: "Notebooks • Draw • Thitiphon",
  description: "Manage your drawing projects and notebooks. Create, organize, and access your digital drawings with cloud synchronization.",
};

export default async function ProjectsPage() {
  const session = await auth();
  if (!session?.user?.id) return null;

  const db = getDbFromContext();

  try {
    const userProjects = await db
      .select()
      .from(projects)
      .where(eq(projects.userId, session.user.id))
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
