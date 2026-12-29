import React from 'react';
import { ArrowLeft, Clock } from 'lucide-react';
import type { NavSection } from '../engine/types';

interface PlannedOverlayProps {
  title: string;
  description: string;
  timeline?: string;
  onNavigate: (section: NavSection) => void;
  children: React.ReactNode;
}

export const PlannedOverlay: React.FC<PlannedOverlayProps> = ({
  title,
  description,
  timeline = 'Next 7 Days',
  onNavigate,
  children,
}) => (
  <div className="relative min-h-[calc(100vh-10rem)] overflow-hidden rounded-xl border border-[#313b61]">
    {/* Blurred, non-interactive preview silhouette — hides all live/underlying data */}
    <div
      aria-hidden="true"
      className="pointer-events-none select-none blur-xl opacity-20 saturate-50 max-h-[calc(100vh-10rem)] overflow-hidden"
    >
      {children}
    </div>

    {/* Dark veil + centered Upcoming sign */}
    <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#0f1426]/65 backdrop-blur-sm p-6">
      <div className="w-full max-w-md rounded-xl border border-[#f59e0b]/40 bg-[#1a1f36]/95 p-7 text-center shadow-2xl">
        <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-[#f59e0b]/40 bg-[#f59e0b]/12 px-3.5 py-1 text-[11.5px] font-mono font-semibold uppercase tracking-wider text-[#fbbf24]">
          <Clock className="h-3.5 w-3.5" />
          Upcoming · {timeline}
        </div>

        <h2 className="mt-4 text-[20px] font-bold tracking-tight text-[#f8fafc]">
          {title}
        </h2>
        <p className="mt-2 text-[13.5px] text-[#9aa6c4] leading-relaxed">
          {description}
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('overview')}
            className="inline-flex items-center gap-2 rounded-md bg-[#38bdf8] px-4 py-2 text-[13px] font-semibold text-[#0c1220] hover:bg-[#7dd3fc] transition-colors whitespace-nowrap cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Overview
          </button>
          <button
            type="button"
            onClick={() => onNavigate('processing')}
            className="inline-flex items-center gap-2 rounded-md border border-[#313b61] bg-[#222946] px-4 py-2 text-[13px] font-medium text-[#e8edf5] hover:border-[#38bdf8]/60 transition-colors whitespace-nowrap cursor-pointer"
          >
            Signal Processing
          </button>
        </div>
      </div>
    </div>
  </div>
);
