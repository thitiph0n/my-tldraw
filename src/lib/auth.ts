// Server-only auth utilities (no window usage here)
import { getDbFromContext } from './db-utils';
import { users } from './db-schema';
import { eq } from 'drizzle-orm';
import { cookies } from 'next/headers';
import { getSessionFromToken } from './auth-cloudflare';

export interface User {
  id: string;
  name?: string | null;
  email: string;
  image?: string | null;
}

// Returns the current user session
export async function auth(): Promise<{ user: User } | null> {
  // In development, return mock user
  if (process.env.NODE_ENV === 'development') {
    const devUser = {
      id: 'dev-user-1',
      email: 'dev@example.com',
      name: 'Development User',
      image: null as string | null,
    };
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
        });
      }
    } catch (_) {
      // Ignore if context not available
    }
    return { user: devUser };
  }

  // In production, check for real session
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('session-token')?.value;

    if (!token) {
      return null;
    }

    const user = await getSessionFromToken(token);
    if (!user) {
      return null;
    }

    // Ensure user exists in database
    try {
      const db = getDbFromContext();
      const existing = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.id, user.id))
        .limit(1);

      if (existing.length === 0) {
        await db.insert(users).values({
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.image,
          emailVerified: null,
        });
      }
    } catch (_) {
      // Ignore database errors
    }

    return { user };
  } catch (_) {
    return null;
  }
}

// Simple API route handlers (placeholder)
export const handlers = {
  GET: async () => new Response('Auth endpoint', { status: 200 }),
  POST: async () => new Response('Auth endpoint', { status: 200 }),
};

// Client helpers are in a separate file to avoid accidental SSR window usage
// Client signIn/signOut come from next-auth config now.
