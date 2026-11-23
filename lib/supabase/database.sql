-- 1. Tabel Users (Untuk Login & Register)
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL, -- Wajib simpan hasil hash (bcrypt/argon2), JANGAN plain text
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Tabel Master Perusahaan (Terisolasi per user)
CREATE TABLE companies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(150) NOT NULL,
    industry VARCHAR(100),
    website_url TEXT,
    location VARCHAR(100),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Tabel Utama Lamaran Pekerjaan (Terisolasi per user)
CREATE TABLE job_applications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    position_title VARCHAR(150) NOT NULL,
    employment_type VARCHAR(50), -- Contoh: Full-time, Internship, Contract
    work_model VARCHAR(50),      -- Contoh: On-site, Hybrid, Remote
    job_source VARCHAR(100),     -- Contoh: LinkedIn, Glints, JobStreet, Website Resmi
    job_url TEXT,
    applied_date DATE NOT NULL DEFAULT CURRENT_DATE,
    current_status VARCHAR(50) NOT NULL DEFAULT 'Applied',
    salary_expectation NUMERIC(15, 2),
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Tabel Riwayat Status
CREATE TABLE application_status_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    application_id UUID NOT NULL REFERENCES job_applications(id) ON DELETE CASCADE,
    status VARCHAR(50) NOT NULL,
    changed_at DATE NOT NULL DEFAULT CURRENT_DATE,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index untuk mempercepat proses login (pencarian email) & filter data per user
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_companies_user_id ON companies(user_id);
CREATE INDEX idx_applications_user_id ON job_applications(user_id);
CREATE INDEX idx_applications_applied_date ON job_applications(applied_date);