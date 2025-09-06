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
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="border-b border-gray-100">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <svg width="24" height="24" viewBox="0 0 33 33" fill="none" xmlns="http://www.w3.org/2000/svg">
                <g clipPath="url(#clip0_1094_102908)">
                  <path d="M0.501953 4.4032C0.501953 2.4611 2.01005 0.886719 3.87037 0.886719H29.1335C30.9939 0.886719 32.502 2.4611 32.502 4.4032V29.3702C32.502 31.3123 30.9939 32.8867 29.1335 32.8867H3.87037C2.01005 32.8867 0.501953 31.3123 0.501953 29.3702V4.4032Z" fill="white"/>
                  <path d="M19.1433 10.0387C19.1433 10.8121 18.879 11.4683 18.3503 12.0073C17.8217 12.5463 17.1781 12.8158 16.4196 12.8158C15.6381 12.8158 14.983 12.5463 14.4544 12.0073C13.9258 11.4683 13.6614 10.8121 13.6614 10.0387C13.6614 9.2654 13.9258 8.60922 14.4544 8.07022C14.983 7.53122 15.6381 7.26172 16.4196 7.26172C17.1781 7.26172 17.8217 7.53122 18.3503 8.07022C18.879 8.60922 19.1433 9.2654 19.1433 10.0387ZM13.627 19.771C13.627 18.9977 13.8913 18.3415 14.4199 17.8025C14.9716 17.2401 15.6381 16.9588 16.4196 16.9588C17.1551 16.9588 17.7987 17.2401 18.3503 17.8025C18.9019 18.3415 19.2237 18.9508 19.3157 19.6304C19.4995 20.8959 19.2697 22.1496 18.6261 23.3917C18.0055 24.6337 17.1091 25.5828 15.9369 26.239C15.2933 26.614 14.7647 26.6023 14.351 26.2039C13.9602 25.8289 14.0752 25.3836 14.6957 24.8681C15.0405 24.6103 15.3278 24.2822 15.5577 23.8838C15.7875 23.4854 15.9369 23.0753 16.0059 22.6535C16.0289 22.466 15.9484 22.3723 15.7645 22.3723C15.3048 22.3488 14.8336 22.0911 14.351 21.5989C13.8683 21.1068 13.627 20.4975 13.627 19.771Z" fill="currentColor"/>
                </g>
                <defs>
                  <clipPath id="clip0_1094_102908">
                    <rect width="32" height="32" fill="white" transform="translate(0.501953 0.886719)"/>
                  </clipPath>
                </defs>
              </svg>
              <span className="text-xl font-bold text-black">My tldraw</span>
            </div>
            <Button variant="outline" asChild>
              <Link href="/auth/signin">Sign In</Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="container mx-auto px-4">
        <div className="text-center max-w-4xl mx-auto py-20">
          <h1 className="text-6xl font-bold text-black mb-8 leading-tight">
            Digital drawing,<br />
            <span className="text-gray-600">simplified</span>
          </h1>
          <p className="text-xl text-gray-600 mb-12 max-w-2xl mx-auto leading-relaxed">
            A clean, fast drawing application with cloud synchronization.
            Create, organize, and access your drawings from anywhere.
          </p>

          <div className="flex justify-center space-x-4 mb-20">
            <Button size="lg" className="bg-black text-white hover:bg-gray-800" asChild>
              <Link href="/auth/signin">
                Start Drawing
                <ArrowRightIcon className="w-5 h-5 ml-2" />
              </Link>
            </Button>
          </div>

          {/* Features Grid */}
          <div className="grid md:grid-cols-3 gap-12 mb-20">
            <div className="text-center">
              <div className="w-16 h-16 bg-black rounded-full flex items-center justify-center mx-auto mb-6">
                <PencilIcon className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-xl font-semibold mb-4 text-black">Powerful Tools</h3>
              <p className="text-gray-600 leading-relaxed">
                Full-featured drawing canvas with pen, shapes, text, and more.
                Everything you need for creative work.
              </p>
            </div>

            <div className="text-center">
              <div className="w-16 h-16 bg-black rounded-full flex items-center justify-center mx-auto mb-6">
                <FolderIcon className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-xl font-semibold mb-4 text-black">Smart Organization</h3>
              <p className="text-gray-600 leading-relaxed">
                Organize drawings into projects and folders.
                Create structures that make sense for your workflow.
              </p>
            </div>

            <div className="text-center">
              <div className="w-16 h-16 bg-black rounded-full flex items-center justify-center mx-auto mb-6">
                <svg
                  className="w-8 h-8 text-white"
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
              </div>
              <h3 className="text-xl font-semibold mb-4 text-black">Cloud Sync</h3>
              <p className="text-gray-600 leading-relaxed">
                Automatic synchronization keeps your work safe and
                accessible from any device, anywhere.
              </p>
            </div>
          </div>

          {/* CTA Section */}
          <div className="bg-gray-50 rounded-2xl p-12 border border-gray-100">
            <h2 className="text-3xl font-semibold mb-6 text-black">
              Ready to start creating?
            </h2>
            <p className="text-gray-600 mb-8 text-lg">
              Sign in with your Google account and begin drawing immediately.
              No setup required.
            </p>
            <Button size="lg" className="bg-black text-white hover:bg-gray-800" asChild>
              <Link href="/auth/signin">Get Started</Link>
            </Button>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-100 mt-20">
        <div className="container mx-auto px-4 py-8">
          <div className="text-center text-gray-500 text-sm">
            © 2025 Draw • Thitiphon. Built with tldraw.
          </div>
        </div>
      </footer>
    </div>
  );
}
