import { notFound, redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { projects } from '@/lib/db';
import { eq, and } from 'drizzle-orm';
import { DrawingCanvas } from '@/components/drawing/canvas';
import { getDbFromContext } from '@/lib/db-utils';
import { Metadata } from 'next';

interface DrawingPageProps {
  params: Promise<{
    id: string;
  }>;
}

export async function generateMetadata({ params }: DrawingPageProps): Promise<Metadata> {
  const { id } = await params;
  const session = await auth();

  if (!session?.user?.id) {
    return {
      title: "Draw • Thitiphon",
    };
  }

  try {
    const db = getDbFromContext();
    const [drawing] = await db
      .select()
      .from(projects)
      .where(
        and(
          eq(projects.id, id),
          eq(projects.userId, session.user.id),
          eq(projects.type, 'drawing')
        )
      );

    if (drawing) {
      return {
        title: `${drawing.name} • Draw • Thitiphon`,
        description: `Notebook: ${drawing.name}${drawing.description ? ` - ${drawing.description}` : ''}`,
      };
    }
  } catch (error) {
    console.error('Error generating metadata:', error);
  }

  return {
    title: "Draw • Thitiphon",
  };
}

export default async function DrawingPage({ params }: DrawingPageProps) {
  const { id } = await params;
  const session = await auth();

  if (!session?.user?.id) {
    redirect('/auth/signin');
  }

  // Get the notebook project
  const db = getDbFromContext();
  const [drawing] = await db
    .select()
    .from(projects)
    .where(
      and(
        eq(projects.id, id),
        eq(projects.userId, session.user.id),
        eq(projects.type, 'drawing')
      )
    );

  if (!drawing) {
    notFound();
  }

  // Parse JSON data if it exists
  let initialData = null;
  if (drawing.data) {
    try {
      initialData =
        typeof drawing.data === 'string'
          ? JSON.parse(drawing.data)
          : drawing.data;
    } catch (error) {
      console.error('Error parsing drawing data:', error);
      initialData = null;
    }
  }

  return (
    <div className="h-screen w-screen">
      <DrawingCanvas
        projectId={drawing.id}
        initialData={initialData}
        projectName={drawing.name}
      />
    </div>
  );
}
