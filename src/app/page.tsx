import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { PencilIcon, FolderIcon, ArrowRightIcon } from 'lucide-react';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: "Draw • Thitiphon",
  description: "A web-based drawing application with cloud synchronization. Create, organize, and collaborate on digital drawings with seamless cloud backup.",
};

export default async function Home() {
  const session = await auth();

  if (session?.user) {
    redirect('/notebooks');
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="container mx-auto px-4 py-16">
        <div className="text-center max-w-4xl mx-auto">
          <h1 className="text-5xl font-bold text-gray-900 mb-6">
            draw.thitiphon.me
          </h1>
          <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
            A simple, fast, and reliable drawing platform that combines the ease
            of modern drawing tools with robust project organization and
            real-time collaboration features.
          </p>

          <div className="flex justify-center space-x-4 mb-16">
            <Button size="lg" asChild>
              <Link href="/auth/signin">
                Get Started
                <ArrowRightIcon className="w-5 h-5 ml-2" />
              </Link>
            </Button>
            <Button variant="outline" size="lg" asChild>
              <Link href="/auth/signin">Sign In</Link>
            </Button>
          </div>

          {/* Features */}
          <div className="grid md:grid-cols-3 gap-8 mb-16">
            <div className="bg-white rounded-lg p-8 shadow-sm">
              <PencilIcon className="w-12 h-12 text-blue-600 mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-3">Powerful Drawing</h3>
              <p className="text-gray-600">
                Full-featured drawing canvas with pen, shapes, text, and more.
                Perfect for sketching, diagramming, and creative work.
              </p>
            </div>

            <div className="bg-white rounded-lg p-8 shadow-sm">
              <FolderIcon className="w-12 h-12 text-green-600 mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-3">
                Project Organization
              </h3>
              <p className="text-gray-600">
                Organize your drawings into projects and folders. Create nested
                structures for better organization and quick access.
              </p>
            </div>

            <div className="bg-white rounded-lg p-8 shadow-sm">
              <svg
                className="w-12 h-12 text-purple-600 mx-auto mb-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M9 19l3 3m0 0l3-3m-3 3V10"
                />
              </svg>
              <h3 className="text-xl font-semibold mb-3">Cloud Sync</h3>
              <p className="text-gray-600">
                Automatic cloud synchronization keeps your work safe and
                accessible from any device. Never lose your drawings again.
              </p>
            </div>
          </div>

          <div className="bg-white rounded-lg p-8 shadow-sm">
            <h2 className="text-2xl font-semibold mb-4">
              Ready to start drawing?
            </h2>
            <p className="text-gray-600 mb-6">
              Sign in with your Google account and start creating amazing
              drawings right away.
            </p>
            <Button size="lg" asChild>
              <Link href="/auth/signin">Sign In with Google</Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
