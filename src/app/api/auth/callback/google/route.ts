import { NextRequest } from 'next/server';
import { handleGoogleAuth } from '@/lib/auth-cloudflare';

export async function GET(request: NextRequest) {
  return handleGoogleAuth(request);
}
