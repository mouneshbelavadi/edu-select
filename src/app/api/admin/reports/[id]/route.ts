import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { z } from 'zod';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

const REPORT_STATUSES = ['pending', 'reviewed', 'resolved', 'rejected'] as const;

const patchSchema = z.object({
  status: z.enum(REPORT_STATUSES),
});

async function requireAdmin() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json(
      { error: { message: 'Authentication required.' } },
      { status: 401 }
    );
  }
  if (session.user.role !== 'ADMIN') {
    return NextResponse.json(
      { error: { message: 'Forbidden. Admin privileges required.' } },
      { status: 403 }
    );
  }
  return null;
}

function isNotFoundError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: string }).code === 'P2025'
  );
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const authError = await requireAdmin();
    if (authError) return authError;

    const id = params?.id?.trim();
    if (!id) {
      return NextResponse.json(
        { error: { message: 'Report ID is required.' } },
        { status: 400 }
      );
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: { message: 'Invalid JSON body.' } },
        { status: 400 }
      );
    }

    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: {
            message: 'Invalid status. Expected one of: pending, reviewed, resolved, rejected.',
          },
        },
        { status: 400 }
      );
    }

    const updated = await db.dataReport.update({
      where: { id },
      data: { status: parsed.data.status },
    });

    return NextResponse.json({ data: updated });
  } catch (error: unknown) {
    if (isNotFoundError(error)) {
      return NextResponse.json(
        { error: { message: 'Report not found.' } },
        { status: 404 }
      );
    }
    console.error('Error updating data report:', error);
    return NextResponse.json(
      { error: { message: 'Failed to update report.' } },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const authError = await requireAdmin();
    if (authError) return authError;

    const id = params?.id?.trim();
    if (!id) {
      return NextResponse.json(
        { error: { message: 'Report ID is required.' } },
        { status: 400 }
      );
    }

    await db.dataReport.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    if (isNotFoundError(error)) {
      return NextResponse.json(
        { error: { message: 'Report not found.' } },
        { status: 404 }
      );
    }
    console.error('Error deleting data report:', error);
    return NextResponse.json(
      { error: { message: 'Failed to delete report.' } },
      { status: 500 }
    );
  }
}
