import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { projects } from '@/lib/db';
import { eq, and } from 'drizzle-orm';
import { getDbFromContext } from '@/lib/db-utils';

interface DiagramPayload {
  projectId: string;
  data: {
    code: string;
    theme?: string;
  };
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = (await request.json()) as DiagramPayload | null;

    if (!body?.projectId || !body.data?.code) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    const { projectId, data } = body;

    const db = getDbFromContext();
    const [project] = await db
      .select()
      .from(projects)
      .where(
        and(
          eq(projects.id, projectId),
          eq(projects.userId, session.user.id),
          eq(projects.type, 'diagram')
        )
      );

    if (!project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    await db
      .update(projects)
      .set({
        data: JSON.stringify({
          code: data.code,
          theme: data.theme,
        }),
        updatedAt: new Date(),
      })
      .where(eq(projects.id, projectId));

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Save diagram error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
