'use client';

import React, { useState } from 'react';
import { JobApplication } from './JobModal';
import {
  SearchIcon,
  PencilSquareIcon,
  TrashIcon,
  ArrowTopRightOnSquareIcon,
  PlusCircleIcon,
  BriefcaseIcon,
} from './Icons';
import ConfirmModal from './ConfirmModal';
import SuccessDeleteModal from './SuccessDeleteModal';

interface JobTableProps {
  jobs: JobApplication[];
  onAddJob: () => void;
  onEditJob: (job: JobApplication) => void;
  onRefresh: () => void;
  onLoadSample?: () => void;
}

export default function JobTable({
  jobs,
  onAddJob,
  onEditJob,
  onRefresh,
  onLoadSample,
}: JobTableProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('Semua');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  // Multi-select state
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Confirm Modal state
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmConfig, setConfirmConfig] = useState<{
    title: string;
    message: string;
    targets: string[]; // job IDs to delete
  }>({
    title: '',
    message: '',
    targets: [],
  });
  const [isDeleting, setIsDeleting] = useState(false);

  // Success Checkmark Modal state
  const [successModalOpen, setSuccessModalOpen] = useState(false);
  const [successInfo, setSuccessInfo] = useState<{ message: string; subMessage: string }>({
    message: 'Data Berhasil Dihapus!',
    subMessage: 'Catatan lamaran telah dihapus dari database.',
  });

  // Status badges configuration
  const getStatusBadge = (status: string) => {
    const s = (status || '').toLowerCase().trim();
    if (s === 'terkirim' || s === 'applied') {
      return {
        bg: 'bg-sky-50 text-sky-700 border-sky-200/80',
        dot: 'bg-sky-500',
        label: 'Terkirim',
      };
    }
    if (s === 'interview' || s === 'wawancara') {
      return {
        bg: 'bg-amber-50 text-amber-700 border-amber-200/80',
        dot: 'bg-amber-500',
        label: 'Interview',
      };
    }
    if (s === 'lolos' || s === 'accepted' || s === 'offered') {
      return {
        bg: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
        dot: 'bg-emerald-500',
        label: 'Lolos',
      };
    }
    if (s === 'ditolak' || s === 'rejected') {
      return {
        bg: 'bg-rose-50 text-rose-700 border-rose-200/80',
        dot: 'bg-rose-500',
        label: 'Ditolak',
      };
    }
    return {
      bg: 'bg-slate-50 text-slate-700 border-slate-200',
      dot: 'bg-slate-400',
      label: status,
    };
  };

  // Format currency
  const formatSalary = (amount: number | null) => {
    if (!amount) return '-';
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  // Filtered jobs
  const filteredJobs = jobs.filter((job) => {
    const matchesSearch =
      job.company_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      job.position_title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (job.job_source && job.job_source.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesStatus =
      statusFilter === 'Semua' ||
      job.current_status.toLowerCase() === statusFilter.toLowerCase();

    return matchesSearch && matchesStatus;
  });

  // Select all toggle
  const allFilteredSelected =
    filteredJobs.length > 0 &&
    filteredJobs.every((job) => selectedIds.has(job.id));

  const handleToggleSelectAll = () => {
    if (allFilteredSelected) {
      // Unselect all currently filtered
      const next = new Set(selectedIds);
      filteredJobs.forEach((j) => next.delete(j.id));
      setSelectedIds(next);
    } else {
      // Select all currently filtered
      const next = new Set(selectedIds);
      filteredJobs.forEach((j) => next.add(j.id));
      setSelectedIds(next);
    }
  };

  const handleToggleSelectRow = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    setSelectedIds(next);
  };

  const handleClearSelection = () => {
    setSelectedIds(new Set());
  };

  // Quick Status change from dropdown
  const handleQuickStatusChange = async (jobId: string, newStatus: string) => {
    try {
      setUpdatingId(jobId);
      const res = await fetch(`/api/jobs/${jobId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ current_status: newStatus }),
      });
      if (res.ok) {
        onRefresh();
      }
    } catch (err) {
      console.error('Failed to update status', err);
    } finally {
      setUpdatingId(null);
    }
  };

  // Trigger Single Delete (Popup modal instead of alert/confirm)
  const promptDeleteSingle = (job: JobApplication) => {
    setConfirmConfig({
      title: 'Hapus Lamaran Pekerjaan?',
      message: `Apakah Anda yakin ingin menghapus catatan lamaran di ${job.company_name} (${job.position_title})? Tindakan ini tidak dapat dibatalkan.`,
      targets: [job.id],
    });
    setConfirmOpen(true);
  };

  // Trigger Bulk Delete (Popup modal instead of alert/confirm)
  const promptDeleteBulk = () => {
    const count = selectedIds.size;
    if (count === 0) return;

    setConfirmConfig({
      title: `Hapus ${count} Data Lamaran Terpilih?`,
      message: `Apakah Anda yakin ingin menghapus ${count} data lamaran yang dipilih secara bersamaan? Data yang dihapus tidak dapat dipulihkan.`,
      targets: Array.from(selectedIds),
    });
    setConfirmOpen(true);
  };

  // Execute Deletion
  const handleExecuteDelete = async () => {
    const { targets } = confirmConfig;
    if (targets.length === 0) return;

    try {
      setIsDeleting(true);

      let success = false;
      let count = targets.length;

      if (targets.length === 1) {
        // Single delete
        const res = await fetch(`/api/jobs/${targets[0]}`, { method: 'DELETE' });
        success = res.ok;
      } else {
        // Bulk delete
        const res = await fetch('/api/jobs', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ids: targets }),
        });
        const data = await res.json();
        if (res.ok) {
          success = true;
          count = data.deletedCount || targets.length;
        }
      }

      if (success) {
        setConfirmOpen(false);

        // Remove from selectedIds
        const next = new Set(selectedIds);
        targets.forEach((id) => next.delete(id));
        setSelectedIds(next);

        // Refresh table & pie chart in DB
        onRefresh();

        // Show animated checkmark modal!
        setSuccessInfo({
          message: `${count} Data Berhasil Dihapus!`,
          subMessage:
            count === 1
              ? 'Catatan lamaran pekerjaan telah berhasil dihapus dari database.'
              : `${count} catatan lamaran pekerjaan yang dipilih telah berhasil dihapus.`,
        });
        setSuccessModalOpen(true);
      }
    } catch (err) {
      console.error('Failed to execute delete', err);
    } finally {
      setIsDeleting(false);
    }
  };

  const filterTabs = ['Semua', 'Terkirim', 'Interview', 'Lolos', 'Ditolak'];

  return (
    <div className="space-y-5">
      {/* Search and Action Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 sm:p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
              <SearchIcon className="w-4 h-4" />
            </span>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Cari perusahaan, posisi, atau sumber..."
              className="w-full pl-10 pr-4 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 bg-slate-50/50"
            />
          </div>

          {/* Action Button: Input New Job */}
          <div className="flex items-center gap-2.5">
            {onLoadSample && jobs.length === 0 && (
              <button
                type="button"
                onClick={onLoadSample}
                className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
              >
                Muat Contoh Data
              </button>
            )}
            <button
              type="button"
              onClick={onAddJob}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98] rounded-xl shadow-md shadow-indigo-600/20 transition"
            >
              <PlusCircleIcon className="w-4 h-4" />
              <span>Input Lamaran Baru</span>
            </button>
          </div>
        </div>

        {/* Status Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 mt-4 pt-3 border-t border-slate-100">
          <span className="text-[11px] font-semibold text-slate-400 mr-2 uppercase tracking-wider">
            Filter Status:
          </span>
          {filterTabs.map((tab) => {
            const isActive = statusFilter === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`px-3 py-1 text-xs font-medium rounded-lg transition-all ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-slate-100/80 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tab}
              </button>
            );
          })}
          <span className="ml-auto text-xs text-slate-400">
            Menampilkan <strong>{filteredJobs.length}</strong> dari {jobs.length} data
          </span>
        </div>
      </div>

      {/* Floating / Sticky Bulk Action Bar When Items Are Selected */}
      {selectedIds.size > 0 && (
        <div className="bg-indigo-900 text-white rounded-2xl p-3.5 px-5 shadow-xl shadow-indigo-900/20 flex flex-wrap items-center justify-between gap-3 animate-fadeIn border border-indigo-800">
          <div className="flex items-center gap-3">
            <span className="flex items-center justify-center w-7 h-7 rounded-full bg-white text-indigo-950 font-bold text-xs">
              {selectedIds.size}
            </span>
            <span className="text-xs font-semibold tracking-wide">
              Data lamaran terpilih
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleClearSelection}
              className="px-3 py-1.5 text-xs font-medium text-indigo-200 hover:text-white hover:bg-indigo-800/60 rounded-xl transition"
            >
              Batal Pilih
            </button>
            <button
              type="button"
              onClick={promptDeleteBulk}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold rounded-xl bg-rose-600 hover:bg-rose-500 text-white shadow-md shadow-rose-600/30 transition active:scale-95"
            >
              <TrashIcon className="w-4 h-4" />
              <span>Hapus Terpilih ({selectedIds.size})</span>
            </button>
          </div>
        </div>
      )}

      {/* Main Table Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        {filteredJobs.length === 0 ? (
          <div className="py-16 text-center">
            <div className="w-16 h-16 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto mb-3">
              <BriefcaseIcon className="w-8 h-8" />
            </div>
            <h3 className="text-sm font-bold text-slate-800">
              Tidak Ada Data Lamaran Ditemukan
            </h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1 mb-4">
              {jobs.length === 0
                ? 'Belum ada data lamaran tersimpan. Silakan input lamaran baru untuk memulai pencatatan.'
                : 'Tidak ada lamaran yang cocok dengan kriteria pencarian atau filter status yang dipilih.'}
            </p>
            {jobs.length === 0 && (
              <button
                type="button"
                onClick={onAddJob}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow transition"
              >
                <PlusCircleIcon className="w-4 h-4" />
                <span>Input Lamaran Pertama</span>
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-100 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  {/* Select All Checkbox */}
                  <th className="py-3.5 px-4 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={allFilteredSelected}
                      onChange={handleToggleSelectAll}
                      className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 cursor-pointer"
                      title="Pilih Semua Data"
                    />
                  </th>
                  <th className="py-3.5 px-4">Perusahaan & Link</th>
                  <th className="py-3.5 px-4">Posisi & Tipe</th>
                  <th className="py-3.5 px-4">Sumber</th>
                  <th className="py-3.5 px-4">Tanggal Melamar</th>
                  <th className="py-3.5 px-4">Status & Ubah Cepat</th>
                  <th className="py-3.5 px-4">Ekspektasi Gaji</th>
                  <th className="py-3.5 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredJobs.map((job) => {
                  const badge = getStatusBadge(job.current_status);
                  const isUpdating = updatingId === job.id;
                  const isSelected = selectedIds.has(job.id);

                  return (
                    <tr
                      key={job.id}
                      className={`transition-colors group ${
                        isSelected
                          ? 'bg-indigo-50/50 hover:bg-indigo-50/80'
                          : 'hover:bg-slate-50/60'
                      }`}
                    >
                      {/* Row Checkbox */}
                      <td className="py-3.5 px-4 text-center">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleSelectRow(job.id)}
                          className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 cursor-pointer"
                        />
                      </td>

                      {/* Company & Link */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-lg bg-indigo-100/70 text-indigo-700 font-bold flex items-center justify-center text-xs shrink-0">
                            {job.company_name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                              <span>{job.company_name}</span>
                              {job.job_url && (
                                <a
                                  href={job.job_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-slate-400 hover:text-indigo-600 transition"
                                  title="Buka URL Lowongan"
                                >
                                  <ArrowTopRightOnSquareIcon className="w-3.5 h-3.5" />
                                </a>
                              )}
                              {job.cv_url && (
                                <a
                                  href={job.cv_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 transition"
                                  title="Buka CV"
                                >
                                  CV
                                </a>
                              )}
                            </div>
                            {job.notes && (
                              <p className="text-[11px] text-slate-400 truncate max-w-[200px]" title={job.notes}>
                                {job.notes}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Position & Types */}
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-slate-800">
                          {job.position_title}
                        </div>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-medium">
                            {job.employment_type || 'Full-time'}
                          </span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-medium">
                            {job.work_model || 'On-site'}
                          </span>
                        </div>
                      </td>

                      {/* Source */}
                      <td className="py-3.5 px-4">
                        <span className="inline-block px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 text-slate-700 border border-slate-200/50">
                          {job.job_source || 'Lainnya'}
                        </span>
                      </td>

                      {/* Applied Date */}
                      <td className="py-3.5 px-4 text-slate-600 font-mono text-[11px]">
                        {job.applied_date}
                      </td>

                      {/* Status + Quick Changer */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <select
                            disabled={isUpdating}
                            value={job.current_status}
                            onChange={(e) => handleQuickStatusChange(job.id, e.target.value)}
                            className={`px-2.5 py-1 rounded-lg text-xs font-semibold border focus:outline-none focus:ring-2 focus:ring-indigo-500/20 cursor-pointer transition ${badge.bg}`}
                          >
                            <option value="Terkirim">Terkirim</option>
                            <option value="Interview">Interview</option>
                            <option value="Lolos">Lolos</option>
                            <option value="Ditolak">Ditolak</option>
                          </select>
                          {isUpdating && (
                            <span className="w-3.5 h-3.5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                          )}
                        </div>
                      </td>

                      {/* Salary */}
                      <td className="py-3.5 px-4 font-medium text-slate-700">
                        {formatSalary(job.salary_expectation)}
                      </td>

                      {/* Action buttons */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onEditJob(job)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition"
                            title="Edit Detail"
                          >
                            <PencilSquareIcon className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => promptDeleteSingle(job)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                            title="Hapus Lamaran"
                          >
                            <TrashIcon className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Custom Confirmation Popup Modal */}
      <ConfirmModal
        isOpen={confirmOpen}
        title={confirmConfig.title}
        message={confirmConfig.message}
        loading={isDeleting}
        onConfirm={handleExecuteDelete}
        onCancel={() => setConfirmOpen(false)}
      />

      {/* Animated Checkmark Success Modal */}
      <SuccessDeleteModal
        isOpen={successModalOpen}
        message={successInfo.message}
        subMessage={successInfo.subMessage}
        onClose={() => setSuccessModalOpen(false)}
      />
    </div>
  );
}
