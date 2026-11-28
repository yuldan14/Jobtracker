import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import {
  getJobsForUser,
  createJobForUser,
  deleteMultipleJobsForUser,
  validateJobPayload,
} from '@/lib/repository';

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser(req);
    if (!user) {
      return NextResponse.json({ message: 'Unauthorized. Harap login terlebih dahulu.' }, { status: 401 });
    }

    const searchParams = req.nextUrl.searchParams;
    const statusFilter = searchParams.get('status') || '';
    const searchQuery = searchParams.get('search') || '';

    const { jobs, stats } = await getJobsForUser(user.id, statusFilter, searchQuery);

    return NextResponse.json({ jobs, stats });
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json({ message: 'Gagal mengambil data: ' + err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser(req);
    if (!user) {
      return NextResponse.json({ message: 'Unauthorized. Harap login terlebih dahulu.' }, { status: 401 });
    }

    const body = await req.json();
    const validationError = validateJobPayload(body, true);
    if (validationError) {
      return NextResponse.json({ message: validationError }, { status: 400 });
    }

    const {
      company,
      position_title,
      employment_type,
      work_model,
      job_source,
      job_url,
      cv_url,
      applied_date,
      current_status,
      salary_expectation,
      notes,
    } = body;

    const created = await createJobForUser(user.id, {
      company: {
        name: company.name.trim(),
        industry: company.industry,
        website_url: company.website_url,
        location: company.location,
      },
      position_title,
      employment_type,
      work_model,
      job_source,
      job_url,
      cv_url,
      applied_date,
      current_status,
      salary_expectation,
      notes,
    });

    return NextResponse.json({
      message: 'Data lamaran pekerjaan berhasil disimpan!',
      job: created,
    });
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json({ message: 'Gagal menyimpan data: ' + err.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const user = await getCurrentUser(req);
    if (!user) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { ids } = body;

    if (!Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json(
        { message: 'Daftar ID lamaran yang akan dihapus tidak valid.' },
        { status: 400 }
      );
    }

    const count = await deleteMultipleJobsForUser(user.id, ids);

    return NextResponse.json({
      message: `${count} data lamaran berhasil dihapus!`,
      deletedCount: count,
    });
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json(
      { message: 'Gagal menghapus data: ' + err.message },
      { status: 500 }
    );
  }
}
