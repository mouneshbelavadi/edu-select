import { NextRequest, NextResponse } from 'next/server';
import { getCollegeByIdOrSlug, updateCollege, type CollegeDetail } from '@/lib/collegeRepository';
import { getSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

async function requireAdmin() {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json(
      { error: { message: 'Authentication required.' } },
      { status: 401 }
    );
  }
  if (session.user.role !== 'ADMIN') {
    return NextResponse.json(
      { error: { message: 'Unauthorized. Admin role required.' } },
      { status: 403 }
    );
  }
  return null;
}

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const authError = await requireAdmin();
    if (authError) return authError;

    const college = await getCollegeByIdOrSlug(params.id);
    if (!college) {
      return NextResponse.json(
        { error: { message: 'College not found' } },
        { status: 404 }
      );
    }
    return NextResponse.json({ data: college });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to fetch college';
    return NextResponse.json(
      { error: { message } },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const authError = await requireAdmin();
    if (authError) return authError;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: { message: 'Invalid JSON payload' } },
        { status: 400 }
      );
    }

    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return NextResponse.json(
        { error: { message: 'Request body must be a JSON object' } },
        { status: 400 }
      );
    }

    const updated = await updateCollege(params.id, body as Partial<CollegeDetail>);

    return NextResponse.json({
      data: updated,
      message: 'College information updated successfully and reflected live!',
    });
  } catch (error: unknown) {
    if (error instanceof Error && error.message === 'College not found') {
      return NextResponse.json(
        { error: { message: 'College not found' } },
        { status: 404 }
      );
    }
    console.error('Error updating college:', error);
    const message = error instanceof Error ? error.message : 'Failed to update college';
    return NextResponse.json(
      { error: { message } },
      { status: 500 }
    );
  }
}
