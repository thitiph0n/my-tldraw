import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const callbackUrl = url.searchParams.get('callbackUrl') || '/';

  const response = NextResponse.redirect(
    `${process.env.NEXTAUTH_URL || 'http://localhost:3000'}${callbackUrl}`
  );

  // Clear the session cookie
  response.cookies.set('session-token', '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 0,
    path: '/',
  });

  return response;
}

export async function POST(request: NextRequest) {
  return GET(request);
}
