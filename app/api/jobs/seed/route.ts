import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { createJobForUser } from '@/lib/repository';

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser(req);
    if (!user) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const sampleJobs = [
      {
        company: {
          name: 'PT Bank Central Asia Tbk',
          industry: 'Banking & Financial',
          website_url: 'https://bca.co.id',
          location: 'Jakarta Pusat',
        },
        position_title: 'Fullstack Developer',
        employment_type: 'Full-time',
        work_model: 'Hybrid',
        job_source: 'LinkedIn',
        job_url: 'https://linkedin.com/jobs/view/1001',
        applied_date: '2026-11-01',
        current_status: 'Lolos',
        salary_expectation: 18000000,
        notes: 'Offering letter diterima! Mulai probation bulan depan.',
      },
      {
        company: {
          name: 'GoTo Gojek Tokopedia',
          industry: 'Technology',
          website_url: 'https://gotocompany.com',
          location: 'Jakarta Selatan',
        },
        position_title: 'Frontend Engineer',
        employment_type: 'Full-time',
        work_model: 'Remote',
        job_source: 'Glints',
        job_url: 'https://glints.com/id/jobs/2002',
        applied_date: '2026-11-08',
        current_status: 'Interview',
        salary_expectation: 22000000,
        notes: 'Interview User kedua dengan Engineering Lead dijadwalkan Jumat.',
      },
      {
        company: {
          name: 'Shopee Indonesia',
          industry: 'E-Commerce',
          website_url: 'https://shopee.co.id',
          location: 'Jakarta Barat',
        },
        position_title: 'Software Development Engineer',
        employment_type: 'Full-time',
        work_model: 'On-site',
        job_source: 'JobStreet',
        job_url: 'https://jobstreet.co.id/jobs/3003',
        applied_date: '2026-11-12',
        current_status: 'Interview',
        salary_expectation: 19000000,
        notes: 'Lolos coding challenge, lanjut sesi System Design.',
      },
      {
        company: {
          name: 'PT Telkom Indonesia',
          industry: 'Telecommunications',
          website_url: 'https://telkom.co.id',
          location: 'Bandung',
        },
        position_title: 'Backend Engineer',
        employment_type: 'Contract',
        work_model: 'Hybrid',
        job_source: 'Website Resmi',
        job_url: 'https://careers.telkom.co.id',
        applied_date: '2026-11-15',
        current_status: 'Terkirim',
        salary_expectation: 15000000,
        notes: 'Berkas CV dan Portofolio berhasil disubmit via portal karir.',
      },
      {
        company: {
          name: 'Traveloka',
          industry: 'Online Travel',
          website_url: 'https://traveloka.com',
          location: 'Tangerang',
        },
        position_title: 'React Native Developer',
        employment_type: 'Full-time',
        work_model: 'Remote',
        job_source: 'LinkedIn',
        job_url: 'https://linkedin.com/jobs/view/5005',
        applied_date: '2026-11-18',
        current_status: 'Terkirim',
        salary_expectation: 20000000,
        notes: 'Lamaran terkirim melalui LinkedIn Easy Apply.',
      },
      {
        company: {
          name: 'Bukalapak',
          industry: 'E-Commerce',
          website_url: 'https://bukalapak.com',
          location: 'Jakarta Selatan',
        },
        position_title: 'Web Platform Specialist',
        employment_type: 'Full-time',
        work_model: 'Hybrid',
        job_source: 'Teman/Referral',
        job_url: '',
        applied_date: '2026-10-25',
        current_status: 'Ditolak',
        salary_expectation: 17000000,
        notes: 'Posisi dibatalkan karena restrukturisasi tim internal.',
      },
    ];

    for (const j of sampleJobs) {
      await createJobForUser(user.id, j);
    }

    return NextResponse.json({ message: 'Sample data berhasil ditambahkan!' });
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json({ message: 'Gagal menambahkan sample data: ' + err.message }, { status: 500 });
  }
}
