# Google OAuth Setup for Cloudflare Workers

## Steps to complete the authentication setup

### 1. Google Cloud Console Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable the **Google+ API** (or **Google People API**)
4. Go to **Credentials** → **Create Credentials** → **OAuth 2.0 Client IDs**
5. Set the application type to **Web application**
6. Add authorized redirect URIs:
   - `https://draw.thitiphon.me/api/auth/callback/google`
   - `http://localhost:3000/api/auth/callback/google` (for development)

### 2. Environment Variables Setup

You need to set these secrets in Cloudflare:

```bash
# Set Google OAuth credentials as Cloudflare secrets
wrangler secret put GOOGLE_CLIENT_ID
wrangler secret put GOOGLE_CLIENT_SECRET
wrangler secret put NEXTAUTH_SECRET

# For production environment
wrangler secret put GOOGLE_CLIENT_ID --env production
wrangler secret put GOOGLE_CLIENT_SECRET --env production  
wrangler secret put NEXTAUTH_SECRET --env production
```

### 3. Generate NEXTAUTH_SECRET

Generate a random secret for JWT signing:

```bash
openssl rand -base64 32
```

### 4. Local Development

For local development, create a `.env.local` file:

```bash
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
NEXTAUTH_SECRET=your-generated-secret
NEXTAUTH_URL=http://localhost:3000
```

## Changes Made

✅ **Fixed Cloudflare Compatibility**: Replaced NextAuth.js v4 with a custom auth implementation that works with Cloudflare Workers
✅ **Created Custom OAuth Flow**: Implemented Google OAuth without `https.request` dependency
✅ **Added Proper Session Management**: Cookie-based sessions that work in edge runtime
✅ **Updated Auth Routes**: Created compatible API routes for signin/signout/callback

## What the New Auth System Does

1. **Sign In Flow**: `/api/auth/signin/google` → Google OAuth → `/api/auth/callback/google` → Sets session cookie → Redirects to app
2. **Session Management**: Uses secure HTTP-only cookies for session storage
3. **Sign Out**: Clears session cookie and redirects
4. **Database Integration**: Automatically creates/updates user records in your D1 database

The authentication should now work properly with your Cloudflare Workers deployment!
