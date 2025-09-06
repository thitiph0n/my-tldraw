# draw.thitiphon.me

A web-based drawing application built with Next.js, tldraw, and Cloudflare, enabling users to create, organize, and collaborate on digital drawings with seamless cloud synchronization.

## Features

- **🎨 Powerful Drawing Engine**: Built on tldraw with full-featured canvas (pen, shapes, text, etc.)
- **🔐 Google OAuth Authentication**: Secure sign-in with Google accounts
- **📁 Project Organization**: Create folders and organize drawings with nested structures  
- **☁️ Cloud Synchronization**: Automatic save every 30 seconds with cloud backup
- **📱 Responsive Design**: Works on desktop and mobile devices
- **⚡ Fast Performance**: Built with Next.js 15 and deployed on Cloudflare

## Tech Stack

- **Frontend**: Next.js 15, React 19, TypeScript, Tailwind CSS, shadcn/ui
- **Drawing**: tldraw v3 with cloud sync capabilities
- **Authentication**: NextAuth.js with Google OAuth
- **Database**: Cloudflare D1 (SQLite) with Drizzle ORM
- **Deployment**: Cloudflare Pages with OpenNext.js
- **Storage**: Cloudflare R2 for assets (future feature)

## Setup Instructions

### 1. Environment Variables

Copy `.env.local` and fill in your credentials:

```bash
# Development Environment
NODE_ENV=development

# Google OAuth (for production auth)
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret

# Cloudflare D1 Database (production)
DATABASE_URL=your-d1-database-url
DATABASE_AUTH_TOKEN=your-d1-auth-token

# Cloudflare R2 (for asset storage - optional for MVP)
CLOUDFLARE_ACCOUNT_ID=your-cloudflare-account-id
CLOUDFLARE_ACCESS_KEY_ID=your-r2-access-key-id
CLOUDFLARE_SECRET_ACCESS_KEY=your-r2-secret-access-key
CLOUDFLARE_BUCKET_NAME=your-r2-bucket-name
```

### 2. Database Setup (Cloudflare D1)

1. Create a D1 database:

```bash
# Create production database
wrangler d1 create my-tldraw-prod

# Create development database  
wrangler d1 create my-tldraw-dev
```

2. Update `wrangler.toml` with your database IDs
3. Run migrations:

```bash
# Generate migrations
pnpm drizzle-kit generate

# Apply to local development database
wrangler d1 migrations apply my-tldraw-dev --local

# Apply to production database
wrangler d1 migrations apply my-tldraw-prod
```

### 3. Google OAuth Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing
3. Enable Google+ API
4. Create OAuth 2.0 credentials
5. Add authorized redirect URIs:
   - `http://localhost:3000/api/auth/callback/google` (development)
   - `https://yourdomain.com/api/auth/callback/google` (production)

### 4. Development

```bash
# Install dependencies
pnpm install

# Run development server
pnpm dev

# Build for production
pnpm build

# Deploy to Cloudflare
pnpm deploy
```

### 5. Deployment

The app is configured for Cloudflare Pages deployment:

1. Connect your GitHub repo to Cloudflare Pages
2. Set environment variables in Cloudflare dashboard
3. Deploy using the configured build command

## Project Structure

```
src/
├── app/                    # Next.js App Router
│   ├── auth/              # Authentication pages
│   ├── dashboard/         # User dashboard
│   ├── draw/              # Drawing interface
│   └── api/               # API routes
├── components/            # React components
│   ├── ui/                # shadcn/ui components
│   ├── dashboard/         # Dashboard components
│   └── drawing/           # Drawing components
└── lib/                   # Utilities
    ├── auth.ts            # NextAuth configuration
    ├── db.ts              # Database schema & connection
    └── utils.ts           # General utilities
```

## Usage

1. **Sign In**: Visit the app and sign in with your Google account
2. **Dashboard**: View and manage your projects and recent drawings
3. **Create Drawing**: Click "New Drawing" to start creating
4. **Organization**: Use folders to organize your work
5. **Auto-Save**: Your work is automatically saved every 30 seconds

## API Routes

- `POST /api/auth/[...nextauth]` - NextAuth.js authentication
- `POST /api/drawings/save` - Save drawing data
- `POST /api/assets/upload` - Upload assets (future)

## Development Notes

- The app uses tldraw's persistence system with cloud sync
- All drawing data is stored as JSON in PostgreSQL
- Authentication is handled by NextAuth.js with Drizzle adapter
- Assets will be stored in Cloudflare R2 (future enhancement)

## Roadmap

- [x] Basic drawing functionality
- [x] User authentication
- [x] Project organization
- [x] Auto-save functionality
- [ ] Asset management and uploads
- [ ] Real-time collaboration
- [ ] Export functionality
- [ ] Mobile optimizations

## Contributing

This is a personal project, but feel free to fork and adapt for your own use!

## License

MIT License - see LICENSE file for details.
