import { isSupabaseConfigured, getSupabaseAdmin } from './supabase';
import { getDb } from './db';
import crypto from 'node:crypto';

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  password_hash: string;
}

export interface CompanyRecord {
  id: string;
  user_id: string;
  name: string;
  industry?: string | null;
  website_url?: string | null;
  location?: string | null;
  created_at?: string;
}

export interface JobRecord {
  id: string;
  user_id: string;
  company_id: string;
  company_name: string;
  company_industry: string | null;
  company_website_url: string | null;
  company_location: string | null;
  position_title: string;
  employment_type: string;
  work_model: string;
  job_source: string;
  job_url: string;
  cv_url: string;
  applied_date: string;
  current_status: string;
  salary_expectation: number | null;
  notes: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface CompanyInput {
  name: string;
  industry?: string | null;
  website_url?: string | null;
  location?: string | null;
}

export interface JobInput {
  company: CompanyInput;
  position_title: string;
  employment_type?: string | null;
  work_model?: string | null;
  job_source?: string | null;
  job_url?: string | null;
  cv_url?: string | null;
  applied_date?: string;
  current_status?: string;
  salary_expectation?: number | null;
  notes?: string | null;
}

export type JobUpdateInput = Partial<
  Pick<
    JobRecord,
    | 'position_title'
    | 'employment_type'
    | 'work_model'
    | 'job_source'
    | 'job_url'
    | 'cv_url'
    | 'applied_date'
    | 'current_status'
    | 'salary_expectation'
    | 'notes'
  >
> & { company?: Partial<CompanyInput> };

export function validateJobPayload(
  payload: unknown,
  requireCompanyAndPosition = false
): string | null {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return 'Format data lamaran tidak valid.';
  }

  const body = payload as Record<string, unknown>;
  const company =
    body.company && typeof body.company === 'object' && !Array.isArray(body.company)
      ? (body.company as Record<string, unknown>)
      : null;

  if (
    body.company !== undefined &&
    (!company || typeof company.name !== 'string' || !company.name.trim())
  ) {
    return 'Nama perusahaan wajib diisi.';
  }

  if (
    requireCompanyAndPosition &&
    (typeof company?.name !== 'string' ||
      !company.name.trim() ||
      typeof body.position_title !== 'string' ||
      !body.position_title.trim())
  ) {
    return 'Nama perusahaan dan judul posisi wajib diisi.';
  }

  const textFields: Array<[unknown, number, string]> = [
    [company?.name, 150, 'Nama perusahaan'],
    [company?.industry, 100, 'Industri perusahaan'],
    [company?.location, 100, 'Lokasi perusahaan'],
    [body.position_title, 150, 'Judul posisi'],
    [body.employment_type, 50, 'Tipe pekerjaan'],
    [body.work_model, 50, 'Model kerja'],
    [body.job_source, 100, 'Sumber lowongan'],
    [body.current_status, 50, 'Status lamaran'],
  ];

  for (const [value, maxLength, label] of textFields) {
    if (
      value !== undefined &&
      value !== null &&
      (typeof value !== 'string' || value.length > maxLength)
    ) {
      return `${label} melebihi batas ${maxLength} karakter.`;
    }
  }

  for (const [value, label] of [
    [company?.website_url, 'Situs perusahaan'],
    [body.job_url, 'Tautan lowongan'],
    [body.cv_url, 'Tautan CV'],
  ] as Array<[unknown, string]>) {
    if (value !== undefined && value !== null && typeof value !== 'string') {
      return `${label} harus berupa teks.`;
    }
  }

  const salary = body.salary_expectation;
  if (
    salary !== undefined &&
    salary !== null &&
    (typeof salary !== 'number' ||
      !Number.isFinite(salary) ||
      salary < 0 ||
      salary > 9999999999999.99)
  ) {
    return 'Ekspektasi gaji harus berupa angka antara 0 dan 9999999999999.99.';
  }

  const appliedDate = body.applied_date;
  if (appliedDate !== undefined) {
    if (typeof appliedDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(appliedDate)) {
      return 'Tanggal melamar tidak valid.';
    }
    const parsedDate = new Date(`${appliedDate}T00:00:00.000Z`);
    if (
      Number.isNaN(parsedDate.getTime()) ||
      parsedDate.toISOString().slice(0, 10) !== appliedDate
    ) return 'Tanggal melamar tidak valid.';
  }

  return null;
}

export interface StatusLogRecord {
  id: string;
  application_id: string;
  status: string;
  changed_at: string;
  notes?: string | null;
  created_at?: string;
}

export interface StatsResult {
  total: number;
  terkirim: number;
  interview: number;
  lolos: number;
  ditolak: number;
  other: number;
  countsByStatus: Array<{ current_status: string; count: number }>;
}

export async function findUserByEmail(email: string): Promise<UserRecord | null> {
  const trimmed = email.trim().toLowerCase();

  // Try Supabase first if configured
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseAdmin();
    if (!supabase) {
      throw new Error('Supabase dikonfigurasi tetapi klien database tidak tersedia.');
    }

    const { data, error } = await supabase
      .from('users')
      .select('id, email, password_hash')
      .eq('email', trimmed)
      .maybeSingle();

    if (error) {
      console.error('Supabase findUser failed:', error);
      throw new Error(`Gagal memeriksa akun di Supabase: ${error.message}`);
    }

    if (!data) return null;

    return {
      id: String(data.id),
      name: trimmed.split('@')[0],
      email: data.email,
      password_hash: data.password_hash,
    };
  }

  // SQLite Default
  const db = getDb();
  interface DbUser {
    id: string;
    email: string;
    password_hash: string;
  }
  const row = db
    .prepare('SELECT id, email, password_hash FROM users WHERE email = ?')
    .get(trimmed) as DbUser | undefined;

  if (!row) return null;

  return {
    id: row.id,
    name: row.email.split('@')[0],
    email: row.email,
    password_hash: row.password_hash,
  };
}

export async function createUser(
  email: string,
  passwordHash: string
): Promise<UserRecord> {
  const trimmedEmail = email.trim().toLowerCase();
  const displayName = trimmedEmail.split('@')[0];
  const newUserId = crypto.randomUUID();

  // If Supabase is configured
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseAdmin();
    if (!supabase) {
      throw new Error('Supabase dikonfigurasi tetapi klien database tidak tersedia.');
    }

    const { error } = await supabase.from('users').insert({
      id: newUserId,
      email: trimmedEmail,
      password_hash: passwordHash,
    });

    if (error) {
      console.error('Supabase createUser failed:', error);
      throw new Error(`Gagal menyimpan akun ke Supabase: ${error.message}`);
    }

    return {
      id: newUserId,
      name: displayName,
      email: trimmedEmail,
      password_hash: passwordHash,
    };
  }

  // Fallback / SQLite
  const db = getDb();
  db.prepare(`
    INSERT INTO users (id, email, password_hash)
    VALUES (?, ?, ?)
  `).run(newUserId, trimmedEmail, passwordHash);

  return {
    id: newUserId,
    name: displayName,
    email: trimmedEmail,
    password_hash: passwordHash,
  };
}

export async function getJobsForUser(
  userId: string,
  statusFilter?: string,
  searchQuery?: string
): Promise<{ jobs: JobRecord[]; stats: StatsResult }> {
  // If Supabase is configured
  if (isSupabaseConfigured()) {
    try {
      const supabase = getSupabaseAdmin();
      if (supabase) {
        // EXACT SCHEMA: job_applications joined with companies table
        let query = supabase
          .from('job_applications')
          .select(`
            id,
            user_id,
            company_id,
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
            created_at,
            updated_at,
            companies (
              id,
              name,
              industry,
              website_url,
              location
            )
          `)
          .eq('user_id', userId)
          .order('applied_date', { ascending: false });

        if (statusFilter && statusFilter !== 'Semua') {
          query = query.eq('current_status', statusFilter);
        }

        const { data, error } = await query;

        if (!error && data) {
          interface SupabaseRow {
            id: string;
            user_id: string;
            company_id: string;
            position_title: string;
            employment_type: string;
            work_model: string;
            job_source: string;
            job_url: string;
            cv_url: string | null;
            applied_date: string;
            current_status: string;
            salary_expectation: number | null;
            notes: string | null;
            created_at: string;
            updated_at: string;
            companies: {
              id: string;
              name: string;
              industry: string | null;
              website_url: string | null;
              location: string | null;
            } | null;
          }

          let mappedJobs: JobRecord[] = (data as unknown as SupabaseRow[]).map((row) => ({
            id: String(row.id),
            user_id: String(row.user_id),
            company_id: String(row.company_id),
            company_name: row.companies?.name || 'Perusahaan',
            company_industry: row.companies?.industry ?? null,
            company_website_url: row.companies?.website_url ?? null,
            company_location: row.companies?.location ?? null,
            position_title: row.position_title,
            employment_type: row.employment_type || 'Full-time',
            work_model: row.work_model || 'On-site',
            job_source: row.job_source || 'Lainnya',
            job_url: row.job_url || '',
            cv_url: row.cv_url || '',
            applied_date: row.applied_date,
            current_status: row.current_status || 'Applied',
            salary_expectation:
              row.salary_expectation !== null ? Number(row.salary_expectation) : null,
            notes: row.notes || '',
            created_at: row.created_at,
            updated_at: row.updated_at,
          }));

          if (searchQuery) {
            const q = searchQuery.toLowerCase();
            mappedJobs = mappedJobs.filter(
              (j) =>
                j.company_name.toLowerCase().includes(q) ||
                j.position_title.toLowerCase().includes(q) ||
                j.job_source.toLowerCase().includes(q)
            );
          }

          const stats = calculateStats(mappedJobs);
          return { jobs: mappedJobs, stats };
        }
      }
    } catch (err) {
      console.warn('Supabase getJobs failed, fallback to local DB:', err);
    }
  }

  // SQLite: Join job_applications with companies table
  const db = getDb();
  let query = `
    SELECT 
      j.id,
      j.user_id,
      j.company_id,
      c.name AS company_name,
      c.industry AS company_industry,
      c.website_url AS company_website_url,
      c.location AS company_location,
      j.position_title,
      j.employment_type,
      j.work_model,
      j.job_source,
      j.job_url,
      j.cv_url,
      j.applied_date,
      j.current_status,
      j.salary_expectation,
      j.notes,
      j.created_at,
      j.updated_at
    FROM job_applications j
    JOIN companies c ON j.company_id = c.id
    WHERE j.user_id = ?
  `;
  const params: (string | number)[] = [userId];

  if (statusFilter && statusFilter !== 'Semua') {
    query += ' AND j.current_status = ?';
    params.push(statusFilter);
  }

  if (searchQuery) {
    query += ' AND (c.name LIKE ? OR j.position_title LIKE ? OR j.job_source LIKE ?)';
    params.push(`%${searchQuery}%`, `%${searchQuery}%`, `%${searchQuery}%`);
  }

  query += ' ORDER BY j.applied_date DESC, j.created_at DESC';

  const jobs = db.prepare(query).all(...params) as unknown as JobRecord[];

  const allStatuses = db
    .prepare('SELECT current_status FROM job_applications WHERE user_id = ?')
    .all(userId) as unknown as { current_status: string }[];

  const stats = calculateStats(allStatuses);

  return { jobs, stats };
}

export async function createJobForUser(
  userId: string,
  data: JobInput
): Promise<JobRecord> {
  const newJobId = crypto.randomUUID();
  const appliedDate = data.applied_date || new Date().toISOString().split('T')[0];
  const companyName = data.company.name.trim();
  const statusToSet = data.current_status || 'Applied';
  const companyDetails = {
    industry: data.company.industry?.trim() || null,
    website_url: data.company.website_url?.trim() || null,
    location: data.company.location?.trim() || null,
  };

  // 1. Supabase Mode
  if (isSupabaseConfigured()) {
    try {
      const supabase = getSupabaseAdmin();
      if (supabase) {
        // Step A: Find or create company
        let companyId: string | null = null;
        const { data: comp } = await supabase
          .from('companies')
          .select('id')
          .eq('user_id', userId)
          .eq('name', companyName)
          .maybeSingle();

        if (comp?.id) {
          companyId = comp.id;
          const companyUpdates = Object.fromEntries(
            Object.entries(companyDetails).filter(([, value]) => value !== null)
          );
          if (Object.keys(companyUpdates).length > 0) {
            const { error: companyUpdateError } = await supabase
              .from('companies')
              .update(companyUpdates)
              .eq('id', companyId)
              .eq('user_id', userId);
            if (companyUpdateError) throw companyUpdateError;
          }
        } else {
          const newCompId = crypto.randomUUID();
          const { data: createdComp, error: companyInsertError } = await supabase
            .from('companies')
            .insert({
              id: newCompId,
              user_id: userId,
              name: companyName,
              ...companyDetails,
            })
            .select('id')
            .single();
          if (companyInsertError) throw companyInsertError;
          companyId = createdComp?.id || newCompId;
        }

        // Step B: Insert into job_applications
        const { data: createdApp, error: appErr } = await supabase
          .from('job_applications')
          .insert({
            id: newJobId,
            user_id: userId,
            company_id: companyId,
            position_title: data.position_title || 'Software Developer',
            employment_type: data.employment_type || 'Full-time',
            work_model: data.work_model || 'On-site',
            job_source: data.job_source || 'LinkedIn',
            job_url: data.job_url || null,
            cv_url: data.cv_url || null,
            applied_date: appliedDate,
            current_status: statusToSet,
            salary_expectation: data.salary_expectation ?? null,
            notes: data.notes || null,
          })
          .select('*')
          .single();

        if (appErr) throw appErr;

        // Step C: Insert into application_status_logs
        const { error: logError } = await supabase.from('application_status_logs').insert({
          id: crypto.randomUUID(),
          application_id: newJobId,
          status: statusToSet,
          changed_at: appliedDate,
          notes: 'Status awal lamaran',
        });
        if (logError) throw logError;

        if (createdApp) {
          return {
            ...createdApp,
            company_name: companyName,
            company_industry: companyDetails.industry,
            company_website_url: companyDetails.website_url,
            company_location: companyDetails.location,
          };
        }
      }
    } catch (err) {
      console.error('Supabase createJob failed:', err);
      throw err;
    }
  }

  // 2. SQLite Mode
  const db = getDb();
  db.exec('BEGIN');
  let compId: string;
  try {
    interface CompanyRow {
      id: string;
    }
    const compRow = db
      .prepare('SELECT id FROM companies WHERE user_id = ? AND name = ?')
      .get(userId, companyName) as CompanyRow | undefined;

    if (compRow) {
      compId = compRow.id;
      db.prepare(`
        UPDATE companies
        SET industry = COALESCE(?, industry),
            website_url = COALESCE(?, website_url),
            location = COALESCE(?, location)
        WHERE id = ? AND user_id = ?
      `).run(
        companyDetails.industry,
        companyDetails.website_url,
        companyDetails.location,
        compId,
        userId
      );
    } else {
      compId = crypto.randomUUID();
      db.prepare(`
        INSERT INTO companies (id, user_id, name, industry, website_url, location)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(
        compId,
        userId,
        companyName,
        companyDetails.industry,
        companyDetails.website_url,
        companyDetails.location
      );
    }

    db.prepare(`
      INSERT INTO job_applications (
        id, user_id, company_id, position_title, employment_type,
        work_model, job_source, job_url, applied_date, current_status,
        salary_expectation, notes, cv_url
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      newJobId,
      userId,
      compId,
      data.position_title.trim(),
      data.employment_type || 'Full-time',
      data.work_model || 'On-site',
      data.job_source || 'LinkedIn',
      data.job_url || null,
      appliedDate,
      statusToSet,
      data.salary_expectation ?? null,
      data.notes || null,
      data.cv_url || null
    );

    db.prepare(`
      INSERT INTO application_status_logs (
        id, application_id, status, changed_at, notes
      ) VALUES (?, ?, ?, ?, ?)
    `).run(
      crypto.randomUUID(),
      newJobId,
      statusToSet,
      appliedDate,
      'Status awal lamaran'
    );
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }

  return {
    id: newJobId,
    user_id: userId,
    company_id: compId,
    company_name: companyName,
    company_industry: companyDetails.industry,
    company_website_url: companyDetails.website_url,
    company_location: companyDetails.location,
    position_title: data.position_title.trim(),
    employment_type: data.employment_type || 'Full-time',
    work_model: data.work_model || 'On-site',
    job_source: data.job_source || 'LinkedIn',
    job_url: data.job_url || '',
    cv_url: data.cv_url || '',
    applied_date: appliedDate,
    current_status: statusToSet,
    salary_expectation: data.salary_expectation ?? null,
    notes: data.notes || '',
  };
}

export async function updateJobForUser(
  userId: string,
  jobId: string,
  data: JobUpdateInput
): Promise<void> {
  const newStatus = data.current_status;

  // Supabase Mode
  if (isSupabaseConfigured()) {
    try {
      const supabase = getSupabaseAdmin();
      if (supabase) {
        const { data: currentJob, error: currentJobError } = await supabase
          .from('job_applications')
          .select('current_status')
          .eq('id', jobId)
          .eq('user_id', userId)
          .maybeSingle();
        if (currentJobError) throw currentJobError;
        if (!currentJob) return;

        const updatePayload: Record<string, unknown> = {
          updated_at: new Date().toISOString(),
        };

        if (data.company?.name) {
          const companyName = data.company.name.trim();
          const { data: comp } = await supabase
            .from('companies')
            .select('id')
            .eq('user_id', userId)
            .eq('name', companyName)
            .maybeSingle();

          let companyId: string;
          if (comp?.id) {
            companyId = comp.id;
            const companyDetails = Object.fromEntries(
              Object.entries({
                industry: data.company.industry?.trim() || null,
                website_url: data.company.website_url?.trim() || null,
                location: data.company.location?.trim() || null,
              }).filter(([, value]) => value !== null)
            );
            if (Object.keys(companyDetails).length > 0) {
              const { error } = await supabase
                .from('companies')
                .update(companyDetails)
                .eq('id', companyId)
                .eq('user_id', userId);
              if (error) throw error;
            }
          } else {
            companyId = crypto.randomUUID();
            const { error } = await supabase.from('companies').insert({
              id: companyId,
              user_id: userId,
              name: companyName,
              industry: data.company.industry?.trim() || null,
              website_url: data.company.website_url?.trim() || null,
              location: data.company.location?.trim() || null,
            });
            if (error) throw error;
          }
          updatePayload.company_id = companyId;
        }

        if (data.position_title !== undefined) updatePayload.position_title = data.position_title;
        if (data.employment_type !== undefined) updatePayload.employment_type = data.employment_type;
        if (data.work_model !== undefined) updatePayload.work_model = data.work_model;
        if (data.job_source !== undefined) updatePayload.job_source = data.job_source;
        if (data.job_url !== undefined) updatePayload.job_url = data.job_url;
        if (data.cv_url !== undefined) updatePayload.cv_url = data.cv_url;
        if (data.applied_date !== undefined) updatePayload.applied_date = data.applied_date;
        if (data.current_status !== undefined) updatePayload.current_status = data.current_status;
        if (data.salary_expectation !== undefined) updatePayload.salary_expectation = data.salary_expectation;
        if (data.notes !== undefined) updatePayload.notes = data.notes;

        const { error: updateError } = await supabase
          .from('job_applications')
          .update(updatePayload)
          .eq('id', jobId)
          .eq('user_id', userId);
        if (updateError) throw updateError;

        if (newStatus && newStatus !== currentJob.current_status) {
          const { error: logError } = await supabase.from('application_status_logs').insert({
            id: crypto.randomUUID(),
            application_id: jobId,
            status: newStatus,
            changed_at: new Date().toISOString().split('T')[0],
            notes: data.notes || null,
          });
          if (logError) throw logError;
        }

        return;
      }
    } catch (err) {
      console.error('Supabase updateJob failed:', err);
      throw err;
    }
  }

  // SQLite Mode
  const db = getDb();
  interface CurrentJobRow {
    current_status: string;
  }
  const currentJob = db
    .prepare('SELECT current_status FROM job_applications WHERE id = ? AND user_id = ?')
    .get(jobId, userId) as CurrentJobRow | undefined;
  if (!currentJob) return;

  db.exec('BEGIN');
  try {
    const updates: Array<[string, unknown]> = [];
    if (data.company?.name) {
      const companyName = data.company.name.trim();
      interface CompanyRow {
        id: string;
      }
      const existingCompany = db
        .prepare('SELECT id FROM companies WHERE user_id = ? AND name = ?')
        .get(userId, companyName) as CompanyRow | undefined;

      let companyId: string;
      if (existingCompany) {
        companyId = existingCompany.id;
        db.prepare(`
          UPDATE companies
          SET industry = COALESCE(?, industry),
              website_url = COALESCE(?, website_url),
              location = COALESCE(?, location)
          WHERE id = ? AND user_id = ?
        `).run(
          data.company.industry?.trim() || null,
          data.company.website_url?.trim() || null,
          data.company.location?.trim() || null,
          companyId,
          userId
        );
      } else {
        companyId = crypto.randomUUID();
        db.prepare(`
          INSERT INTO companies (id, user_id, name, industry, website_url, location)
          VALUES (?, ?, ?, ?, ?, ?)
        `).run(
          companyId,
          userId,
          companyName,
          data.company.industry?.trim() || null,
          data.company.website_url?.trim() || null,
          data.company.location?.trim() || null
        );
      }
      updates.push(['company_id', companyId]);
    }

    const fields: Array<[keyof JobUpdateInput, string]> = [
      ['position_title', 'position_title'],
      ['employment_type', 'employment_type'],
      ['work_model', 'work_model'],
      ['job_source', 'job_source'],
      ['job_url', 'job_url'],
      ['cv_url', 'cv_url'],
      ['applied_date', 'applied_date'],
      ['current_status', 'current_status'],
      ['salary_expectation', 'salary_expectation'],
      ['notes', 'notes'],
    ];
    for (const [field, column] of fields) {
      if (data[field] !== undefined) updates.push([column, data[field]]);
    }

    if (updates.length > 0) {
      const setClause = updates.map(([column]) => `${column} = ?`).join(', ');
      db.prepare(`
        UPDATE job_applications
        SET ${setClause}, updated_at = datetime('now')
        WHERE id = ? AND user_id = ?
      `).run(...updates.map(([, value]) => value), jobId, userId);
    }

    if (newStatus && newStatus !== currentJob.current_status) {
      db.prepare(`
        INSERT INTO application_status_logs (id, application_id, status, changed_at, notes)
        VALUES (?, ?, ?, ?, ?)
      `).run(
        crypto.randomUUID(),
        jobId,
        newStatus,
        new Date().toISOString().split('T')[0],
        data.notes || null
      );
    }
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

export async function deleteJobForUser(userId: string, jobId: string): Promise<boolean> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = getSupabaseAdmin();
      if (supabase) {
        const { error } = await supabase
          .from('job_applications')
          .delete()
          .eq('id', jobId)
          .eq('user_id', userId);

        if (!error) return true;
      }
    } catch (err) {
      console.warn('Supabase deleteJob failed, fallback to local DB:', err);
    }
  }

  const db = getDb();
  const res = db
    .prepare('DELETE FROM job_applications WHERE id = ? AND user_id = ?')
    .run(jobId, userId);

  return res.changes > 0;
}

export async function deleteMultipleJobsForUser(userId: string, jobIds: string[]): Promise<number> {
  if (!jobIds || jobIds.length === 0) return 0;

  if (isSupabaseConfigured()) {
    try {
      const supabase = getSupabaseAdmin();
      if (supabase) {
        const { error, count } = await supabase
          .from('job_applications')
          .delete({ count: 'exact' })
          .eq('user_id', userId)
          .in('id', jobIds);

        if (!error) return count ?? jobIds.length;
      }
    } catch (err) {
      console.warn('Supabase deleteMultipleJobs failed, fallback to local DB:', err);
    }
  }

  const db = getDb();
  const placeholders = jobIds.map(() => '?').join(',');
  const res = db
    .prepare(`DELETE FROM job_applications WHERE user_id = ? AND id IN (${placeholders})`)
    .run(userId, ...jobIds);

  return res.changes;
}

function calculateStats(items: Array<{ current_status: string }>): StatsResult {
  let terkirim = 0;
  let interview = 0;
  let lolos = 0;
  let ditolak = 0;
  let other = 0;
  const statusMap: Record<string, number> = {};

  for (const item of items) {
    const s = (item.current_status || '').trim();
    statusMap[s] = (statusMap[s] || 0) + 1;

    const lower = s.toLowerCase();
    if (lower === 'terkirim' || lower === 'applied') {
      terkirim++;
    } else if (lower === 'interview' || lower === 'wawancara') {
      interview++;
    } else if (lower === 'lolos' || lower === 'accepted' || lower === 'offered') {
      lolos++;
    } else if (lower === 'ditolak' || lower === 'rejected') {
      ditolak++;
    } else {
      other++;
    }
  }

  const countsByStatus = Object.entries(statusMap).map(([status, count]) => ({
    current_status: status,
    count,
  }));

  return {
    total: items.length,
    terkirim,
    interview,
    lolos,
    ditolak,
    other,
    countsByStatus,
  };
}
