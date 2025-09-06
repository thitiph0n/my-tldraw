import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { Button } from '@/components/ui/button';
import SignInButton from '@/app/auth/signin/sign-in-button';

export default async function SignInPage() {
  const session = await auth();

  if (session?.user) {
    redirect('/notebooks');
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full space-y-8 p-8 bg-white rounded-lg shadow-md">
        <div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
            Welcome to tldraw
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600">
            Sign in to access your drawings and projects
          </p>
        </div>

        <SignInButton />

        <div className="text-center text-xs text-gray-500">
          By signing in, you agree to our terms of service and privacy policy.
        </div>
      </div>
    </div>
  );
}
