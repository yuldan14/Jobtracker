'use client';

import React from 'react';
import { ChartPieIcon, TableCellsIcon, PlusCircleIcon } from './Icons';

export type ActiveTab = 'dashboard' | 'table';

interface BottomNavProps {
  activeTab: ActiveTab;
  onChangeTab: (tab: ActiveTab) => void;
  onQuickAdd: () => void;
  totalJobs: number;
}

export default function BottomNav({
  activeTab,
  onChangeTab,
  onQuickAdd,
  totalJobs,
}: BottomNavProps) {
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-lg shadow-slate-900/5">
      <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between sm:justify-around">
        {/* Tab 1: Dashboard (Default with Pie Chart) */}
        <button
          type="button"
          onClick={() => onChangeTab('dashboard')}
          className={`relative flex flex-col items-center justify-center flex-1 py-1 px-3 rounded-xl transition-all duration-200 ${
            activeTab === 'dashboard'
              ? 'text-indigo-600 font-bold scale-[1.03]'
              : 'text-slate-400 hover:text-slate-700 font-medium'
          }`}
        >
          <div className="relative">
            <ChartPieIcon className="w-5 h-5" />
            {activeTab === 'dashboard' && (
              <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-indigo-600 ring-2 ring-white" />
            )}
          </div>
          <span className="text-[11px] mt-1 tracking-tight">Dashboard</span>
          {activeTab === 'dashboard' && (
            <span className="absolute bottom-0 w-8 h-0.5 bg-indigo-600 rounded-full" />
          )}
        </button>

        {/* Floating Quick Action Button in the middle */}
        <button
          type="button"
          onClick={onQuickAdd}
          className="relative -top-4 flex items-center justify-center w-12 h-12 rounded-full bg-gradient-to-tr from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-600/35 hover:scale-105 active:scale-95 transition-all mx-2"
          title="Input Lamaran Baru"
        >
          <PlusCircleIcon className="w-6 h-6" />
        </button>

        {/* Tab 2: Data Tabel & Input */}
        <button
          type="button"
          onClick={() => onChangeTab('table')}
          className={`relative flex flex-col items-center justify-center flex-1 py-1 px-3 rounded-xl transition-all duration-200 ${
            activeTab === 'table'
              ? 'text-indigo-600 font-bold scale-[1.03]'
              : 'text-slate-400 hover:text-slate-700 font-medium'
          }`}
        >
          <div className="relative">
            <TableCellsIcon className="w-5 h-5" />
            {totalJobs > 0 && (
              <span className="absolute -top-1.5 -right-3 px-1.5 py-0.2 rounded-full bg-indigo-100 text-indigo-700 text-[10px] font-bold">
                {totalJobs}
              </span>
            )}
          </div>
          <span className="text-[11px] mt-1 tracking-tight">Data Tabel & Input</span>
          {activeTab === 'table' && (
            <span className="absolute bottom-0 w-8 h-0.5 bg-indigo-600 rounded-full" />
          )}
        </button>
      </div>
    </nav>
  );
}
