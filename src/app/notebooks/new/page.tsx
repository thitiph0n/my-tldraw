import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { projects } from '@/lib/db';
import { eq } from 'drizzle-orm';
import { generateKebabId } from '@/lib/id';
import { getDbFromContext } from '@/lib/db-utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import Link from 'next/link';

interface NewProjectPageProps {
  searchParams: Promise<{
    type?: string;
    parent?: string;
  }>;
}

export default async function NewProjectPage({
  searchParams,
}: NewProjectPageProps) {
  const session = await auth();

  if (!session?.user?.id) {
    redirect('/auth/signin');
  }

  const { type: typeParam, parent: parentId } = await searchParams;
  const allowedTypes = ['folder', 'drawing', 'diagram'] as const;
  type ProjectType = (typeof allowedTypes)[number];
  const type: ProjectType = allowedTypes.includes(typeParam as ProjectType)
    ? (typeParam as ProjectType)
    : 'drawing';

  // Build breadcrumbs if creating inside a folder
  let breadcrumbs: { id: string; name: string }[] = [];
  if (parentId) {
    try {
      const db = getDbFromContext();
      let currentId: string | null = parentId;
      let safety = 0;
      while (currentId && safety < 20) {
        safety++;
        const rows = await db
          .select({
            id: projects.id,
            name: projects.name,
            parentId: projects.parentId,
          })
          .from(projects)
          .where(eq(projects.id, currentId));
        const row = rows[0];
        if (!row) break;
        breadcrumbs.push({ id: row.id, name: row.name || 'Folder' });
        currentId = (row as { parentId?: string | null }).parentId || null;
      }
      breadcrumbs = breadcrumbs.reverse();
    } catch {
      // ignore breadcrumb errors
    }
  }

  async function createProject(formData: FormData) {
    'use server';

    const name = formData.get('name') as string;
    const description = formData.get('description') as string;

    if (!name?.trim()) {
      // Handle validation error
      return;
    }

    const projectId = generateKebabId();

    const db = getDbFromContext();
    await db.insert(projects).values({
      id: projectId,
      name: name.trim(),
      description: description?.trim() || null,
      userId: session!.user!.id,
      parentId: parentId || null,
      type,
      data: null,
    });

    redirect(`/notebooks/${projectId}`);
  }

  return (
    <div className="max-w-2xl mx-auto">
      {breadcrumbs.length > 0 && (
        <nav className="text-sm mb-4 flex flex-wrap items-center gap-1 text-muted-foreground">
          <Link href="/notebooks" className="hover:text-blue-600">
            Notebooks
          </Link>
          {breadcrumbs.map((b, i) => (
            <span key={b.id} className="flex items-center gap-1">
              <span>/</span>
              <a
                href={`/notebooks/${b.id}`}
                className="hover:text-blue-600 truncate max-w-[140px]"
              >
                {b.name}
              </a>
              {i === breadcrumbs.length - 1 && (
                <span className="opacity-70">/</span>
              )}
            </span>
          ))}
          <span className="ml-1 text-foreground font-medium">
            New{' '}
            {type === 'folder'
              ? 'Folder'
              : type === 'diagram'
              ? 'Diagram'
              : 'Notebook'}
          </span>
        </nav>
      )}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-foreground">
          Create New{' '}
          {type === 'folder'
            ? 'Folder'
            : type === 'diagram'
            ? 'Diagram'
            : 'Notebook'}
        </h1>
        <p className="text-muted-foreground">
          {type === 'folder'
            ? 'Create a folder to organize your notebooks and other folders.'
            : type === 'diagram'
            ? 'Create a new Mermaid diagram with live previews and cloud storage.'
            : 'Create a new notebook where you can sketch, diagram, and create.'}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Project Details</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={createProject} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="name">
                {type === 'folder'
                  ? 'Folder'
                  : type === 'diagram'
                  ? 'Diagram'
                  : 'Notebook'}{' '}
                Name *
              </Label>
              <Input
                id="name"
                name="name"
                placeholder={
                  type === 'folder'
                    ? 'My Folder'
                    : type === 'diagram'
                    ? 'Untitled Diagram'
                    : 'Untitled Notebook'
                }
                required
                className="w-full"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description (optional)</Label>
              <Textarea
                id="description"
                name="description"
                placeholder={
                  type === 'folder'
                    ? 'Describe what this folder will contain...'
                    : type === 'diagram'
                    ? 'Describe your diagram use case...'
                    : 'Describe your notebook...'
                }
                rows={3}
                className="w-full"
              />
            </div>

            <div className="flex justify-end space-x-3">
              <Button variant="outline" asChild>
                <Link href="/notebooks">Cancel</Link>
              </Button>
              <Button type="submit">
                Create{' '}
                {type === 'folder'
                  ? 'Folder'
                  : type === 'diagram'
                  ? 'Diagram'
                  : 'Notebook'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
