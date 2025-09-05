import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { assets } from '@/lib/db';
import { generateKebabId } from '@/lib/id';
import { getDbFromContext } from '@/lib/db-utils';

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

    // For now, we'll convert to base64 and store inline
    // In production, you'd upload to Cloudflare R2
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const base64 = `data:${file.type};base64,${buffer.toString('base64')}`;

    // Save asset record
    const assetId = generateKebabId();
    const db = getDbFromContext();
    await db.insert(assets).values({
      id: assetId,
      projectId,
      userId: session.user.id,
      fileName: file.name,
      fileType: file.type,
      fileSize: file.size,
      url: base64, // In production, this would be the R2 URL
    });

    return NextResponse.json({
      id: assetId,
      src: base64,
      name: file.name,
      type: file.type,
      size: file.size,
    });
  } catch (error) {
    console.error('Upload asset error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
