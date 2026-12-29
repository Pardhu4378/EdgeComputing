import React from 'react';
import {
  Activity,
  BarChart3,
  Cpu,
  Database,
  Download,
  FileText,
  Gauge,
  Radio,
  X,
} from 'lucide-react';
import type { NavSection } from '../engine/types';

interface SidebarProps {
  activeSection: NavSection;
  onSelect: (section: NavSection) => void;
  onOpenReport: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  mqttConnected: boolean;
  mqttMode: 'simulated' | 'broker';
}

const NAV_ITEMS: { id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Overview', icon: Gauge },
  { id: 'dataset', label: 'Dataset Explorer', icon: Database },
  { id: 'processing', label: 'Signal Processing', icon: Activity },
  { id: 'sensor', label: 'Sensor Acquisition', icon: Cpu },
  { id: 'mqtt', label: 'MQTT Bridge', icon: Radio },
  { id: 'benchmark', label: 'Edge vs Cloud', icon: BarChart3 },
  { id: 'export', label: 'Export Results', icon: Download },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeSection,
  onSelect,
  onOpenReport,
  mobileOpen,
  onCloseMobile,
  mqttConnected,
  mqttMode,
}) => {
  const navContent = (
    <div className="flex h-full flex-col bg-[#161a2e] border-r border-[#313b61]">
      {/* Brand header */}
      <div className="flex h-16 items-center justify-between px-5 border-b border-[#313b61] shrink-0">
        <span className="font-sans text-[15px] font-semibold tracking-tight text-[#f1f5f9] whitespace-nowrap">
          Industrial Edge
        </span>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden rounded-md p-1.5 text-[#9aa6c4] hover:bg-[#222946] hover:text-white transition-colors"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Seven mandatory primary dashboard sections */}
      <nav aria-label="Primary sections" className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        <div className="px-2.5 pb-2 text-[11px] font-medium tracking-wider text-[#7f8cb0]">
          Monitoring Console
        </div>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelect(item.id);
                onCloseMobile();
              }}
              aria-current={active ? 'page' : undefined}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-[13.5px] font-medium transition-colors whitespace-nowrap text-left cursor-pointer ${
                active
                  ? 'bg-[#222946] text-[#38bdf8] border border-[#313b61]'
                  : 'text-[#b5bfd8] border border-transparent hover:bg-[#1e2440] hover:text-[#f1f5f9]'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Secondary academic report trigger & real MQTT mode summary */}
      <div className="p-3 border-t border-[#313b61] space-y-2.5 shrink-0">
        <button
          type="button"
          onClick={() => {
            onOpenReport();
            onCloseMobile();
          }}
          className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-md border border-[#313b61] bg-[#222946] text-[13px] font-medium text-[#e8edf5] hover:border-[#38bdf8]/60 hover:text-white transition-colors whitespace-nowrap cursor-pointer"
        >
          <FileText className="h-4 w-4 shrink-0 text-[#38bdf8]" />
          <span>Review-1 Report</span>
        </button>

        <div className="px-2 pt-1 text-[11.5px] text-[#8d9ab8] font-mono tabular-nums space-y-1">
          <div className="flex items-center justify-between">
            <span>Data mode</span>
            <span className="text-[#c7d2ea]">Synthetic</span>
          </div>
          <div className="flex items-center justify-between">
            <span>MQTT link</span>
            <span
              className={
                mqttConnected ? 'text-[#34d399]' : 'text-[#9aa6c4]'
              }
            >
              {mqttConnected
                ? mqttMode === 'simulated'
                  ? 'Sim Active'
                  : 'Connected'
                : 'Offline'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block w-[256px] shrink-0 h-screen sticky top-0 z-30">
        {navContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#0d101d]/75 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-[264px] max-w-[82vw] h-full z-10">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
};
