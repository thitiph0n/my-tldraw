import { notFound, redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { getDbFromContext } from '@/lib/db-utils';
import { projects } from '@/lib/db-schema';
import { eq, and } from 'drizzle-orm';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ItemCard } from '@/components/notebooks/item-card';
import { NewNotebookMenu } from '@/components/notebooks/new-notebook-menu';
import { PlusIcon, SearchIcon, ArrowLeftIcon, FolderIcon } from 'lucide-react';

interface NotebookPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function NotebookPage({ params }: NotebookPageProps) {
  const { id } = await params;
  const session = await auth();

  if (!session?.user?.id) {
    redirect('/auth/signin');
  }

  const db = getDbFromContext();
  // Get the item (must be a folder, notebooks are handled by the layout)
  const [item] = await db
    .select()
    .from(projects)
    .where(
      and(
        eq(projects.id, id),
        eq(projects.userId, session.user.id),
        eq(projects.type, 'folder')
      )
    );

  if (!item) {
    notFound();
  }

  // If it's a folder, show folder contents
  const folderContents = await db
    .select()
    .from(projects)
    .where(
      and(eq(projects.parentId, item.id), eq(projects.userId, session.user.id))
    );

  // Serialize the data to ensure compatibility with client components
  const serializedContents = folderContents.map((project) => ({
    ...project,
    createdAt: project.createdAt ? new Date(project.createdAt) : null,
    updatedAt: project.updatedAt ? new Date(project.updatedAt) : null,
  }));

  const subfolders = serializedContents.filter((p) => p.type === 'folder');
  const drawings = serializedContents.filter((p) => p.type === 'drawing');
  const diagrams = serializedContents.filter((p) => p.type === 'diagram');
  const notebooks = serializedContents.filter((p) => p.type !== 'folder');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center space-x-4">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/notebooks">
            <ArrowLeftIcon className="w-4 h-4 mr-2" />
            Back to All Notebooks
          </Link>
        </Button>
      </div>

      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <FolderIcon className="w-8 h-8 text-blue-600" />
          <div>
            <h1 className="text-2xl font-bold text-foreground">{item.name}</h1>
            {item.description && (
              <p className="text-muted-foreground">{item.description}</p>
            )}
            <p className="text-sm text-muted-foreground mt-1">
              {serializedContents.length} items ({subfolders.length} folders,{' '}
              {notebooks.length} notebooks · {drawings.length} drawings ·{' '}
              {diagrams.length} diagrams)
            </p>
          </div>
        </div>

        <div className="flex space-x-3">
          <Button variant="outline" asChild>
            <Link href={`/notebooks/new?type=folder&parent=${item.id}`}>
              <PlusIcon className="w-4 h-4 mr-2" />
              New Folder
            </Link>
          </Button>
          <NewNotebookMenu parentId={item.id} />
        </div>
      </div>

      {/* Search */}
      <div className="flex space-x-4">
        <div className="relative flex-1 max-w-md">
          <SearchIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <Input placeholder="Search in this folder..." className="pl-10" />
        </div>
      </div>

      {/* Folder Contents */}
      {serializedContents.length > 0 ? (
        <div className="space-y-8">
          {subfolders.length > 0 && (
            <div>
              <h2 className="text-lg font-semibold text-foreground mb-4">
                Folders ({subfolders.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {subfolders.map((project) => (
                  <ItemCard key={project.id} project={project} />
                ))}
              </div>
            </div>
          )}

          {notebooks.length > 0 && (
            <div>
              <h2 className="text-lg font-semibold text-foreground mb-4">
                Notebooks ({notebooks.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {notebooks.map((project) => (
                  <ItemCard key={project.id} project={project} />
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="text-center py-12">
          <div className="max-w-md mx-auto">
            <div className="mb-4">
              <FolderIcon className="w-16 h-16 text-gray-400 mx-auto" />
            </div>
            <h3 className="text-lg font-medium text-foreground mb-2">
              Empty folder
            </h3>
            <p className="text-muted-foreground mb-6">
              This folder is empty. Add some notebooks or create subfolders to
              organize your work.
            </p>
            <div className="flex justify-center space-x-4">
              <NewNotebookMenu parentId={item.id} />
              <Button variant="outline" asChild>
                <Link href={`/notebooks/new?type=folder&parent=${item.id}`}>
                  Create Folder
                </Link>
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
