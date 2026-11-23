'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

interface SuccessDeleteModalProps {
  isOpen: boolean;
  message?: string;
  subMessage?: string;
  onClose: () => void;
}

export default function SuccessDeleteModal({
  isOpen,
  message = 'Data Berhasil Dihapus!',
  subMessage = 'Catatan lamaran telah dihapus secara permanen dari database.',
  onClose,
}: SuccessDeleteModalProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const timer = setTimeout(() => {
      onClose();
    }, 2200);
    return () => clearTimeout(timer);
  }, [isOpen, onClose]);

  if (!isOpen || !mounted) return null;

  return createPortal(
    <div
      onClick={onClose}
      className="fixed inset-0 z-[9999] w-screen h-screen min-h-screen flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md animate-fadeIn cursor-pointer"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white w-full max-w-sm rounded-2xl shadow-2xl border border-slate-100 p-6 sm:p-7 text-center transform transition-all cursor-default animate-fadeIn"
      >
        <style jsx>{`
          .checkmark__circle {
            stroke-dasharray: 166;
            stroke-dashoffset: 166;
            stroke-width: 2.5;
            stroke-miterlimit: 10;
            stroke: #10b981;
            fill: none;
            animation: stroke 0.6s cubic-bezier(0.65, 0, 0.45, 1) forwards;
          }
          .checkmark__check {
            transform-origin: 50% 50%;
            stroke-dasharray: 48;
            stroke-dashoffset: 48;
            stroke: #10b981;
            stroke-width: 3.5;
            animation: stroke 0.4s cubic-bezier(0.65, 0, 0.45, 1) 0.5s forwards;
          }
          @keyframes stroke {
            100% {
              stroke-dashoffset: 0;
            }
          }
          .checkmark-wrapper {
            animation: popIn 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards;
          }
          @keyframes popIn {
            0% {
              transform: scale(0.6);
              opacity: 0;
            }
            100% {
              transform: scale(1);
              opacity: 1;
            }
          }
        `}</style>

        {/* Animated Checkmark SVG */}
        <div className="w-16 h-16 mx-auto mb-4 relative flex items-center justify-center checkmark-wrapper">
          <div className="absolute inset-0 rounded-full bg-emerald-50 ring-8 ring-emerald-50/50" />
          <svg
            className="w-12 h-12 relative z-10"
            viewBox="0 0 52 52"
            fill="none"
          >
            <circle
              className="checkmark__circle"
              cx="26"
              cy="26"
              r="24"
              strokeLinecap="round"
            />
            <path
              className="checkmark__check"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M14.1 27.2l7.1 7.2 16.7-16.8"
            />
          </svg>
        </div>

        {/* Text Details */}
        <h3 className="text-base font-bold text-slate-900 tracking-tight">
          {message}
        </h3>
        <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
          {subMessage}
        </p>

        {/* Close Button / Auto dismiss indicator */}
        <div className="mt-5 pt-4 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2 px-4 text-xs font-semibold rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
