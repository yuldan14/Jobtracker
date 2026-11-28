import { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { hashPassword } from './auth';

const dbPath = path.resolve(
  process.env.DATABASE_PATH || path.join(process.cwd(), 'joblist_v2.db')
);

let _db: DatabaseSync | null = null;

export function getDb(): DatabaseSync {
  if (!_db) {
    try {
      fs.mkdirSync(path.dirname(dbPath), { recursive: true });
      const db = new DatabaseSync(dbPath);
      try {
        initSchema(db);
        _db = db;
      } catch (error) {
        db.close();
        throw error;
      }
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      throw new Error(`Tidak dapat membuka database SQLite di "${dbPath}": ${detail}`);
    }
  }
  return _db;
}

function initSchema(db: DatabaseSync) {
  db.exec(`
    PRAGMA foreign_keys = ON;

    -- 1. Tabel Users (Untuk Login & Register)
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
      updated_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );

    -- 2. Tabel Master Perusahaan (Terisolasi per user)
    CREATE TABLE IF NOT EXISTS companies (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      industry TEXT,
      website_url TEXT,
      location TEXT,
      created_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );

    -- 3. Tabel Utama Lamaran Pekerjaan (Terisolasi per user)
    CREATE TABLE IF NOT EXISTS job_applications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      company_id TEXT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
      position_title TEXT NOT NULL,
      employment_type TEXT,
      work_model TEXT,
      job_source TEXT,
      job_url TEXT,
      applied_date TEXT NOT NULL DEFAULT (date('now')),
      current_status TEXT NOT NULL DEFAULT 'Applied',
      salary_expectation NUMERIC(15, 2),
      notes TEXT,
      created_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
      updated_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );

    -- 4. Tabel Riwayat Status
    CREATE TABLE IF NOT EXISTS application_status_logs (
      id TEXT PRIMARY KEY,
      application_id TEXT NOT NULL REFERENCES job_applications(id) ON DELETE CASCADE,
      status TEXT NOT NULL,
      changed_at TEXT NOT NULL DEFAULT (date('now')),
      notes TEXT,
      created_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );

    CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
    CREATE INDEX IF NOT EXISTS idx_companies_user_id ON companies(user_id);
    CREATE INDEX IF NOT EXISTS idx_applications_user_id ON job_applications(user_id);
    CREATE INDEX IF NOT EXISTS idx_applications_applied_date ON job_applications(applied_date);
  `);

  const applicationColumns = db.prepare('PRAGMA table_info(job_applications)').all() as Array<{
    name: string;
  }>;
  if (!applicationColumns.some((column) => column.name === 'cv_url')) {
    db.exec('ALTER TABLE job_applications ADD COLUMN cv_url TEXT');
  }

  // Seed default demo user if users table is empty
  const userCount = db.prepare('SELECT count(*) as count FROM users').get() as { count: number };
  if (userCount.count === 0) {
    const demoUserId = '00000000-0000-4000-8000-000000000001';
    const demoHash = hashPassword('demo1234');

    db.prepare(`
      INSERT INTO users (id, email, password_hash)
      VALUES (?, ?, ?)
    `).run(demoUserId, 'demo@joblist.id', demoHash);

    // Companies for demo user
    const sampleCompanies = [
      { id: '00000000-0000-4000-8000-000000001001', name: 'PT Bank Central Asia Tbk', industry: 'Banking & Financial', website_url: 'https://bca.co.id', location: 'Jakarta Pusat' },
      { id: '00000000-0000-4000-8000-000000001002', name: 'GoTo Gojek Tokopedia', industry: 'Technology', website_url: 'https://gotocompany.com', location: 'Jakarta Selatan' },
      { id: '00000000-0000-4000-8000-000000001003', name: 'Shopee Indonesia', industry: 'E-Commerce', website_url: 'https://shopee.co.id', location: 'Jakarta Barat' },
      { id: '00000000-0000-4000-8000-000000001004', name: 'PT Telkom Indonesia', industry: 'Telecommunications', website_url: 'https://telkom.co.id', location: 'Bandung' },
      { id: '00000000-0000-4000-8000-000000001005', name: 'Traveloka', industry: 'Online Travel', website_url: 'https://traveloka.com', location: 'Tangerang' },
      { id: '00000000-0000-4000-8000-000000001006', name: 'Bukalapak', industry: 'E-Commerce', website_url: 'https://bukalapak.com', location: 'Jakarta Selatan' },
    ];

    const insertCompany = db.prepare(`
      INSERT INTO companies (id, user_id, name, industry, website_url, location)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    for (const c of sampleCompanies) {
      insertCompany.run(c.id, demoUserId, c.name, c.industry, c.website_url, c.location);
    }

    // Sample Applications for demo user
    const sampleJobs = [
      {
        id: '00000000-0000-4000-8000-000000002001',
        company_id: '00000000-0000-4000-8000-000000001001',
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
        id: '00000000-0000-4000-8000-000000002002',
        company_id: '00000000-0000-4000-8000-000000001002',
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
        id: '00000000-0000-4000-8000-000000002003',
        company_id: '00000000-0000-4000-8000-000000001003',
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
        id: '00000000-0000-4000-8000-000000002004',
        company_id: '00000000-0000-4000-8000-000000001004',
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
        id: '00000000-0000-4000-8000-000000002005',
        company_id: '00000000-0000-4000-8000-000000001005',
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
        id: '00000000-0000-4000-8000-000000002006',
        company_id: '00000000-0000-4000-8000-000000001006',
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

    const insertJob = db.prepare(`
      INSERT INTO job_applications (
        id, user_id, company_id, position_title, employment_type,
        work_model, job_source, job_url, applied_date, current_status,
        salary_expectation, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insertLog = db.prepare(`
      INSERT INTO application_status_logs (
        id, application_id, status, changed_at, notes
      ) VALUES (?, ?, ?, ?, ?)
    `);

    for (const j of sampleJobs) {
      insertJob.run(
        j.id,
        demoUserId,
        j.company_id,
        j.position_title,
        j.employment_type,
        j.work_model,
        j.job_source,
        j.job_url,
        j.applied_date,
        j.current_status,
        j.salary_expectation,
        j.notes
      );

      insertLog.run(
        crypto.randomUUID(),
        j.id,
        j.current_status,
        j.applied_date,
        'Initial status log'
      );
    }
  }
}
