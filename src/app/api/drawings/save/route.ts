import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { projects } from '@/lib/db';
import { eq, and } from 'drizzle-orm';
import { getDbFromContext } from '@/lib/db-utils';

export async function POST(request: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = (await request.json()) as { projectId?: string; data?: unknown };
    const { projectId, data } = body as { projectId: string; data: unknown };

    if (!projectId || !data) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Verify the project belongs to the user
    const db = getDbFromContext();
    const [project] = await db
      .select()
      .from(projects)
      .where(
        and(
          eq(projects.id, projectId),
          eq(projects.userId, session.user.id),
          eq(projects.type, 'drawing')
        )
      );

    if (!project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    // Update the project with the drawing data (convert to JSON string for SQLite)
    await db
      .update(projects)
      .set({
        data: JSON.stringify(data),
        updatedAt: new Date(),
      })
      .where(eq(projects.id, projectId));

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Save drawing error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
