import React from 'react';
import { ArrowRight, BookOpen, ShieldCheck, Wifi, WifiOff } from 'lucide-react';
import { HybridArchitectureDiagram } from '../components/ArchitectureDiagrams';
import { KpiMetric } from '../components/KpiMetric';
import { conditionColor } from '../engine/format';
import type {
  AppLogEntry,
  BenchmarkReport,
  ExtractedFeatures,
  LiveClassificationResult,
  LiveSourceType,
  LiveStreamMetrics,
  NavSection,
  NetworkMode,
} from '../engine/types';

interface OverviewSectionProps {
  features: ExtractedFeatures;
  liveClassification: LiveClassificationResult;
  benchmark: BenchmarkReport | null;
  liveStats: LiveStreamMetrics;
  isConnected: boolean;
  isStreaming: boolean;
  sourceType: LiveSourceType;
  networkMode: NetworkMode;
  edgeQueueCount: number;
  mqttConnected: boolean;
  mqttMode: 'simulated' | 'broker';
  mqttMessageCount: number;
  cpuPct: number;
  memoryMb: number;
  memoryEstimated: boolean;
  logs: AppLogEntry[];
  onSetNetworkMode: (mode: NetworkMode) => void;
  onNavigate: (section: NavSection) => void;
  onOpenReport: () => void;
}

export const OverviewSection: React.FC<OverviewSectionProps> = ({
  features,
  liveClassification,
  benchmark,
  liveStats,
  isConnected,
  isStreaming,
  sourceType,
  networkMode,
  edgeQueueCount,
  mqttConnected,
  mqttMode,
  mqttMessageCount,
  cpuPct,
  memoryMb,
  memoryEstimated,
  logs,
  onSetNetworkMode,
  onNavigate,
  onOpenReport,
}) => {
  const cc = conditionColor(liveClassification.predicted);
  const edgeTime =
    liveStats.windowsProcessed > 0
      ? liveStats.avgEdgeLatencyMs
      : benchmark
      ? benchmark.edgeStats.mean
      : liveClassification.edgeLatencyMs;
  const cloudTime =
    networkMode === 'disconnected'
      ? null
      : benchmark
      ? benchmark.cloudEndToEndStats.mean
      : null;
  const bwSavings =
    liveStats.windowsProcessed > 0
      ? liveStats.bandwidthReductionPct
      : benchmark
      ? benchmark.bandwidth.savingsPercent
      : null;

  const sourceLabel =
    sourceType === 'serial'
      ? 'Hardware Serial'
      : sourceType === 'websocket'
      ? 'Python WebSocket'
      : 'Demo Fallback';

  return (
    <div className="space-y-6">
      {/* Header banner with exact requested title & subtitle */}
      <section className="rounded-lg border border-[#313b61] bg-[#222946] p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="min-w-0">
            <p className="text-[12px] font-medium text-[#38bdf8] tracking-wide">
              Live Pipeline · {sourceLabel} · {isConnected ? (isStreaming ? 'Streaming' : 'Paused') : 'Disconnected'}
            </p>
            <h2 className="mt-1.5 text-[22px] sm:text-[26px] font-bold tracking-tight text-[#f8fafc] leading-snug text-balance">
              INDUSTRIAL EDGE INTELLIGENCE | PREDICTIVE MAINTENANCE
            </h2>
            <p className="mt-1.5 text-[14.5px] text-[#b5bfd8] max-w-3xl leading-relaxed">
              Real-Time Bearing Health Monitoring and Edge-Cloud Performance Analysis using live
              vibration ring buffers, local FFT feature extraction, 4-class fault detection,
              MQTT telemetry, and reactive network failover.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('sensor')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#38bdf8] text-[#0c1220] text-[13px] font-semibold hover:bg-[#7dd3fc] transition-colors whitespace-nowrap cursor-pointer"
            >
              Connect Hardware
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onOpenReport}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md border border-[#313b61] bg-[#1a1f36] text-[#e8edf5] text-[13px] font-medium hover:border-[#38bdf8]/60 transition-colors whitespace-nowrap cursor-pointer"
            >
              <BookOpen className="h-4 w-4 text-[#38bdf8]" />
              Academic Report
            </button>
          </div>
        </div>
      </section>

      {/* Verified Local Python Prototype Benchmark Strip */}
      <section
        aria-label="Verified Python prototype benchmarks"
        className="rounded-lg border border-[#38bdf8]/30 bg-[#161c34] p-4 sm:p-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-3 mb-3 border-b border-[#313b61]">
          <div>
            <h3 className="text-[14px] font-semibold text-[#f1f5f9]">
              Verified Local Python Prototype Benchmarks
            </h3>
            <p className="text-[12px] text-[#9aa6c4]">
              Measured on CWRU 12 kHz bearing windows (1024-sample window, extracted JSON features).
            </p>
          </div>
          <span className="text-[11px] font-mono text-[#38bdf8] whitespace-nowrap">
            Prototype Baseline
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-md border border-[#313b61] bg-[#222946] p-3.5">
            <div className="text-[11.5px] font-medium text-[#9aa6c4]">Payload Reduction</div>
            <div className="mt-1 text-[24px] font-mono font-bold tabular-nums text-[#34d399]">
              98.69%
            </div>
            <div className="mt-0.5 text-[11.5px] font-mono text-[#cbd5e1]">
              9,646 B raw → 127 B features
            </div>
          </div>
          <div className="rounded-md border border-[#313b61] bg-[#222946] p-3.5">
            <div className="text-[11.5px] font-medium text-[#9aa6c4]">Avg Edge Processing Time</div>
            <div className="mt-1 text-[24px] font-mono font-bold tabular-nums text-[#38bdf8]">
              0.473 <span className="text-[14px] font-medium text-[#9aa6c4]">ms</span>
            </div>
            <div className="mt-0.5 text-[11.5px] font-mono text-[#cbd5e1]">
              Per window (DSP + inference)
            </div>
          </div>
          <div className="rounded-md border border-[#313b61] bg-[#222946] p-3.5">
            <div className="text-[11.5px] font-medium text-[#9aa6c4]">Payload Ratio</div>
            <div className="mt-1 text-[24px] font-mono font-bold tabular-nums text-[#fbbf24]">
              76×
            </div>
            <div className="mt-0.5 text-[11.5px] font-mono text-[#cbd5e1]">
              Raw vs extracted feature size
            </div>
          </div>
        </div>
      </section>

      {/* Primary KPI Grid */}
      <section aria-label="Key telemetry metrics" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiMetric
          label="Bearing Condition"
          value={liveClassification.predicted}
          subtext={cc.label}
          tone={
            liveClassification.predicted === 'Normal'
              ? 'nominal'
              : liveClassification.predicted === 'Inner Race Fault'
              ? 'critical'
              : 'warning'
          }
        />
        <KpiMetric
          label="Latest RMS Acceleration"
          value={features.timeDomain.rms.toFixed(4)}
          unit="g"
          subtext={`Var ${features.timeDomain.variance.toFixed(4)} g² · Peak ${features.timeDomain.peakAbs.toFixed(3)} g`}
        />
        <KpiMetric
          label="Kurtosis (Pearson)"
          value={features.timeDomain.pearsonKurtosis.toFixed(3)}
          subtext={`Excess ${features.timeDomain.excessKurtosis.toFixed(3)} · Normal ≈ 3.00`}
          tone={features.timeDomain.pearsonKurtosis > 5 ? 'warning' : 'default'}
        />
        <KpiMetric
          label="Windows Processed"
          value={liveStats.windowsProcessed.toLocaleString()}
          subtext={`Dom freq ${features.frequencyDomain.dominantFreq.toFixed(1)} Hz`}
          tone="accent"
        />
        <KpiMetric
          label="Live Edge Latency"
          value={edgeTime.toFixed(3)}
          unit="ms"
          subtext={liveStats.windowsProcessed > 0 ? 'Avg live window compute' : 'Baseline benchmark'}
          tone="accent"
        />
        <KpiMetric
          label="Cloud Link Status"
          value={
            networkMode === 'disconnected'
              ? 'Paused'
              : networkMode === 'limited'
              ? 'Limited'
              : cloudTime !== null
              ? cloudTime.toFixed(1)
              : 'Synced'
          }
          unit={networkMode !== 'disconnected' && cloudTime !== null ? 'ms' : undefined}
          subtext={
            bwSavings !== null
              ? `Live BW saved ${bwSavings.toFixed(1)}%`
              : 'Waiting for first window'
          }
          tone={networkMode === 'disconnected' ? 'critical' : networkMode === 'limited' ? 'warning' : 'default'}
        />
        <KpiMetric
          label="MQTT & Offline Queue"
          value={mqttConnected ? (mqttMode === 'simulated' ? 'Live (Sim)' : 'Connected') : 'Offline'}
          subtext={`${mqttMessageCount} sent · ${edgeQueueCount} queued`}
          tone={edgeQueueCount > 0 ? 'warning' : mqttConnected ? 'nominal' : 'critical'}
        />
        <KpiMetric
          label="Resource Utilization"
          value={`${cpuPct.toFixed(1)}%`}
          unit="CPU"
          subtext={`${memoryMb.toFixed(1)} MB heap${memoryEstimated ? ' (est.)' : ''}`}
        />
      </section>

      {/* Full-width State-Reactive Architecture Diagram */}
      <section className="rounded-lg border border-[#313b61] bg-[#222946] p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <h3 className="text-[16px] font-semibold text-[#f1f5f9]">
              State-Reactive Hybrid Edge-to-Cloud Architecture
            </h3>
            <p className="text-[13px] text-[#9aa6c4] mt-0.5">
              Cyan links animate live flow from Data Source → Edge Node → Network → Cloud. Switch
              Network State to inspect offline autonomy and Edge queue buffering.
            </p>
          </div>
          <div
            role="group"
            aria-label="Network State"
            className="inline-flex flex-wrap items-center rounded-md border border-[#313b61] bg-[#131728] p-1 gap-1 shrink-0"
          >
            {(
              [
                { id: 'connected', label: 'Connected', icon: Wifi, activeClass: 'bg-[#38bdf8]/20 text-[#38bdf8] border-[#38bdf8]/50' },
                { id: 'limited', label: 'Bandwidth-Limited', icon: Wifi, activeClass: 'bg-[#f59e0b]/20 text-[#fbbf24] border-[#f59e0b]/50' },
                { id: 'disconnected', label: 'Disconnected', icon: WifiOff, activeClass: 'bg-[#f43f5e]/20 text-[#fda4af] border-[#f43f5e]/50' },
              ] as const
            ).map((opt) => {
              const active = networkMode === opt.id;
              const Icon = opt.icon;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onSetNetworkMode(opt.id)}
                  aria-pressed={active}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-[12px] font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? opt.activeClass
                      : 'border-transparent text-[#9aa6c4] hover:text-[#e8edf5]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <HybridArchitectureDiagram
          isConnected={isConnected}
          sourceType={sourceType}
          networkMode={networkMode}
          activeFault={liveClassification.predicted}
          edgeQueueCount={edgeQueueCount}
        />
      </section>

      {/* System Health Overview + Scientific Scope */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-lg border border-[#313b61] bg-[#222946] p-5">
          <h3 className="text-[16px] font-semibold text-[#f1f5f9] flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#34d399]" />
            System Health Overview
          </h3>
          <p className="text-[13px] text-[#9aa6c4] mt-0.5">
            Live status across the ingestion, DSP, inference, and transport pipeline.
          </p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-[12.5px]">
              <tbody className="divide-y divide-[#313b61]">
                {[
                  { name: 'Active Source', status: sourceLabel, ok: isConnected },
                  { name: 'Ring Buffer', status: '256 samples rolling', ok: isConnected },
                  { name: 'Signal Processing', status: 'RMS · Var · Peak · FFT', ok: true },
                  {
                    name: 'Fault Detection',
                    status: liveClassification.model === 'naive-bayes' ? 'Naive Bayes (4-class)' : 'Rule-Based (4-class)',
                    ok: true,
                  },
                  {
                    name: 'Network Link',
                    status:
                      networkMode === 'disconnected'
                        ? `Offline (${edgeQueueCount} queued)`
                        : networkMode === 'limited'
                        ? 'Limited / Jitter'
                        : 'Connected',
                    ok: networkMode === 'connected',
                  },
                  {
                    name: 'Benchmark Engine',
                    status: benchmark ? `${benchmark.samples.length} runs saved` : 'Awaiting run',
                    ok: Boolean(benchmark),
                  },
                  { name: 'Session & Event Logs', status: `${logs.length} events recorded`, ok: true },
                ].map((svc) => (
                  <tr key={svc.name} className="h-9">
                    <td className="text-[#cbd5e1] pr-2 whitespace-nowrap">{svc.name}</td>
                    <td
                      className={`text-right font-mono tabular-nums whitespace-nowrap ${
                        svc.ok ? 'text-[#34d399]' : 'text-[#fbbf24]'
                      }`}
                    >
                      {svc.status}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-lg border border-[#313b61] bg-[#222946] p-5 flex flex-col justify-between gap-4">
          <div className="space-y-2.5">
            <h3 className="text-[16px] font-semibold text-[#f1f5f9]">
              Data Ingestion &amp; Scientific Honesty
            </h3>
            <p className="text-[13px] text-[#b5bfd8] leading-relaxed">
              Live hardware readings from Arduino UNO/ESP32 (Web Serial at 115200 baud) or real
              CWRU 12 kHz <code>.mat</code> windows (Python WebSocket at{' '}
              <code>ws://localhost:8765</code>) flow through the exact same FFT, RMS, Variance,
              Peak, and 4-class fault detection engine.
            </p>
            <p className="text-[13px] text-[#b5bfd8] leading-relaxed">
              When no physical device or local Python script is attached, the app clearly identifies
              the stream as <strong>Demo Simulation Fallback</strong> so synthetic data is never
              confused with measured sensor telemetry.
            </p>
          </div>
          <div className="border-t border-[#313b61] pt-3 flex items-center justify-between text-[12px] font-mono tabular-nums text-[#9aa6c4]">
            <span>Bearing geometry model</span>
            <span className="text-[#e8edf5]">SKF 6205-2RS (BPFI / BPFO)</span>
          </div>
        </section>
      </div>
    </div>
  );
};
