import { notFound, redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { projects } from '@/lib/db';
import { eq, and } from 'drizzle-orm';
import { getDbFromContext } from '@/lib/db-utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface EditDrawingPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function EditDrawingPage({
  params,
}: EditDrawingPageProps) {
  const { id } = await params;
  const session = await auth();

  if (!session?.user?.id) {
    redirect('/auth/signin');
  }

  // Get the notebook
  const db = getDbFromContext();
  const [drawing] = await db
    .select()
    .from(projects)
    .where(
      and(
        eq(projects.id, id),
        eq(projects.userId, session.user.id),
        eq(projects.type, 'drawing')
      )
    );

  if (!drawing) {
    notFound();
  }

  async function updateDrawing(formData: FormData) {
    'use server';

    const name = formData.get('name') as string;
    const description = formData.get('description') as string;

    if (!name?.trim()) {
      return;
    }

    const db = getDbFromContext();
    await db
      .update(projects)
      .set({
        name: name.trim(),
        description: description?.trim() || null,
        updatedAt: new Date(),
      })
      .where(eq(projects.id, id));

    redirect(`/draw/${id}`);
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-foreground">Edit Notebook</h1>
        <p className="text-muted-foreground">
          Update the notebook name and description.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Notebook Details</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={updateDrawing} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="name">Notebook Name *</Label>
              <Input
                id="name"
                name="name"
                defaultValue={drawing.name}
                required
                className="w-full"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description (optional)</Label>
              <Textarea
                id="description"
                name="description"
                defaultValue={drawing.description || ''}
                placeholder="Describe your notebook..."
                rows={3}
                className="w-full"
              />
            </div>

            <div className="flex justify-end space-x-3">
              <Button variant="outline" asChild>
                <a href={`/draw/${id}`}>Cancel</a>
              </Button>
              <Button type="submit">Save Changes</Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
