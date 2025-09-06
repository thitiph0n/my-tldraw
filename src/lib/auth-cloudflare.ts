// Cloudflare-compatible auth implementation
import { NextRequest, NextResponse } from 'next/server';

const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || '';
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET || '';
const NEXTAUTH_SECRET = process.env.NEXTAUTH_SECRET || 'development-secret';
const NEXTAUTH_URL = process.env.NEXTAUTH_URL || 'http://localhost:3000';

interface GoogleTokenResponse {
  access_token: string;
  expires_in: number;
  refresh_token?: string;
  scope: string;
  token_type: string;
  id_token?: string;
}

interface GoogleUserInfo {
  id: string;
  email: string;
  verified_email: boolean;
  name: string;
  given_name: string;
  family_name: string;
  picture: string;
}

export async function handleGoogleAuth(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');

  if (!code) {
    // Redirect to Google OAuth
    const googleAuthUrl = new URL(
      'https://accounts.google.com/o/oauth2/v2/auth'
    );
    googleAuthUrl.searchParams.set('client_id', GOOGLE_CLIENT_ID);
    googleAuthUrl.searchParams.set(
      'redirect_uri',
      `${NEXTAUTH_URL}/api/auth/callback/google`
    );
    googleAuthUrl.searchParams.set('response_type', 'code');
    googleAuthUrl.searchParams.set('scope', 'openid email profile');
    googleAuthUrl.searchParams.set('state', state || '/notebooks');

    return NextResponse.redirect(googleAuthUrl.toString());
  }

  try {
    // Exchange code for tokens
    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        client_id: GOOGLE_CLIENT_ID,
        client_secret: GOOGLE_CLIENT_SECRET,
        code,
        grant_type: 'authorization_code',
        redirect_uri: `${NEXTAUTH_URL}/api/auth/callback/google`,
      }),
    });

    if (!tokenResponse.ok) {
      throw new Error('Failed to exchange code for token');
    }

    const tokens: GoogleTokenResponse = await tokenResponse.json();

    // Get user info
    const userResponse = await fetch(
      'https://www.googleapis.com/oauth2/v2/userinfo',
      {
        headers: {
          Authorization: `Bearer ${tokens.access_token}`,
        },
      }
    );

    if (!userResponse.ok) {
      throw new Error('Failed to get user info');
    }

    const user: GoogleUserInfo = await userResponse.json();

    // Create a consistent user ID format (prefix Google ID to ensure uniqueness)
    const consistentUserId = `google_${user.id}`;

    // Create session token (simple implementation)
    const sessionToken = await createSessionToken({
      id: consistentUserId,
      email: user.email,
      name: user.name,
      image: user.picture,
    });

    // Set session cookie and redirect
    const callbackUrl = state || '/notebooks';
    const response = NextResponse.redirect(`${NEXTAUTH_URL}${callbackUrl}`);

    response.cookies.set('session-token', sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7, // 7 days
      path: '/',
    });

    return response;
  } catch (error) {
    console.error('Auth error:', error);
    return NextResponse.redirect(`${NEXTAUTH_URL}/auth/signin?error=AuthError`);
  }
}

async function createSessionToken(user: {
  id: string;
  email: string;
  name: string;
  image: string;
}) {
  // Simple JWT-like token (in production, use proper JWT library)
  const payload = {
    user,
    exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7, // 7 days
  };

  // In a real implementation, you'd want to sign this properly
  return btoa(JSON.stringify(payload));
}

export async function getSessionFromToken(token: string) {
  try {
    const payload = JSON.parse(atob(token));

    if (payload.exp < Math.floor(Date.now() / 1000)) {
      return null; // Token expired
    }

    return payload.user;
  } catch {
    return null;
  }
}

export async function getSession(request: NextRequest) {
  const token = request.cookies.get('session-token')?.value;
  if (!token) return null;

  return getSessionFromToken(token);
}
