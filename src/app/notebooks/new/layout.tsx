import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { NotebooksNav } from '@/components/notebooks/nav';

export default async function NewNotebookLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.user) {
    redirect('/auth/signin');
  }
  return (
    <div className="min-h-screen bg-gray-50">
      <NotebooksNav user={session.user} />
      <main className="container mx-auto px-4 py-8">{children}</main>
    </div>
  );
}
