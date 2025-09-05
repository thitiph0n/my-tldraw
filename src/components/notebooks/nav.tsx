import Link from 'next/link';
import { signOut } from '@/lib/auth';
import { Button } from '@/components/ui/button';
import type { User } from '@/lib/auth';

interface NotebooksNavProps {
  user: User;
}

export function NotebooksNav({ user }: NotebooksNavProps) {
  return (
    <nav className="bg-white border-b border-gray-200 px-4 py-3">
      <div className="container mx-auto flex items-center justify-between">
        <div className="flex items-center space-x-6">
          <Link href="/notebooks" className="text-xl font-bold text-blue-600">
            My tldraw
          </Link>
        </div>

        <div className="flex items-center space-x-4">
          <Button variant="outline" size="sm" asChild>
            <Link href="/notebooks/new?type=drawing">New Drawing</Link>
          </Button>

          <div className="flex items-center space-x-3">
            <div className="text-sm text-gray-700">{user.name}</div>
            {user.image && (
              <img
                src={user.image}
                alt={user.name || 'User'}
                className="w-8 h-8 rounded-full"
              />
            )}

            <form
              action={async () => {
                'use server';
                await signOut({ redirectTo: '/' });
              }}
            >
              <Button variant="ghost" size="sm" type="submit">
                Sign Out
              </Button>
            </form>
          </div>
        </div>
      </div>
    </nav>
  );
}
