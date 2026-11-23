'use client';

import React, { useState } from 'react';

export interface JobStats {
  total: number;
  terkirim: number;
  interview: number;
  lolos: number;
  ditolak: number;
  other: number;
  countsByStatus?: Array<{ current_status: string; count: number }>;
}

interface PieChartProps {
  stats: JobStats;
  onAddJob?: () => void;
  onLoadSample?: () => void;
}

interface SliceData {
  label: string;
  count: number;
  percentage: number;
  color: string;
  badgeBg: string;
  badgeText: string;
  startAngle: number;
  endAngle: number;
}

export default function PieChart({ stats, onAddJob, onLoadSample }: PieChartProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const rawSlices = [
    {
      label: 'Terkirim',
      count: stats.terkirim,
      color: '#0284c7', // Sky 600
      badgeBg: 'bg-sky-50 text-sky-700 border-sky-200',
      badgeText: 'text-sky-600',
    },
    {
      label: 'Interview',
      count: stats.interview,
      color: '#f59e0b', // Amber 500
      badgeBg: 'bg-amber-50 text-amber-700 border-amber-200',
      badgeText: 'text-amber-600',
    },
    {
      label: 'Lolos',
      count: stats.lolos,
      color: '#10b981', // Emerald 500
      badgeBg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      badgeText: 'text-emerald-600',
    },
    {
      label: 'Ditolak',
      count: stats.ditolak,
      color: '#f43f5e', // Rose 500
      badgeBg: 'bg-rose-50 text-rose-700 border-rose-200',
      badgeText: 'text-rose-600',
    },
  ];

  if (stats.other > 0) {
    rawSlices.push({
      label: 'Lainnya',
      count: stats.other,
      color: '#8b5cf6', // Violet 500
      badgeBg: 'bg-violet-50 text-violet-700 border-violet-200',
      badgeText: 'text-violet-600',
    });
  }

  const activeSlices = rawSlices.filter((s) => s.count > 0);
  const totalCount = stats.total;

  // Calculate slice angles for SVG donut
  let cumulativeAngle = 0;
  const slicesWithAngles: SliceData[] = activeSlices.map((slice) => {
    const fraction = totalCount > 0 ? slice.count / totalCount : 0;
    const sweep = fraction * 360;
    const startAngle = cumulativeAngle;
    const endAngle = cumulativeAngle + sweep;
    cumulativeAngle += sweep;
    return {
      ...slice,
      percentage: Math.round(fraction * 100),
      startAngle,
      endAngle,
    };
  });

  // SVG helper to calculate coordinates
  const getCoordinatesForAngle = (angleInDegrees: number, radius: number, center: number) => {
    const angleInRadians = ((angleInDegrees - 90) * Math.PI) / 180.0;
    return {
      x: center + radius * Math.cos(angleInRadians),
      y: center + radius * Math.sin(angleInRadians),
    };
  };

  const createDonutPath = (
    startAngle: number,
    endAngle: number,
    outerR: number,
    innerR: number,
    center: number
  ) => {
    // If it's a full 360 degrees circle
    if (endAngle - startAngle >= 359.99) {
      return `
        M ${center} ${center - outerR}
        A ${outerR} ${outerR} 0 1 0 ${center} ${center + outerR}
        A ${outerR} ${outerR} 0 1 0 ${center} ${center - outerR}
        M ${center} ${center - innerR}
        A ${innerR} ${innerR} 0 1 1 ${center} ${center + innerR}
        A ${innerR} ${innerR} 0 1 1 ${center} ${center - innerR}
        Z
      `;
    }

    const startOuter = getCoordinatesForAngle(startAngle, outerR, center);
    const endOuter = getCoordinatesForAngle(endAngle, outerR, center);
    const startInner = getCoordinatesForAngle(endAngle, innerR, center);
    const endInner = getCoordinatesForAngle(startAngle, innerR, center);
    const largeArcFlag = endAngle - startAngle <= 180 ? 0 : 1;

    return [
      `M ${startOuter.x} ${startOuter.y}`,
      `A ${outerR} ${outerR} 0 ${largeArcFlag} 1 ${endOuter.x} ${endOuter.y}`,
      `L ${startInner.x} ${startInner.y}`,
      `A ${innerR} ${innerR} 0 ${largeArcFlag} 0 ${endInner.x} ${endInner.y}`,
      'Z',
    ].join(' ');
  };

  const center = 140;
  const outerRadius = 110;
  const innerRadius = 70;

  const interviewRate = totalCount > 0 ? Math.round(((stats.interview + stats.lolos) / totalCount) * 100) : 0;
  const passRate = totalCount > 0 ? Math.round((stats.lolos / totalCount) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm flex flex-col justify-between hover:border-sky-300 transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Terkirim</span>
            <span className="w-2.5 h-2.5 rounded-full bg-sky-500" />
          </div>
          <div className="mt-3">
            <span className="text-3xl font-extrabold text-slate-900">{stats.terkirim}</span>
            <span className="text-xs text-slate-400 ml-1.5 font-medium">Lamaran</span>
          </div>
          <div className="mt-2 text-[11px] text-sky-600 font-medium">
            {totalCount > 0 ? `${Math.round((stats.terkirim / totalCount) * 100)}% dari total` : '0%'}
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm flex flex-col justify-between hover:border-amber-300 transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Interview</span>
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
          </div>
          <div className="mt-3">
            <span className="text-3xl font-extrabold text-slate-900">{stats.interview}</span>
            <span className="text-xs text-slate-400 ml-1.5 font-medium">Proses</span>
          </div>
          <div className="mt-2 text-[11px] text-amber-600 font-medium">
            {totalCount > 0 ? `${Math.round((stats.interview / totalCount) * 100)}% dari total` : '0%'}
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm flex flex-col justify-between hover:border-emerald-300 transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Lolos / Diterima</span>
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
          </div>
          <div className="mt-3">
            <span className="text-3xl font-extrabold text-emerald-600">{stats.lolos}</span>
            <span className="text-xs text-slate-400 ml-1.5 font-medium">Tawaran</span>
          </div>
          <div className="mt-2 text-[11px] text-emerald-600 font-medium">
            Tingkat lolos: {passRate}%
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm flex flex-col justify-between hover:border-rose-300 transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Ditolak</span>
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
          </div>
          <div className="mt-3">
            <span className="text-3xl font-extrabold text-slate-900">{stats.ditolak}</span>
            <span className="text-xs text-slate-400 ml-1.5 font-medium">Berkas</span>
          </div>
          <div className="mt-2 text-[11px] text-rose-500 font-medium">
            {totalCount > 0 ? `${Math.round((stats.ditolak / totalCount) * 100)}% dari total` : '0%'}
          </div>
        </div>
      </div>

      {/* Main Chart Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-slate-100 gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Distribusi Status Lamaran Pekerjaan</h2>
            
          </div>
          <div className="flex items-center gap-2">
            {/* {onLoadSample && (
              <button
                type="button"
                onClick={onLoadSample}
                className="px-3 py-1.5 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition"
              >
                Muat Data Contoh
              </button>
            )} */}
            {/* {onAddJob && (
              <button
                type="button"
                onClick={onAddJob}
                className="px-3.5 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-sm shadow-indigo-500/20 transition"
              >
                + Tambah Lamaran
              </button>
            )} */}
          </div>
        </div>

        {totalCount === 0 ? (
          <div className="py-16 text-center">
            <div className="w-20 h-20 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-4 border border-dashed border-slate-300">
              <svg className="w-9 h-9" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M11 3.055A9.001 9.001 0 1020.945 13H11V3.055z" />
              </svg>
            </div>
            <h3 className="text-base font-semibold text-slate-800">Belum Ada Lamaran di Database</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1 mb-5">
              Mulai catat lamaran pertama Anda atau muat beberapa contoh data untuk melihat grafik pie chart aktif.
            </p>
            <div className="flex justify-center gap-3">
              {onAddJob && (
                <button
                  type="button"
                  onClick={onAddJob}
                  className="px-4 py-2 text-xs font-semibold rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 transition"
                >
                  Tambah Lamaran Pertama
                </button>
              )}
              {/* {onLoadSample && (
                <button
                  type="button"
                  onClick={onLoadSample}
                  className="px-4 py-2 text-xs font-medium rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 transition"
                >
                  Muat Contoh Data
                </button>
              )} */}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center pt-6">
            {/* Pie / Donut SVG Graphic */}
            <div className="lg:col-span-6 flex flex-col items-center justify-center relative">
              <div className="relative w-[280px] h-[280px]">
                <svg
                  viewBox={`0 0 ${center * 2} ${center * 2}`}
                  className="w-full h-full transform -rotate-90 drop-shadow-sm"
                >
                  {slicesWithAngles.map((slice, idx) => {
                    const isHovered = hoveredIndex === idx;
                    const rOut = isHovered ? outerRadius + 6 : outerRadius;
                    const rIn = isHovered ? innerRadius - 2 : innerRadius;
                    const pathD = createDonutPath(
                      slice.startAngle,
                      slice.endAngle,
                      rOut,
                      rIn,
                      center
                    );

                    return (
                      <path
                        key={slice.label}
                        d={pathD}
                        fill={slice.color}
                        stroke="#ffffff"
                        strokeWidth="2.5"
                        onMouseEnter={() => setHoveredIndex(idx)}
                        onMouseLeave={() => setHoveredIndex(null)}
                        className="transition-all duration-200 cursor-pointer hover:opacity-90"
                      />
                    );
                  })}
                </svg>

                {/* Center Content of Donut */}
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
                  {hoveredIndex !== null && slicesWithAngles[hoveredIndex] ? (
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        {slicesWithAngles[hoveredIndex].label}
                      </span>
                      <div className="text-3xl font-extrabold text-slate-900 leading-tight">
                        {slicesWithAngles[hoveredIndex].count}
                      </div>
                      <span
                        className="inline-block text-xs font-bold px-2 py-0.5 rounded-full mt-0.5"
                        style={{
                          backgroundColor: `${slicesWithAngles[hoveredIndex].color}20`,
                          color: slicesWithAngles[hoveredIndex].color,
                        }}
                      >
                        {slicesWithAngles[hoveredIndex].percentage}%
                      </span>
                    </div>
                  ) : (
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Total Lamaran
                      </span>
                      <div className="text-3xl font-extrabold text-slate-900 leading-tight">
                        {totalCount}
                      </div>
                      <span className="text-[11px] text-slate-500 font-medium">
                        Pekerjaan
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <p className="text-[11px] text-slate-400 mt-4 text-center">
                Arahkan kursor pada potongan diagram untuk melihat detail persentase
              </p>
            </div>

            {/* Interactive Breakdown & Legend List */}
            <div className="lg:col-span-6 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Rincian Status
              </h3>
              {rawSlices.map((slice, idx) => {
                const fraction = totalCount > 0 ? (slice.count / totalCount) * 100 : 0;
                const isHovered = hoveredIndex === idx;

                return (
                  <div
                    key={slice.label}
                    onMouseEnter={() => setHoveredIndex(idx)}
                    onMouseLeave={() => setHoveredIndex(null)}
                    className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                      isHovered
                        ? 'border-indigo-400 bg-indigo-50/30 shadow-sm scale-[1.01]'
                        : 'border-slate-100 hover:border-slate-200 bg-slate-50/50'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="w-3.5 h-3.5 rounded-md shadow-sm shrink-0"
                        style={{ backgroundColor: slice.color }}
                      />
                      <div>
                        <div className="text-sm font-semibold text-slate-800">
                          {slice.label}
                        </div>
                        <div className="w-36 bg-slate-200 h-1.5 rounded-full overflow-hidden mt-1">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{
                              width: `${fraction}%`,
                              backgroundColor: slice.color,
                            }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="text-sm font-bold text-slate-900">
                        {slice.count}
                      </span>
                      <span className="text-xs text-slate-400 ml-1">
                        ({Math.round(fraction)}%)
                      </span>
                    </div>
                  </div>
                );
              })}

              {/* Insights Card */}
              <div className="p-4 rounded-xl bg-gradient-to-r from-indigo-50 to-violet-50 border border-indigo-100/80 mt-4">
                <div className="text-xs font-bold text-indigo-950 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-indigo-600 animate-pulse" />
                  Insight Konversi Lamaran
                </div>
                <p className="text-xs text-indigo-900/80 mt-1 leading-relaxed">
                  Dari total <strong>{totalCount}</strong> lamaran, tingkat respons interview mencapai <strong>{interviewRate}%</strong> dan tawaran lolos sebesar <strong>{passRate}%</strong>.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
