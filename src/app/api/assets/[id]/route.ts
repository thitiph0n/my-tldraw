import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { assets, projects } from '@/lib/db';
import { eq, and } from 'drizzle-orm';
import { getDbFromContext } from '@/lib/db-utils';
import { getCloudflareContext } from '@opennextjs/cloudflare';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const db = getDbFromContext();

    // Get asset and verify user has access
    const asset = await db
      .select({
        id: assets.id,
        url: assets.url,
        fileName: assets.fileName,
        fileType: assets.fileType,
        projectId: assets.projectId,
        userId: assets.userId,
      })
      .from(assets)
      .innerJoin(projects, eq(assets.projectId, projects.id))
      .where(
        and(
          eq(assets.id, id),
          eq(projects.userId, session.user.id) // Ensure user owns the project
        )
      )
      .limit(1);

    if (!asset.length) {
      return NextResponse.json({ error: 'Asset not found' }, { status: 404 });
    }

    const assetData = asset[0];

    // If it's a base64 data URL, return it directly
    if (assetData.url.startsWith('data:')) {
      const base64Data = assetData.url.split(',')[1];
      const buffer = Buffer.from(base64Data, 'base64');
      
      return new NextResponse(buffer, {
        headers: {
          'Content-Type': assetData.fileType,
          'Content-Length': buffer.length.toString(),
          'Cache-Control': 'private, max-age=3600', // Cache for 1 hour
        },
      });
    }

    // If it's an R2 asset, fetch from R2 and serve
    const { env } = getCloudflareContext();
    const r2Bucket = env?.ASSETS_BUCKET;

    if (r2Bucket) {
      // Extract object key from URL or reconstruct it
      const objectKey = `${assetData.projectId}/${assetData.id}.${assetData.fileName.split('.').pop()}`;
      
      try {
        const r2Object = await r2Bucket.get(objectKey);
        
        if (!r2Object) {
          return NextResponse.json({ error: 'Asset not found in storage' }, { status: 404 });
        }

        const arrayBuffer = await r2Object.arrayBuffer();
        
        return new NextResponse(arrayBuffer, {
          headers: {
            'Content-Type': assetData.fileType,
            'Content-Length': arrayBuffer.byteLength.toString(),
            'Cache-Control': 'private, max-age=3600', // Cache for 1 hour
          },
        });
      } catch (error) {
        console.error('Failed to fetch from R2:', error);
        return NextResponse.json({ error: 'Failed to retrieve asset' }, { status: 500 });
      }
    }

    return NextResponse.json({ error: 'Asset storage not available' }, { status: 500 });
  } catch (error) {
    console.error('Asset retrieval error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}