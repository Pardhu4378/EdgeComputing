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

const NAV_ITEMS: {
  id: NavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  planned?: boolean;
}[] = [
  { id: 'overview', label: 'Overview', icon: Gauge },
  { id: 'dataset', label: 'Dataset Explorer', icon: Database },
  { id: 'processing', label: 'Signal Processing', icon: Activity },
  { id: 'sensor', label: 'Sensor Acquisition', icon: Cpu, planned: true },
  { id: 'mqtt', label: 'MQTT Bridge', icon: Radio, planned: true },
  { id: 'benchmark', label: 'Edge vs Cloud', icon: BarChart3, planned: true },
  { id: 'export', label: 'Export Results', icon: Download, planned: true },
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
  const activeItems = NAV_ITEMS.filter((i) => !i.planned);
  const plannedItems = NAV_ITEMS.filter((i) => i.planned);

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

      {/* Seven primary dashboard sections (3 active progress update modules + 4 planned) */}
      <nav aria-label="Primary sections" className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        <div className="space-y-1">
          <div className="px-2.5 pb-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-[#38bdf8]">
            Progress Update
          </div>
          {activeItems.map((item) => {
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
                    ? 'bg-[#222946] text-[#38bdf8] border border-[#38bdf8]/40'
                    : 'text-[#e2e8f0] border border-transparent hover:bg-[#1e2440] hover:text-[#f8fafc]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="space-y-1 pt-2 border-t border-[#313b61]/70">
          <div className="px-2.5 pb-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-[#fbbf24]/80">
            Next 7 Days
          </div>
          {plannedItems.map((item) => {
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
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-md text-[13px] font-medium transition-colors whitespace-nowrap text-left cursor-pointer ${
                  active
                    ? 'bg-[#222946] text-[#38bdf8] border border-[#313b61]'
                    : 'text-[#8d9ab8] border border-transparent hover:bg-[#1e2440] hover:text-[#cbd5e1]'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="h-4 w-4 shrink-0 opacity-80" />
                  <span className="truncate">{item.label}</span>
                </span>
                <span className="shrink-0 rounded px-1.5 py-0.5 text-[10px] font-mono font-medium bg-[#f59e0b]/12 text-[#fbbf24] border border-[#f59e0b]/30">
                  Planned
                </span>
              </button>
            );
          })}
        </div>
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
