import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import {
  updateJobForUser,
  deleteJobForUser,
  validateJobPayload,
} from '@/lib/repository';

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser(req);
    if (!user) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await context.params;
    const body = await req.json();
    const validationError = validateJobPayload(body);
    if (validationError) {
      return NextResponse.json({ message: validationError }, { status: 400 });
    }

    await updateJobForUser(user.id, id, body);

    return NextResponse.json({
      message: 'Status lamaran berhasil diperbarui!',
    });
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json({ message: 'Gagal memperbarui data: ' + err.message }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser(req);
    if (!user) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await context.params;
    const deleted = await deleteJobForUser(user.id, id);

    if (!deleted) {
      return NextResponse.json({ message: 'Data lamaran tidak ditemukan.' }, { status: 404 });
    }

    return NextResponse.json({ message: 'Data lamaran berhasil dihapus.' });
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json({ message: 'Gagal menghapus data: ' + err.message }, { status: 500 });
  }
}
