import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { assets } from '@/lib/db';
import { generateKebabId } from '@/lib/id';
import { getDbFromContext } from '@/lib/db-utils';
import { getCloudflareContext } from '@opennextjs/cloudflare';

export async function POST(request: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('file') as File;
    const projectId = formData.get('projectId') as string;

    if (!file || !projectId) {
      return NextResponse.json(
        { error: 'Missing file or projectId' },
        { status: 400 }
      );
    }

    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json(
        { error: 'File size exceeds 10MB limit' },
        { status: 400 }
      );
    }

    // Validate file type
    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/gif',
      'image/svg+xml',
    ];
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { error: 'Unsupported file type' },
        { status: 400 }
      );
    }

    // Upload to Cloudflare R2
    const assetId = generateKebabId();
    const fileExtension = file.name.split('.').pop() || '';
    const objectKey = `${projectId}/${assetId}.${fileExtension}`;
    
    // Get R2 bucket from Cloudflare context
    const { env } = getCloudflareContext();
    const r2Bucket = env?.ASSETS_BUCKET;
    
    if (!r2Bucket || process.env.NODE_ENV === 'development') {
      // Use base64 in development or if R2 not available
      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);
      const base64 = `data:${file.type};base64,${buffer.toString('base64')}`;
      
      const db = getDbFromContext();
      await db.insert(assets).values({
        id: assetId,
        projectId,
        userId: session.user.id,
        fileName: file.name,
        fileType: file.type,
        fileSize: file.size,
        url: base64,
      });

      return NextResponse.json({
        id: assetId,
        url: base64,
        name: file.name,
        type: file.type,
        size: file.size,
      });
    }

    try {
      // Upload to R2
      const bytes = await file.arrayBuffer();
      await r2Bucket.put(objectKey, bytes, {
        httpMetadata: {
          contentType: file.type,
          cacheControl: 'public, max-age=31536000', // Cache for 1 year
        },
        customMetadata: {
          projectId,
          userId: session.user.id,
          originalName: file.name,
        }
      });

      // Generate private access URL through our API (no custom domain needed)
      const privateUrl = `/api/assets/${assetId}`;
      console.log('Generated private asset URL:', privateUrl);

      // Save asset record
      const db = getDbFromContext();
      await db.insert(assets).values({
        id: assetId,
        projectId,
        userId: session.user.id,
        fileName: file.name,
        fileType: file.type,
        fileSize: file.size,
        url: privateUrl,
      });

      return NextResponse.json({
        id: assetId,
        url: privateUrl,
        name: file.name,
        type: file.type,
        size: file.size,
      });
    } catch (error) {
      console.error('R2 upload failed:', error);
      
      // Fallback to base64 if R2 upload fails
      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);
      const base64 = `data:${file.type};base64,${buffer.toString('base64')}`;
      
      const db = getDbFromContext();
      await db.insert(assets).values({
        id: assetId,
        projectId,
        userId: session.user.id,
        fileName: file.name,
        fileType: file.type,
        fileSize: file.size,
        url: base64,
      });

      return NextResponse.json({
        id: assetId,
        url: base64,
        name: file.name,
        type: file.type,
        size: file.size,
      });
    }
  } catch (error) {
    console.error('Upload asset error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
