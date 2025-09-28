import { notFound, redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { getDbFromContext } from '@/lib/db-utils';
import { projects } from '@/lib/db-schema';
import { eq, and } from 'drizzle-orm';
import { NotebooksNav } from '@/components/notebooks/nav';
import { DrawingCanvas } from '@/components/drawing/canvas';
import { MermaidEditor } from '@/components/diagram/mermaid-editor';

export const dynamic = 'force-dynamic';

// This component renders the drawing canvas outside the layout
function DrawingView({
  item,
}: {
  item: { id: string; name: string; data?: string | unknown };
}) {
  // Parse JSON data if it exists
  let initialData = null;
  if (item.data) {
    try {
      initialData =
        typeof item.data === 'string' ? JSON.parse(item.data) : item.data;
    } catch (error) {
      console.error('Error parsing drawing data:', error);
      initialData = null;
    }
  }

  return (
    <div className="h-screen w-screen">
      <DrawingCanvas
        projectId={item.id}
        initialData={initialData}
        projectName={item.name}
      />
    </div>
  );
}

// Mermaid diagram view wraps the live editor
function DiagramView({
  item,
}: {
  item: { id: string; name: string; data?: string | unknown };
}) {
  let initialData = null;
  if (item.data) {
    try {
      initialData =
        typeof item.data === 'string' ? JSON.parse(item.data) : item.data;
    } catch (error) {
      console.error('Error parsing diagram data:', error);
      initialData = null;
    }
  }

  // Ensure the passed data matches MermaidDiagramData: { code: string; theme?: string }
  const diagramData = (() => {
    if (!initialData || typeof initialData !== 'object') return null;
    const maybe = initialData as { code?: unknown; theme?: unknown };
    if (typeof maybe.code !== 'string') return null;
    return {
      code: maybe.code,
      theme: typeof maybe.theme === 'string' ? maybe.theme : undefined,
    };
  })();

  return (
    <MermaidEditor
      projectId={item.id}
      projectName={item.name}
      initialData={diagramData}
    />
  );
}

interface NotebookLayoutProps {
  children: React.ReactNode;
  params: Promise<{
    id: string;
  }>;
}

export default async function NotebookLayout({
  children,
  params,
}: NotebookLayoutProps) {
  const { id } = await params;
  const session = await auth();

  if (!session?.user?.id) {
    redirect('/auth/signin');
  }

  const db = getDbFromContext();
  // Get the item to check its type
  const [item] = await db
    .select()
    .from(projects)
    .where(and(eq(projects.id, id), eq(projects.userId, session.user.id)));

  if (!item) {
    notFound();
  }

  // If it's a drawing, render the canvas directly and ignore the page component
  if (item.type === 'drawing') {
    return <DrawingView item={item} />;
  }

  if (item.type === 'diagram') {
    return <DiagramView item={item} />;
  }

  // For folders, use the standard notebooks layout and render the page component
  return (
    <>
      <NotebooksNav user={session.user} />
      <main className="container mx-auto px-4 py-8">{children}</main>
    </>
  );
}
