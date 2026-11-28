'use client';

import React, { useEffect, useState, useCallback } from 'react';
import AuthForm from '@/components/AuthForm';
import Navbar from '@/components/Navbar';
import BottomNav, { ActiveTab } from '@/components/BottomNav';
import PieChart, { JobStats } from '@/components/PieChart';
import JobTable from '@/components/JobTable';
import JobModal, { JobApplication } from '@/components/JobModal';
import ApplicationTrendChart from '@/components/ApplicationTrendChart';

interface User {
  id: string;
  email: string;
  name: string;
}

export default function Home() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [isSupabase, setIsSupabase] = useState(false);

  const [jobs, setJobs] = useState<JobApplication[]>([]);
  const [stats, setStats] = useState<JobStats>({
    total: 0,
    terkirim: 0,
    interview: 0,
    lolos: 0,
    ditolak: 0,
    other: 0,
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<JobApplication | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  };

  // Check existing session & DB status
  const checkAuth = useCallback(async () => {
    try {
      setAuthChecking(true);
      fetch('/api/status')
        .then((r) => r.json())
        .then((s) => {
          if (s && s.isSupabaseConfigured) setIsSupabase(true);
        })
        .catch(() => {});

      const res = await fetch('/api/auth/me');
      if (res.ok) {
        const data = await res.json();
        if (data.authenticated && data.user) {
          setCurrentUser(data.user);
        } else {
          setCurrentUser(null);
        }
      } else {
        setCurrentUser(null);
      }
    } catch {
      setCurrentUser(null);
    } finally {
      setAuthChecking(false);
    }
  }, []);

  // Fetch jobs & stats from database
  const fetchJobs = useCallback(async () => {
    try {
      const res = await fetch('/api/jobs');
      if (res.ok) {
        const data = await res.json();
        setJobs(data.jobs || []);
        if (data.stats) {
          setStats(data.stats);
        }
      }
    } catch (err) {
      console.error('Failed to load jobs', err);
    }
  }, []);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  useEffect(() => {
    if (currentUser) {
      fetchJobs();
    }
  }, [currentUser, fetchJobs]);

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      setCurrentUser(null);
      setJobs([]);
      setStats({
        total: 0,
        terkirim: 0,
        interview: 0,
        lolos: 0,
        ditolak: 0,
        other: 0,
      });
      showToast('Anda telah berhasil keluar (Logout).');
    } catch (err) {
      console.error('Failed to logout', err);
    }
  };

  const handleLoadSample = async () => {
    try {
      const res = await fetch('/api/jobs/seed', { method: 'POST' });
      if (res.ok) {
        await fetchJobs();
        showToast('Data contoh berhasil dimuat ke database!');
      }
    } catch (err) {
      console.error('Failed to load sample data', err);
    }
  };

  const openAddModal = () => {
    setEditingJob(null);
    setModalOpen(true);
  };

  const openEditModal = (job: JobApplication) => {
    setEditingJob(job);
    setModalOpen(true);
  };

  const handleJobSaved = () => {
    fetchJobs();
    showToast(editingJob ? 'Perubahan lamaran berhasil disimpan!' : 'Lamaran baru berhasil ditambahkan!');
  };

  // Loading Splash Screen
  if (authChecking) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50">
        <div className="w-10 h-10 border-3 border-indigo-600/30 border-t-indigo-600 rounded-full animate-spin mb-3" />
        <p className="text-xs font-semibold text-slate-500">Memuat Joblist...</p>
      </div>
    );
  }

  // If not logged in, render Login / Register screen
  if (!currentUser) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-indigo-50/20 to-slate-100 p-4">
        {toastMessage && (
          <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-medium shadow-lg animate-fadeIn">
            {toastMessage}
          </div>
        )}
        <AuthForm
          onSuccess={(user) => {
            setCurrentUser(user);
            showToast(`Selamat datang, ${user.name}!`);
          }}
        />
      </main>
    );
  }

  // Logged-in Dashboard
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 pb-28">
      {/* Top Navbar */}
      <Navbar
        userName={currentUser.name}
        userEmail={currentUser.email}
        onLogout={handleLogout}
        isSupabase={isSupabase}
      />

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-20 right-5 z-50 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-xl shadow-slate-900/20 flex items-center gap-2 animate-fadeIn">
          <span className="w-2 h-2 rounded-full bg-emerald-400" />
          {toastMessage}
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8">
        {/* Page Banner / Title */}
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
              {activeTab === 'dashboard' ? 'Ringkasan & Analisis Lamaran' : 'Manajemen Data Lamaran'}
            </h1>
          </div>

          
        </div>

        {/* Tab 1 (Default): Dashboard with Pie Chart */}
        {activeTab === 'dashboard' && (
          <div className="animate-fadeIn">
            <PieChart
              stats={stats}
              onAddJob={openAddModal}
              onLoadSample={jobs.length === 0 ? handleLoadSample : undefined}
            />
            <ApplicationTrendChart jobs={jobs} />
          </div>
        )}

        {/* Tab 2: Table View & Input */}
        {activeTab === 'table' && (
          <div className="animate-fadeIn">
            <JobTable
              jobs={jobs}
              onAddJob={openAddModal}
              onEditJob={openEditModal}
              onRefresh={fetchJobs}
              onLoadSample={jobs.length === 0 ? handleLoadSample : undefined}
            />
          </div>
        )}
      </main>

      {/* Add / Edit Job Modal */}
      <JobModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={handleJobSaved}
        editingJob={editingJob}
      />

      {/* Bottom Navigation Bar */}
      <BottomNav
        activeTab={activeTab}
        onChangeTab={(tab) => setActiveTab(tab)}
        onQuickAdd={openAddModal}
        totalJobs={jobs.length}
      />
    </div>
  );
}
