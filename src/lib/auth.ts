// Simplified auth implementation for D1 (mock only for now)
import { getDbFromContext } from './db-utils';
import { users } from './db-schema';
import { eq } from 'drizzle-orm';

export interface User {
  id: string;
  name?: string | null;
  email: string;
  image?: string | null;
}

// Mock auth functions for development - replace with real auth in production
export async function auth(): Promise<{ user: User } | null> {
  // For development, return a mock user
  // In production, implement proper session management
  if (process.env.NODE_ENV === 'development') {
    const devUser = {
      id: 'dev-user-1',
      email: 'dev@example.com',
      name: 'Development User',
      image: null as string | null,
    };
    // Best-effort ensure the user exists in DB (foreign keys depend on it)
    try {
      const db = getDbFromContext();
      const existing = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.id, devUser.id))
        .limit(1);
      if (existing.length === 0) {
        await db.insert(users).values({
          id: devUser.id,
          email: devUser.email,
          name: devUser.name,
          image: devUser.image,
          emailVerified: null,
          createdAt: new Date(),
        });
      }
    } catch (e) {
      // Ignore if context not available (e.g. during static build)
    }
    return { user: devUser };
  }
  return null;
}

export async function signIn(
  provider: string,
  options?: { redirectTo?: string }
) {
  // Mock sign in - implement OAuth in production
  if (provider === 'google') {
    // Redirect to Google OAuth
    const redirectUrl = options?.redirectTo || '/dashboard';
    window.location.href = `/api/auth/signin?provider=google&redirectTo=${encodeURIComponent(
      redirectUrl
    )}`;
  }
}

export async function signOut(options?: { redirectTo?: string }) {
  // Mock sign out
  const redirectUrl = options?.redirectTo || '/';
  window.location.href = redirectUrl;
}

// Mock handlers for API routes
export const handlers = {
  GET: async (request: Request) => {
    return new Response('Auth endpoint', { status: 200 });
  },
  POST: async (request: Request) => {
    return new Response('Auth endpoint', { status: 200 });
  },
};
