'use client';

// Client-side auth utilities

export async function signIn(
  provider: string = 'google',
  options?: { redirectTo?: string }
) {
  const callbackUrl = options?.redirectTo || '/notebooks';
  const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';

  // Redirect to our custom Google auth endpoint
  window.location.href = `${baseUrl}/api/auth/signin/${provider}?state=${encodeURIComponent(
    callbackUrl
  )}`;
}

export async function signOut(options?: { redirectTo?: string }) {
  const callbackUrl = options?.redirectTo || '/';
  const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';

  // Redirect to signout endpoint
  window.location.href = `${baseUrl}/api/auth/signout?callbackUrl=${encodeURIComponent(
    callbackUrl
  )}`;
}
