import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getDbFromContext } from '@/lib/db-utils';
import { users, projects } from '@/lib/db-schema';

export async function GET() {
  try {
    const session = await auth();
    const db = getDbFromContext();

    // Get current session info
    const sessionInfo = {
      session,
      userId: session?.user?.id,
    };

    // Get all users
    const allUsers = await db.select().from(users);

    // Get all projects
    const allProjects = await db.select().from(projects);

    return NextResponse.json({
      sessionInfo,
      allUsers,
      allProjects,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: String(error),
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}
