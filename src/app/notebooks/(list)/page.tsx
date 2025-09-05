// Server component wrapper that fetches data; client list moved to separate component

import { auth } from '@/lib/auth';
import { getDbFromContext } from '@/lib/db-utils';
import { projects } from '@/lib/db-schema';
import { eq, desc } from 'drizzle-orm';
import ProjectsListClient from '@/app/notebooks/(list)/projects-list-client';

export default async function ProjectsPage() {
  const session = await auth();
  if (!session?.user?.id) return null;

  const db = getDbFromContext();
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
}
