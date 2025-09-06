// Database debug script to check current user IDs and projects
import { getDbFromContext } from './db-utils';
import { users, projects } from './db-schema';

export async function debugDatabase() {
  try {
    const db = getDbFromContext();

    console.log('=== Users in database ===');
    const allUsers = await db.select().from(users);
    console.log(allUsers);

    console.log('=== Projects in database ===');
    const allProjects = await db.select().from(projects);
    console.log(allProjects);

    return { users: allUsers, projects: allProjects };
  } catch (error) {
    console.error('Database debug error:', error);
    return { error: error instanceof Error ? error.message : String(error) };
  }
}
