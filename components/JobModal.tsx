'use client';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';

export interface JobApplication {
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
  created_at: string;
  updated_at: string;
}

interface JobModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved: () => void;
  editingJob?: JobApplication | null;
}

export default function JobModal({ isOpen, onClose, onSaved, editingJob }: JobModalProps) {
  const [companyName, setCompanyName] = useState('');
  const [companyIndustry, setCompanyIndustry] = useState('');
  const [companyWebsiteUrl, setCompanyWebsiteUrl] = useState('');
  const [companyLocation, setCompanyLocation] = useState('');
  const [positionTitle, setPositionTitle] = useState('');
  const [employmentType, setEmploymentType] = useState('Full-time');
  const [workModel, setWorkModel] = useState('On-site');
  const [jobSource, setJobSource] = useState('LinkedIn');
  const [customJobSource, setCustomJobSource] = useState('');
  const [jobUrl, setJobUrl] = useState('');
  const [cvUrl, setCvUrl] = useState('');
  const [appliedDate, setAppliedDate] = useState('');
  const [currentStatus, setCurrentStatus] = useState('Terkirim');
  const [salaryExpectation, setSalaryExpectation] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (editingJob) {
      setCompanyName(editingJob.company_name);
      setCompanyIndustry(editingJob.company_industry || '');
      setCompanyWebsiteUrl(editingJob.company_website_url || '');
      setCompanyLocation(editingJob.company_location || '');
      setPositionTitle(editingJob.position_title);
      setEmploymentType(editingJob.employment_type || 'Full-time');
      setWorkModel(editingJob.work_model || 'On-site');
      const standardSources = ['LinkedIn', 'Glints', 'JobStreet', 'Website Resmi', 'Teman/Referral'];
      setJobSource(
        standardSources.includes(editingJob.job_source) ? editingJob.job_source : 'Lainnya'
      );
      setCustomJobSource(
        standardSources.includes(editingJob.job_source) ? '' : editingJob.job_source || ''
      );
      setJobUrl(editingJob.job_url || '');
      setCvUrl(editingJob.cv_url || '');
      setAppliedDate(editingJob.applied_date || new Date().toISOString().split('T')[0]);
      setCurrentStatus(editingJob.current_status || 'Terkirim');
      setSalaryExpectation(
        editingJob.salary_expectation !== null ? String(editingJob.salary_expectation) : ''
      );
      setNotes(editingJob.notes || '');
    } else {
      setCompanyName('');
      setCompanyIndustry('');
      setCompanyWebsiteUrl('');
      setCompanyLocation('');
      setPositionTitle('');
      setEmploymentType('Full-time');
      setWorkModel('On-site');
      setJobSource('LinkedIn');
      setCustomJobSource('');
      setJobUrl('');
      setCvUrl('');
      setAppliedDate(new Date().toISOString().split('T')[0]);
      setCurrentStatus('Terkirim');
      setSalaryExpectation('');
      setNotes('');
    }
    setError(null);
  }, [editingJob, isOpen]);

  if (!isOpen || !mounted) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (jobSource === 'Lainnya' && !customJobSource.trim()) {
      setError('Sumber lowongan wajib diisi.');
      return;
    }
    setLoading(true);

    const payload = {
      company: {
        name: companyName,
        industry: companyIndustry,
        website_url: companyWebsiteUrl,
        location: companyLocation,
      },
      position_title: positionTitle,
      employment_type: employmentType,
      work_model: workModel,
      job_source: jobSource === 'Lainnya' ? customJobSource.trim() : jobSource,
      job_url: jobUrl,
      cv_url: cvUrl,
      applied_date: appliedDate,
      current_status: currentStatus,
      salary_expectation: salaryExpectation ? Number(salaryExpectation) : null,
      notes,
    };

    try {
      const url = editingJob ? `/api/jobs/${editingJob.id}` : '/api/jobs';
      const method = editingJob ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Gagal menyimpan lamaran');
      }

      onSaved();
      onClose();
    } catch (err: unknown) {
      const e = err as Error;
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[9999] w-screen h-screen min-h-screen flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md animate-fadeIn">
      {/* Click outside to cancel */}
      <div
        className="absolute inset-0 cursor-pointer"
        onClick={!loading ? onClose : undefined}
      />
      <div className="relative z-10 bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh] animate-fadeIn">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              {editingJob ? 'Edit Lamaran Pekerjaan' : 'Tambah Lamaran Baru'}
            </h3>
            <p className="text-xs text-slate-500">
              {editingJob ? 'Perbarui status atau detail lamaran' : 'Masukkan informasi lamaran yang Anda kirimkan'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 flex items-center justify-center text-lg transition"
          >
            &times;
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSubmit} className="overflow-y-auto px-6 py-5 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nama Perusahaan <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                maxLength={150}
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Contoh: PT Bank Mandiri"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Posisi / Jabatan <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                maxLength={150}
                value={positionTitle}
                onChange={(e) => setPositionTitle(e.target.value)}
                placeholder="Contoh: Frontend Developer"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Industri
              </label>
              <input
                type="text"
                maxLength={100}
                value={companyIndustry}
                onChange={(e) => setCompanyIndustry(e.target.value)}
                placeholder="Contoh: Teknologi"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Situs Perusahaan
              </label>
              <input
                type="url"
                value={companyWebsiteUrl}
                onChange={(e) => setCompanyWebsiteUrl(e.target.value)}
                placeholder="https://..."
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Lokasi
              </label>
              <input
                type="text"
                maxLength={100}
                value={companyLocation}
                onChange={(e) => setCompanyLocation(e.target.value)}
                placeholder="Contoh: Jakarta"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Status Lamaran
              </label>
              <select
                value={currentStatus}
                onChange={(e) => setCurrentStatus(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 bg-white"
              >
                <option value="Terkirim">Terkirim (Applied)</option>
                <option value="Interview">Interview (Wawancara)</option>
                <option value="Lolos">Lolos (Accepted / Offered)</option>
                <option value="Ditolak">Ditolak (Rejected)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tanggal Melamar
              </label>
              <input
                type="date"
                required
                value={appliedDate}
                onChange={(e) => setAppliedDate(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 bg-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tipe Pekerjaan
              </label>
              <select
                value={employmentType}
                onChange={(e) => setEmploymentType(e.target.value)}
                className="w-full px-2.5 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 bg-white"
              >
                <option value="Full-time">Full-time</option>
                <option value="Contract">Contract</option>
                <option value="Internship">Internship</option>
                <option value="Freelance">Freelance</option>
                <option value="Part-time">Part-time</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Model Kerja
              </label>
              <select
                value={workModel}
                onChange={(e) => setWorkModel(e.target.value)}
                className="w-full px-2.5 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 bg-white"
              >
                <option value="On-site">On-site</option>
                <option value="Hybrid">Hybrid</option>
                <option value="Remote">Remote</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Sumber Info
              </label>
              <select
                value={jobSource}
                onChange={(e) => setJobSource(e.target.value)}
                required
                className="w-full px-2.5 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 bg-white"
              >
                <option value="LinkedIn">LinkedIn</option>
                <option value="Glints">Glints</option>
                <option value="JobStreet">JobStreet</option>
                <option value="Website Resmi">Website Resmi</option>
                <option value="Teman/Referral">Teman / Referral</option>
                <option value="Lainnya">Lainnya</option>
              </select>
            </div>
          </div>

          {jobSource === 'Lainnya' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Sumber Lowongan Lainnya <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                maxLength={100}
                value={customJobSource}
                onChange={(e) => setCustomJobSource(e.target.value)}
                placeholder="Ketik sumber lowongan"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
              />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Ekspektasi Gaji (Rp / Bulan)
              </label>
              <input
                type="number"
                min="0"
                max="9999999999999.99"
                step="0.01"
                value={salaryExpectation}
                onChange={(e) => setSalaryExpectation(e.target.value)}
                placeholder="Contoh: 15000000"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tautan / URL Lowongan
              </label>
              <input
                type="url"
                value={jobUrl}
                onChange={(e) => setJobUrl(e.target.value)}
                placeholder="https://..."
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tautan CV
              </label>
              <input
                type="url"
                value={cvUrl}
                onChange={(e) => setCvUrl(e.target.value)}
                placeholder="https://..."
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Catatan / Info Tambahan
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Jadwal interview, kontak HR, atau catatan penting lainnya..."
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 resize-none"
            />
          </div>

          {/* Modal Footer */}
          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-xl transition"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-md shadow-indigo-600/20 transition disabled:opacity-50"
            >
              {loading ? 'Menyimpan...' : editingJob ? 'Simpan Perubahan' : 'Tambahkan Lamaran'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
