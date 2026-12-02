import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { z } from 'zod';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

const REPORT_STATUSES = ['pending', 'reviewed', 'resolved', 'rejected'] as const;

const patchSchema = z.object({
  status: z.enum(REPORT_STATUSES),
  resolutionNote: z.string().trim().max(500).optional(),
});

async function requireAdmin() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return {
      error: NextResponse.json(
        { error: { message: 'Authentication required.' } },
        { status: 401 }
      ),
      session: null,
    };
  }
  if (session.user.role !== 'ADMIN') {
    return {
      error: NextResponse.json(
        { error: { message: 'Forbidden. Admin privileges required.' } },
        { status: 403 }
      ),
      session: null,
    };
  }
  return { error: null, session };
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
    const { error: authError, session } = await requireAdmin();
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

    const existing = await db.dataReport.findUnique({
      where: { id },
      select: { suggestedValue: true },
    });
    if (!existing) {
      return NextResponse.json(
        { error: { message: 'Report not found.' } },
        { status: 404 }
      );
    }

    const noteText = parsed.data.resolutionNote?.trim();
    const reviewer = session?.user?.email || session?.user?.name || 'admin';
    const stamp = new Date().toISOString();
    const auditEntry = noteText
      ? `\n\n[Moderation ${stamp} · ${reviewer} → ${parsed.data.status}]: ${noteText}`
      : `\n\n[Moderation ${stamp} · ${reviewer} → ${parsed.data.status}]`;
    const nextSuggestedValue =
      existing.suggestedValue.length + auditEntry.length <= 4000
        ? `${existing.suggestedValue}${auditEntry}`
        : `${existing.suggestedValue.slice(0, Math.max(0, 4000 - auditEntry.length))}${auditEntry}`;

    const updated = await db.dataReport.update({
      where: { id },
      data: {
        status: parsed.data.status,
        suggestedValue: nextSuggestedValue,
      },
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
    const { error: authError } = await requireAdmin();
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
