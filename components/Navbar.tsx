'use client';

import React from 'react';
import { BriefcaseIcon, LogoutIcon } from './Icons';

interface NavbarProps {
  userName: string;
  userEmail: string;
  onLogout: () => void;
  isSupabase?: boolean;
}

export default function Navbar({ userName, userEmail, onLogout, isSupabase }: NavbarProps) {
  return (
    <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Logo Brand */}
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-600/20">
            <BriefcaseIcon className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xl font-extrabold tracking-tight text-slate-900">
                Job<span className="text-indigo-600">tracker</span>
              </span>
            </div>
          </div>
        </div>

        {/* User Info & Logout */}
        <div className="flex items-center gap-3 sm:gap-4">
          <div className="flex items-center gap-2.5 text-right">
            <div className="hidden sm:block">
              <div className="text-xs font-bold text-slate-800 leading-tight">
                {userName}
              </div>
              <div className="text-[11px] text-slate-400 font-medium truncate max-w-[150px]">
                {userEmail}
              </div>
            </div>
            <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 text-white font-bold flex items-center justify-center text-xs shadow-sm ring-2 ring-indigo-100">
              {userName ? userName.charAt(0).toUpperCase() : 'U'}
            </div>
          </div>

          <div className="h-6 w-px bg-slate-200" />

          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100/80 rounded-xl transition"
            title="Keluar dari akun"
          >
            <LogoutIcon className="w-4 h-4" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </div>
    </header>
  );
}
