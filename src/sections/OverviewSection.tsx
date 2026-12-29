import React from 'react';
import { ArrowRight, BookOpen, ShieldCheck } from 'lucide-react';
import { HybridArchitectureDiagram } from '../components/ArchitectureDiagrams';
import { KpiMetric } from '../components/KpiMetric';
import { conditionColor } from '../engine/format';
import type {
  AppLogEntry,
  BenchmarkReport,
  ClassificationResult,
  ExtractedFeatures,
  NavSection,
} from '../engine/types';

interface OverviewSectionProps {
  features: ExtractedFeatures;
  classification: ClassificationResult;
  benchmark: BenchmarkReport | null;
  mqttConnected: boolean;
  mqttMode: 'simulated' | 'broker';
  mqttMessageCount: number;
  cpuPct: number;
  memoryMb: number;
  memoryEstimated: boolean;
  logs: AppLogEntry[];
  onNavigate: (section: NavSection) => void;
  onOpenReport: () => void;
}

export const OverviewSection: React.FC<OverviewSectionProps> = ({
  features,
  classification,
  benchmark,
  mqttConnected,
  mqttMode,
  mqttMessageCount,
  cpuPct,
  memoryMb,
  memoryEstimated,
  logs,
  onNavigate,
  onOpenReport,
}) => {
  const cc = conditionColor(classification.predicted);
  const edgeTime = benchmark ? benchmark.edgeStats.mean : classification.edgeLatencyMs;
  const cloudTime = benchmark ? benchmark.cloudEndToEndStats.mean : null;
  const bwSavings = benchmark ? benchmark.bandwidth.savingsPercent : null;

  return (
    <div className="space-y-6">
      {/* Header banner with exact requested title & subtitle */}
      <section className="rounded-lg border border-[#313b61] bg-[#222946] p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="min-w-0">
            <p className="text-[12px] font-medium text-[#38bdf8] tracking-wide">
              Review-1 Prototype · Synthetic CWRU-Inspired Bearing Diagnostics
            </p>
            <h2 className="mt-1.5 text-[22px] sm:text-[26px] font-bold tracking-tight text-[#f8fafc] leading-snug text-balance">
              INDUSTRIAL EDGE INTELLIGENCE | PREDICTIVE MAINTENANCE
            </h2>
            <p className="mt-1.5 text-[14.5px] text-[#b5bfd8] max-w-3xl leading-relaxed">
              Real-Time Bearing Health Monitoring and Edge-Cloud Performance Analysis for
              electric motors using local FFT feature extraction, fault classification,
              MQTT telemetry, and simulated cloud latency benchmarking.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('processing')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#38bdf8] text-[#0c1220] text-[13px] font-semibold hover:bg-[#7dd3fc] transition-colors whitespace-nowrap cursor-pointer"
            >
              Inspect Signal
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

      {/* Primary KPI Grid */}
      <section aria-label="Key telemetry metrics" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiMetric
          label="Bearing Condition"
          value={classification.predicted}
          subtext={cc.label}
          tone={
            classification.predicted === 'Normal'
              ? 'nominal'
              : classification.predicted === 'Outer Race Fault'
              ? 'warning'
              : 'critical'
          }
        />
        <KpiMetric
          label="Latest RMS Acceleration"
          value={features.timeDomain.rms.toFixed(4)}
          unit="g"
          subtext={`Peak-to-peak ${features.timeDomain.peakToPeak.toFixed(3)} g`}
        />
        <KpiMetric
          label="Kurtosis (Pearson)"
          value={features.timeDomain.pearsonKurtosis.toFixed(3)}
          subtext={`Excess ${features.timeDomain.excessKurtosis.toFixed(3)} · Normal ≈ 3.00`}
          tone={features.timeDomain.pearsonKurtosis > 5 ? 'warning' : 'default'}
        />
        <KpiMetric
          label="Crest Factor"
          value={features.timeDomain.crestFactor.toFixed(3)}
          subtext={`Dom freq ${features.frequencyDomain.dominantFreq.toFixed(1)} Hz`}
        />
        <KpiMetric
          label="Edge Processing Time"
          value={edgeTime.toFixed(2)}
          unit="ms"
          subtext={benchmark ? `Mean of ${benchmark.samples.length} local runs` : 'Single local inference'}
          tone="accent"
        />
        <KpiMetric
          label="Simulated Cloud RTT"
          value={cloudTime !== null ? cloudTime.toFixed(1) : '—'}
          unit={cloudTime !== null ? 'ms' : undefined}
          subtext={
            bwSavings !== null
              ? `Bandwidth saved ${bwSavings.toFixed(1)}%`
              : 'Run benchmark to measure'
          }
        />
        <KpiMetric
          label="MQTT Connection"
          value={mqttConnected ? (mqttMode === 'simulated' ? 'Simulated' : 'Connected') : 'Offline'}
          subtext={`${mqttMessageCount} messages logged`}
          tone={mqttConnected ? 'nominal' : 'default'}
        />
        <KpiMetric
          label="Resource Utilization"
          value={`${cpuPct.toFixed(1)}%`}
          unit="CPU"
          subtext={`${memoryMb.toFixed(1)} MB heap${memoryEstimated ? ' (est.)' : ''}`}
        />
      </section>

      {/* Full-width Architecture Diagram so all 11 nodes fit cleanly at 1440px */}
      <section className="rounded-lg border border-[#313b61] bg-[#222946] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-[16px] font-semibold text-[#f1f5f9]">
              Selected Hybrid Edge-to-Cloud Architecture
            </h3>
            <p className="text-[13px] text-[#9aa6c4] mt-0.5">
              Local fault detection executes on the edge node prior to MQTT JSON transmission.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('benchmark')}
            className="text-[13px] font-medium text-[#38bdf8] hover:text-[#7dd3fc] transition-colors whitespace-nowrap cursor-pointer"
          >
            Compare Edge vs Cloud
          </button>
        </div>
        <HybridArchitectureDiagram />
      </section>

      {/* System Health Overview + Scientific Scope */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-lg border border-[#313b61] bg-[#222946] p-5">
          <h3 className="text-[16px] font-semibold text-[#f1f5f9] flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#34d399]" />
            System Health Overview
          </h3>
          <p className="text-[13px] text-[#9aa6c4] mt-0.5">
            Operational status across the seven modular software services.
          </p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-[12.5px]">
              <tbody className="divide-y divide-[#313b61]">
                {[
                  { name: 'Signal Generator', status: 'Synthetic CWRU-inspired', ok: true },
                  { name: 'Data Acquisition', status: 'Fallback Ready', ok: true },
                  { name: 'Signal Processing', status: 'FFT & Biquad Ready', ok: true },
                  { name: 'Fault Detection', status: classification.model === 'naive-bayes' ? 'Naive Bayes Active' : 'Rule-Based Active', ok: true },
                  { name: 'MQTT Bridge', status: mqttConnected ? (mqttMode === 'simulated' ? 'Sim Active' : 'Broker Active') : 'Offline Buffer', ok: mqttConnected },
                  { name: 'Benchmark Engine', status: benchmark ? `${benchmark.samples.length} runs saved` : 'Awaiting run', ok: Boolean(benchmark) },
                  { name: 'Logging Service', status: `${logs.length} events recorded`, ok: true },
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
              Scientific Scope &amp; Assumptions
            </h3>
            <p className="text-[13px] text-[#b5bfd8] leading-relaxed">
              All vibration waveforms are generated synthetically using seeded physical models
              inspired by SKF 6205-2RS drive-end bearing geometry (BPFI ≈ 5.4152×fr, BPFO ≈
              3.5848×fr). They are designed for Review-1 demonstration and are not measured CWRU
              accelerometer recordings.
            </p>
            <p className="text-[13px] text-[#b5bfd8] leading-relaxed">
              Local edge compute times are measured directly on the runtime thread. Cloud network
              round-trip latency, jitter, packet loss, and remote processing overhead are
              explicitly simulated. Potential machine downtime reduction is treated strictly as an
              estimated operational benefit rather than a proven industrial result.
            </p>
          </div>
          <div className="border-t border-[#313b61] pt-3 flex items-center justify-between text-[12px] font-mono tabular-nums text-[#9aa6c4]">
            <span>Reference dataset model</span>
            <span className="text-[#e8edf5]">CWRU 6205-2RS (Synthetic)</span>
          </div>
        </section>
      </div>
    </div>
  );
};
