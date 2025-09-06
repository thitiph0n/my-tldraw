import NextAuth from 'next-auth';
import GoogleProvider from 'next-auth/providers/google';
import { NextApiRequest, NextApiResponse } from 'next';

// NextAuth v4 configuration for Cloudflare Workers
export const authOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID || 'missing-google-client-id',
      clientSecret:
        process.env.GOOGLE_CLIENT_SECRET || 'missing-google-client-secret',
      // Add httpOptions for Cloudflare compatibility
      httpOptions: {
        timeout: 10000,
      },
    }),
  ],
  callbacks: {
    async session({ session, token }: { session: any; token: any }) {
      if (token?.sub) {
        (session as any).user = { ...(session.user || {}), id: token.sub };
      }
      return session;
    },
    async jwt({ token, account }: { token: any; account: any }) {
      if (account) {
        token.accessToken = account.access_token;
      }
      return token;
    },
  },
  session: { strategy: 'jwt' as const },
  // Add secret for JWT signing
  secret: process.env.NEXTAUTH_SECRET || 'fallback-secret-for-development',
  // Configure for Cloudflare environment
  trustHost: true,
  useSecureCookies: process.env.NODE_ENV === 'production',
};

// NextAuth v4 returns a handler function, not an object
const nextAuthHandler = NextAuth(authOptions);

// Create route handlers for App Router
export const nextAuthHandlers = {
  GET: nextAuthHandler,
  POST: nextAuthHandler,
};

// For v4 compatibility, we need to create our own signIn/signOut functions
export async function signIn(
  provider?: string,
  options?: { redirectTo?: string; redirect?: boolean }
) {
  if (typeof window !== 'undefined') {
    // Client-side redirect
    const callbackUrl = options?.redirectTo || '/notebooks';
    window.location.href = `/api/auth/signin/${provider}?callbackUrl=${encodeURIComponent(
      callbackUrl
    )}`;
  }
  return { error: null };
}

export async function signOut(options?: {
  redirectTo?: string;
  redirect?: boolean;
}) {
  if (typeof window !== 'undefined') {
    // Client-side redirect
    const callbackUrl = options?.redirectTo || '/';
    window.location.href = `/api/auth/signout?callbackUrl=${encodeURIComponent(
      callbackUrl
    )}`;
  }
  return { error: null };
}
