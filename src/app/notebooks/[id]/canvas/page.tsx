import { notFound, redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { projects } from '@/lib/db';
import { eq, and } from 'drizzle-orm';
import { DrawingCanvas } from '@/components/drawing/canvas';
import { getDbFromContext } from '@/lib/db-utils';

interface DrawingPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function DrawingPage({ params }: DrawingPageProps) {
  const { id } = await params;
  const session = await auth();

  if (!session?.user?.id) {
    redirect('/auth/signin');
  }

  // Get the drawing project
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
