'use client';

import { useMemo, useState } from 'react';
import { JobApplication } from './JobModal';

type TrendPeriod = 'day' | 'month' | 'year';

interface ApplicationTrendChartProps {
  jobs: JobApplication[];
}

interface TrendPoint {
  key: string;
  label: string;
  count: number;
}

const chartWidth = 720;
const chartHeight = 260;
const chartPadding = { top: 20, right: 20, bottom: 42, left: 42 };

function formatMonth(date: Date, options?: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat('id-ID', options || { month: 'short' }).format(date);
}

export default function ApplicationTrendChart({ jobs }: ApplicationTrendChartProps) {
  const [period, setPeriod] = useState<TrendPeriod>('day');

  const points = useMemo<TrendPoint[]>(() => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const dateCounts = new Map<string, number>();

    for (const job of jobs) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(job.applied_date)) continue;
      dateCounts.set(job.applied_date, (dateCounts.get(job.applied_date) || 0) + 1);
    }

    if (period === 'day') {
      return Array.from({ length: 30 }, (_, index) => {
        const date = new Date(today);
        date.setDate(today.getDate() - (29 - index));
        const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
        return { key, label: `${date.getDate()} ${formatMonth(date)}`, count: dateCounts.get(key) || 0 };
      });
    }

    if (period === 'month') {
      return Array.from({ length: 12 }, (_, index) => {
        const date = new Date(now.getFullYear(), now.getMonth() - (11 - index), 1);
        const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        const count = [...dateCounts].reduce(
          (total, [appliedDate, value]) => total + (appliedDate.startsWith(key) ? value : 0),
          0
        );
        return { key, label: formatMonth(date), count };
      });
    }

    const currentYear = now.getFullYear();
    const firstYearWithJobs = jobs.reduce((earliest, job) => {
      const year = Number(job.applied_date.slice(0, 4));
      return /^\d{4}-\d{2}-\d{2}$/.test(job.applied_date) && year < earliest ? year : earliest;
    }, currentYear);
    const startYear = Math.max(firstYearWithJobs, currentYear - 9);

    return Array.from({ length: currentYear - startYear + 1 }, (_, index) => {
      const year = startYear + index;
      const count = [...dateCounts].reduce(
        (total, [appliedDate, value]) => total + (appliedDate.startsWith(`${year}-`) ? value : 0),
        0
      );
      return { key: String(year), label: String(year), count };
    });
  }, [jobs, period]);

  const maxCount = Math.max(1, ...points.map((point) => point.count));
  const yAxisMax = Math.ceil(maxCount / 4) * 4 || 4;
  const plotWidth = chartWidth - chartPadding.left - chartPadding.right;
  const plotHeight = chartHeight - chartPadding.top - chartPadding.bottom;
  const coordinates = points.map((point, index) => ({
    ...point,
    x: chartPadding.left + (points.length <= 1 ? plotWidth / 2 : (index / (points.length - 1)) * plotWidth),
    y: chartPadding.top + plotHeight - (point.count / yAxisMax) * plotHeight,
  }));
  const linePath = coordinates.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`).join(' ');
  const totalInRange = points.reduce((total, point) => total + point.count, 0);
  const labelStep = Math.max(1, Math.ceil(points.length / 6));

  const periodLabel = period === 'day' ? 'Harian' : period === 'month' ? 'Bulanan' : 'Tahunan';

  return (
    <section className="mt-6 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-7">
      <div className="flex flex-col gap-3 border-b border-slate-100 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Perkembangan Lamaran Terkirim</h2>
          <p className="mt-1 text-xs text-slate-500">
            {period === 'day' ? 'Jumlah lamaran per hari dalam 30 hari terakhir' : period === 'month' ? 'Jumlah lamaran per bulan dalam 12 bulan terakhir' : 'Jumlah lamaran per tahun (maksimal 10 tahun)'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-500">Total: <strong className="text-slate-800">{totalInRange}</strong></span>
          <label className="sr-only" htmlFor="trend-period">Periode grafik</label>
          <select
            id="trend-period"
            value={period}
            onChange={(event) => setPeriod(event.target.value as TrendPeriod)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          >
            <option value="day">Harian</option>
            <option value="month">Bulanan</option>
            <option value="year">Tahunan</option>
          </select>
        </div>
      </div>

      <div className="pt-5">
        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${chartWidth} ${chartHeight}`}
            className="h-[260px] min-w-[560px] w-full"
            role="img"
            aria-label={`Grafik ${periodLabel.toLowerCase()} jumlah lamaran terkirim`}
          >
            {[0, 1, 2, 3, 4].map((step) => {
              const y = chartPadding.top + (plotHeight / 4) * step;
              const value = Math.round(yAxisMax * (1 - step / 4));
              return (
                <g key={step}>
                  <line x1={chartPadding.left} y1={y} x2={chartWidth - chartPadding.right} y2={y} stroke="#e2e8f0" strokeDasharray="4 5" />
                  <text x={chartPadding.left - 10} y={y + 4} textAnchor="end" className="fill-slate-400" fontSize="11">{value}</text>
                </g>
              );
            })}
            <path d={linePath} fill="none" stroke="#4f46e5" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            {coordinates.map((point, index) => (
              <g key={point.key}>
                <circle cx={point.x} cy={point.y} r="4" fill="white" stroke="#4f46e5" strokeWidth="2">
                  <title>{`${point.label}: ${point.count} lamaran`}</title>
                </circle>
                {(index % labelStep === 0 || index === coordinates.length - 1) && (
                  <text x={point.x} y={chartHeight - 14} textAnchor="middle" className="fill-slate-500" fontSize="11">{point.label}</text>
                )}
              </g>
            ))}
          </svg>
        </div>
        <p className="mt-2 text-center text-[11px] text-slate-400">Lamaran dihitung berdasarkan tanggal melamar</p>
      </div>
    </section>
  );
}
