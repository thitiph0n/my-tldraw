'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ItemCard } from '@/components/notebooks/item-card';
import { NewNotebookMenu } from '@/components/notebooks/new-notebook-menu';
import { PlusIcon, SearchIcon } from 'lucide-react';

interface ProjectLike {
  id: string;
  name: string;
  description?: string | null;
  type: string;
  thumbnailUrl?: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export default function ProjectsListClient({
  initialProjects,
}: {
  initialProjects: ProjectLike[];
}) {
  const [searchQuery, setSearchQuery] = useState('');

  const filtered = useMemo(() => {
    return initialProjects.filter((p) =>
      p.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [initialProjects, searchQuery]);

  const folders = filtered.filter((p) => p.type === 'folder');
  const drawings = filtered.filter((p) => p.type === 'drawing');
  const diagrams = filtered.filter((p) => p.type === 'diagram');
  const notebooks = filtered.filter((p) => p.type !== 'folder');

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">My Notebooks</h1>
          <p className="text-gray-600 dark:text-gray-400">
            {filtered.length} total items ({folders.length} folders,{' '}
            {notebooks.length} notebooks · {drawings.length} drawings · {diagrams.length}{' '}
            diagrams)
          </p>
        </div>
        <div className="flex space-x-3">
          <Button variant="outline" asChild>
            <Link href="/notebooks/new?type=folder">
              <PlusIcon className="w-4 h-4 mr-2" />
              New Folder
            </Link>
          </Button>
          <NewNotebookMenu />
        </div>
      </div>

      <div className="flex space-x-4">
        <div className="relative flex-1 max-w-md">
          <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500 w-4 h-4" />
          <Input
            placeholder="Search notebooks..."
            className="pl-10"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {filtered.length > 0 ? (
        <div className="space-y-8">
          {folders.length > 0 && (
            <div>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
                Folders ({folders.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {folders.map((p) => (
                  <ItemCard
                    key={p.id}
                    project={{
                      ...p,
                      updatedAt: p.updatedAt ? new Date(p.updatedAt) : null,
                    }}
                  />
                ))}
              </div>
            </div>
          )}
          {notebooks.length > 0 && (
            <div>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
                Notebooks ({notebooks.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {notebooks.map((p) => (
                  <ItemCard
                    key={p.id}
                    project={{
                      ...p,
                      updatedAt: p.updatedAt ? new Date(p.updatedAt) : null,
                    }}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="text-center py-12">
          <div className="max-w-md mx-auto">
            <div className="mb-4">
              <svg
                className="w-16 h-16 text-gray-400 dark:text-gray-500 mx-auto"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
                />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
              No notebooks yet
            </h3>
            <p className="text-gray-600 dark:text-gray-400 mb-6">
              Get started by creating your first notebook or organizing with
              folders.
            </p>
            <div className="flex justify-center space-x-4">
              <NewNotebookMenu />
              <Button variant="outline" asChild>
                <Link href="/notebooks/new?type=folder">Create Folder</Link>
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
