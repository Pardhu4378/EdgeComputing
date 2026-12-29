import React from 'react';
import { Menu } from 'lucide-react';
import type { NavSection } from '../engine/types';

interface TopBarProps {
  activeSection: NavSection;
  onOpenMobileMenu: () => void;
  onOpenReport: () => void;
  onExportQuick: () => void;
}

const SECTION_TITLES: Record<NavSection, string> = {
  overview: 'Overview',
  dataset: 'Dataset Explorer',
  processing: 'Signal Processing',
  sensor: 'Sensor Acquisition',
  mqtt: 'MQTT Bridge',
  benchmark: 'Edge vs Cloud Benchmarks',
  export: 'Export Results',
};

export const TopBar: React.FC<TopBarProps> = ({
  activeSection,
  onOpenMobileMenu,
  onOpenReport,
  onExportQuick,
}) => {
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-[#313b61] bg-[#1a1f36]/95 px-4 sm:px-6 lg:px-8 backdrop-blur-xs">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden rounded-md border border-[#313b61] bg-[#222946] p-2 text-[#cbd5e1] hover:text-white transition-colors shrink-0"
        >
          <Menu className="h-4 w-4" />
        </button>
        <div className="flex items-center gap-2 text-sm min-w-0 whitespace-nowrap">
          <span className="hidden sm:inline text-[#8d9ab8]">Predictive Maintenance</span>
          <span className="hidden sm:inline text-[#4c5a86]" aria-hidden="true">
            /
          </span>
          <h1 className="text-[15px] font-semibold text-[#f1f5f9] truncate">
            {SECTION_TITLES[activeSection]}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={onOpenReport}
          className="hidden sm:inline-flex items-center px-3.5 py-1.5 text-[13px] font-medium text-[#cbd5e1] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Documentation
        </button>
        <button
          type="button"
          onClick={onExportQuick}
          className="inline-flex items-center px-4 py-2 rounded-md bg-[#38bdf8] text-[#0c1220] text-[13px] font-semibold hover:bg-[#7dd3fc] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Export JSON
        </button>
      </div>
    </header>
  );
};
