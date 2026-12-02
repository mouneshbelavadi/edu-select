import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import {
  getSavedComparisonsForUser,
  saveComparisonForUser,
  removeSavedComparisonForUser,
} from '@/lib/savedStore';
import { z } from 'zod';

export const dynamic = 'force-dynamic';

const saveComparisonSchema = z.object({
  name: z.string().min(1, 'Comparison name is required'),
  collegeIds: z.array(z.string()).min(2, 'At least 2 colleges required'),
});

const deleteComparisonSchema = z.object({
  id: z.string().min(1, 'Comparison ID is required'),
});

export async function GET() {
  try {
    const session = await getSession();
    if (!session?.user?.id) return NextResponse.json({ error: 'Sign in to access saved items.' }, { status: 401 });
    const userId = session.user.id;

    const comparisons = await getSavedComparisonsForUser(userId);
    return NextResponse.json({ data: comparisons });
  } catch (error) {
    console.error('Error fetching saved comparisons:', error);
    return NextResponse.json(
      { error: { message: 'Failed to fetch comparisons' } },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  if (process.env.NODE_ENV === 'production' && !process.env.DATABASE_URL) {
    return NextResponse.json({ error: 'Database not configured' }, { status: 503 });
  }

  try {
    const session = await getSession();
    if (!session?.user?.id) return NextResponse.json({ error: 'Sign in to access saved items.' }, { status: 401 });
    const userId = session.user.id;

    const body = await request.json();
    const validationResult = saveComparisonSchema.safeParse(body);
    if (!validationResult.success) {
      return NextResponse.json(
        { error: { message: 'Invalid data', details: validationResult.error.flatten().fieldErrors } },
        { status: 400 }
      );
    }

    const { name, collegeIds } = validationResult.data;
    const comparison = await saveComparisonForUser(userId, name, collegeIds);

    return NextResponse.json({ data: comparison }, { status: 201 });
  } catch (error: any) {
    if (error.message === 'Database not configured' || error.statusCode === 503) {
      return NextResponse.json({ error: 'Database not configured' }, { status: 503 });
    }
    console.error('Error saving comparison:', error);
    return NextResponse.json(
      { error: { message: 'Failed to save comparison' } },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  if (process.env.NODE_ENV === 'production' && !process.env.DATABASE_URL) {
    return NextResponse.json({ error: 'Database not configured' }, { status: 503 });
  }
  try {
    const session = await getSession();
    if (!session?.user?.id) return NextResponse.json({ error: 'Sign in to access saved items.' }, { status: 401 });
    const userId = session.user.id;

    const body = await request.json();
    const validationResult = deleteComparisonSchema.safeParse(body);
    if (!validationResult.success) {
      return NextResponse.json(
        { error: { message: 'Comparison ID required' } },
        { status: 400 }
      );
    }

    const { id } = validationResult.data;
    await removeSavedComparisonForUser(userId, id);

    return NextResponse.json({ message: 'Comparison deleted successfully' });
  } catch (error) {
    console.error('Error deleting comparison:', error);
    return NextResponse.json(
      { error: { message: 'Failed to delete comparison' } },
      { status: 500 }
    );
  }
}
