import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Pause, Play } from 'lucide-react';
import { BEARING_CONDITIONS } from '../engine/signalGenerator';
import { KpiMetric } from '../components/KpiMetric';
import type {
  BearingCondition,
  BenchmarkConfig,
  BenchmarkReport,
  LiveStreamMetrics,
  NetworkMode,
  RollingWindowMetric,
} from '../engine/types';

interface BenchmarkSectionProps {
  config: BenchmarkConfig;
  report: BenchmarkReport | null;
  rollingWindows: RollingWindowMetric[];
  liveStats: LiveStreamMetrics;
  isConnected: boolean;
  isStreaming: boolean;
  networkMode: NetworkMode;
  onToggleStream: () => void;
  onChangeConfig: (next: BenchmarkConfig) => void;
  onRunBenchmark: () => void;
}

export const BenchmarkSection: React.FC<BenchmarkSectionProps> = ({
  config,
  report,
  rollingWindows,
  liveStats,
  isConnected,
  isStreaming,
  networkMode,
  onToggleStream,
  onChangeConfig,
  onRunBenchmark,
}) => {
  const rollingChartData = useMemo(
    () =>
      rollingWindows.map((w) => ({
        win: `#${w.windowId}`,
        edgeMs: w.edgeLatencyMs,
        cloudMs: w.networkMode === 'disconnected' ? null : w.cloudLatencyMs,
        rawBytes: w.rawBytes,
        edgeBytes: w.edgeBytes,
      })),
    [rollingWindows]
  );

  const iterData = useMemo(() => {
    if (!report) return [];
    return report.samples.map((s) => ({
      run: s.iteration,
      edge: Number(s.edgeComputeMs.toFixed(3)),
      cloudCompute: Number(s.cloudComputeMs.toFixed(2)),
      network: Number(s.networkDelayMs.toFixed(2)),
      cloudE2E: Number(s.cloudEndToEndMs.toFixed(2)),
    }));
  }, [report]);

  const breakdownData = useMemo(() => {
    if (!report) return [];
    return [
      { metric: 'Edge Compute (measured)', ms: Number(report.edgeStats.mean.toFixed(2)) },
      { metric: 'Cloud Compute (sim)', ms: Number(report.cloudComputeStats.mean.toFixed(2)) },
      { metric: 'Network RTT (sim)', ms: Number(report.networkStats.mean.toFixed(2)) },
      { metric: 'Cloud End-to-End (sim)', ms: Number(report.cloudEndToEndStats.mean.toFixed(2)) },
    ];
  }, [report]);

  return (
    <div className="space-y-6">
      {/* Live Rolling Telemetry (Last 20 Windows) */}
      <section className="rounded-lg border border-[#313b61] bg-[#222946] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[16px] font-semibold text-[#f1f5f9]">
              Live Rolling Telemetry (Last 20 Windows)
            </h2>
            <p className="text-[12.5px] text-[#9aa6c4] mt-0.5">
              Real-time Edge latency, modeled Cloud RTT, and Raw Cloud vs. Edge Feature payload bytes
              as each window arrives.
            </p>
          </div>
          <button
            type="button"
            disabled={!isConnected}
            onClick={onToggleStream}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md border border-[#313b61] bg-[#283052] text-[#f1f5f9] text-[13px] font-semibold disabled:opacity-40 hover:border-[#38bdf8] transition-colors whitespace-nowrap cursor-pointer"
          >
            {isStreaming ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {isStreaming ? 'Pause Stream' : 'Start Stream'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <KpiMetric
            label="Windows Processed"
            value={liveStats.windowsProcessed.toLocaleString()}
            subtext={`Network: ${networkMode}`}
            tone="accent"
          />
          <KpiMetric
            label="Avg Edge Latency"
            value={liveStats.avgEdgeLatencyMs.toFixed(2)}
            unit="ms"
            subtext="Measured per window"
            tone="accent"
          />
          <KpiMetric
            label="Raw Cloud vs Edge Bytes"
            value={`${liveStats.totalRawBytes.toLocaleString()} / ${liveStats.totalEdgeBytes.toLocaleString()}`}
            unit="B"
            subtext={`Last ${liveStats.lastRawBytes} B → ${liveStats.lastEdgeBytes} B`}
          />
          <KpiMetric
            label="Bandwidth Reduction"
            value={liveStats.bandwidthReductionPct.toFixed(1)}
            unit="%"
            subtext="Real serialized JSON ratio"
            tone="nominal"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-md bg-[#131728] border border-[#313b61] p-3">
            <div className="text-[12.5px] font-medium text-[#cbd5e1] mb-2">
              Rolling Edge vs Cloud Latency (ms)
            </div>
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={rollingChartData} margin={{ top: 8, right: 12, left: 0, bottom: 8 }}>
                  <CartesianGrid stroke="#252e4f" strokeDasharray="3 3" />
                  <XAxis dataKey="win" stroke="#8d9ab8" tick={{ fill: '#8d9ab8', fontSize: 10.5, fontFamily: 'IBM Plex Mono' }} />
                  <YAxis stroke="#8d9ab8" tick={{ fill: '#8d9ab8', fontSize: 10.5, fontFamily: 'IBM Plex Mono' }} width={44} />
                  <Tooltip contentStyle={{ backgroundColor: '#161a2e', borderColor: '#313b61', fontSize: '12px', fontFamily: 'IBM Plex Mono' }} />
                  <Legend wrapperStyle={{ fontSize: '11.5px' }} />
                  <Line type="monotone" dataKey="edgeMs" name="Edge (ms)" stroke="#38bdf8" strokeWidth={2} dot={{ r: 2 }} isAnimationActive={false} />
                  <Line type="monotone" dataKey="cloudMs" name="Cloud RTT (ms)" stroke="#f59e0b" strokeWidth={2} dot={{ r: 2 }} connectNulls={false} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-md bg-[#131728] border border-[#313b61] p-3">
            <div className="text-[12.5px] font-medium text-[#cbd5e1] mb-2">
              Rolling Raw Cloud vs Edge Feature Bytes
            </div>
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={rollingChartData} margin={{ top: 8, right: 12, left: 0, bottom: 8 }}>
                  <CartesianGrid stroke="#252e4f" strokeDasharray="3 3" />
                  <XAxis dataKey="win" stroke="#8d9ab8" tick={{ fill: '#8d9ab8', fontSize: 10.5, fontFamily: 'IBM Plex Mono' }} />
                  <YAxis stroke="#8d9ab8" tick={{ fill: '#8d9ab8', fontSize: 10.5, fontFamily: 'IBM Plex Mono' }} width={44} />
                  <Tooltip contentStyle={{ backgroundColor: '#161a2e', borderColor: '#313b61', fontSize: '12px', fontFamily: 'IBM Plex Mono' }} />
                  <Legend wrapperStyle={{ fontSize: '11.5px' }} />
                  <Bar dataKey="rawBytes" name="Raw Cloud (B)" fill="#f43f5e" radius={[2, 2, 0, 0]} isAnimationActive={false} />
                  <Bar dataKey="edgeBytes" name="Edge Feature (B)" fill="#38bdf8" radius={[2, 2, 0, 0]} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Benchmark Controls */}
        <section className="xl:col-span-4 rounded-lg border border-[#313b61] bg-[#222946] p-5 space-y-4">
          <div>
            <h2 className="text-[16px] font-semibold text-[#f1f5f9]">
              Batch Edge vs Simulated Cloud Experiment
            </h2>
            <p className="text-[12.5px] text-[#9aa6c4] mt-0.5">
              Edge compute time is measured locally. Network RTT and cloud delay are explicitly
              simulated.
            </p>
          </div>

          <div className="space-y-3">
            <div>
              <label htmlFor="bm-cond" className="block text-[12px] font-medium text-[#cbd5e1] mb-1.5">
                Bearing Condition
              </label>
              <select
                id="bm-cond"
                value={config.condition}
                onChange={(e) =>
                  onChangeConfig({ ...config, condition: e.target.value as BearingCondition })
                }
                className="w-full rounded-md border border-[#313b61] bg-[#131728] px-3 py-2 text-[13px] text-[#f1f5f9]"
              >
                {BEARING_CONDITIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="bm-reps" className="block text-[12px] font-medium text-[#cbd5e1] mb-1">
                  Repetitions
                </label>
                <input
                  id="bm-reps"
                  type="number"
                  min={10}
                  max={100}
                  value={config.repetitions}
                  onChange={(e) =>
                    onChangeConfig({
                      ...config,
                      repetitions: Math.max(10, Math.min(100, Number(e.target.value) || 30)),
                    })
                  }
                  className="w-full rounded-md border border-[#313b61] bg-[#131728] px-3 py-2 text-[13px] font-mono tabular-nums text-[#f1f5f9]"
                />
              </div>
              <div>
                <label htmlFor="bm-rate" className="block text-[12px] font-medium text-[#cbd5e1] mb-1">
                  Feature Rate / s
                </label>
                <input
                  id="bm-rate"
                  type="number"
                  min={1}
                  max={50}
                  value={config.payloadRecordsPerSec}
                  onChange={(e) =>
                    onChangeConfig({
                      ...config,
                      payloadRecordsPerSec: Math.max(1, Math.min(50, Number(e.target.value) || 10)),
                    })
                  }
                  className="w-full rounded-md border border-[#313b61] bg-[#131728] px-3 py-2 text-[13px] font-mono tabular-nums text-[#f1f5f9]"
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-[12px] mb-1">
                <label htmlFor="bm-lat" className="font-medium text-[#cbd5e1]">
                  One-Way Latency (Sim)
                </label>
                <span className="font-mono tabular-nums text-[#38bdf8]">
                  {config.simulatedLatencyMs} ms
                </span>
              </div>
              <input
                id="bm-lat"
                type="range"
                min={5}
                max={250}
                step={5}
                value={config.simulatedLatencyMs}
                onChange={(e) =>
                  onChangeConfig({ ...config, simulatedLatencyMs: Number(e.target.value) })
                }
                className="w-full accent-[#38bdf8]"
              />
            </div>

            <div>
              <div className="flex justify-between text-[12px] mb-1">
                <label htmlFor="bm-jit" className="font-medium text-[#cbd5e1]">
                  Latency Variation (Jitter)
                </label>
                <span className="font-mono tabular-nums text-[#38bdf8]">
                  ±{config.latencyJitterMs} ms
                </span>
              </div>
              <input
                id="bm-jit"
                type="range"
                min={0}
                max={60}
                step={2}
                value={config.latencyJitterMs}
                onChange={(e) =>
                  onChangeConfig({ ...config, latencyJitterMs: Number(e.target.value) })
                }
                className="w-full accent-[#38bdf8]"
              />
            </div>

            <div>
              <div className="flex justify-between text-[12px] mb-1">
                <label htmlFor="bm-cloud" className="font-medium text-[#cbd5e1]">
                  Cloud Processing Delay
                </label>
                <span className="font-mono tabular-nums text-[#38bdf8]">
                  {config.cloudProcessingDelayMs} ms
                </span>
              </div>
              <input
                id="bm-cloud"
                type="range"
                min={2}
                max={80}
                step={2}
                value={config.cloudProcessingDelayMs}
                onChange={(e) =>
                  onChangeConfig({ ...config, cloudProcessingDelayMs: Number(e.target.value) })
                }
                className="w-full accent-[#38bdf8]"
              />
            </div>

            <div>
              <div className="flex justify-between text-[12px] mb-1">
                <label htmlFor="bm-loss" className="font-medium text-[#cbd5e1]">
                  Simulated Packet Loss
                </label>
                <span className="font-mono tabular-nums text-[#fbbf24]">
                  {config.packetLossPct}%
                </span>
              </div>
              <input
                id="bm-loss"
                type="range"
                min={0}
                max={20}
                step={1}
                value={config.packetLossPct}
                onChange={(e) =>
                  onChangeConfig({ ...config, packetLossPct: Number(e.target.value) })
                }
                className="w-full accent-[#f59e0b]"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={onRunBenchmark}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-[#38bdf8] text-[#0c1220] text-[13px] font-semibold hover:bg-[#7dd3fc] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Play className="h-4 w-4" />
            Run Benchmark ({config.repetitions} Iterations)
          </button>
        </section>

        {/* Results */}
        <div className="xl:col-span-8 space-y-6">
          {report ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                <KpiMetric
                  label="Edge Compute (Mean)"
                  value={report.edgeStats.mean.toFixed(2)}
                  unit="ms"
                  subtext="Measured locally"
                  tone="accent"
                />
                <KpiMetric
                  label="Cloud Compute (Sim)"
                  value={report.cloudComputeStats.mean.toFixed(1)}
                  unit="ms"
                  subtext="Simulated compute"
                />
                <KpiMetric
                  label="Network RTT (Sim)"
                  value={report.networkStats.mean.toFixed(1)}
                  unit="ms"
                  subtext={`Dropped ${report.droppedCount}/${report.samples.length}`}
                  tone={report.droppedCount > 0 ? 'warning' : 'default'}
                />
                <KpiMetric
                  label="Bandwidth Savings"
                  value={report.bandwidth.savingsPercent.toFixed(2)}
                  unit="%"
                  subtext={`${report.bandwidth.compressionRatio.toFixed(1)}x reduction`}
                  tone="nominal"
                />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <section className="rounded-lg border border-[#313b61] bg-[#222946] p-5">
                  <h3 className="text-[15px] font-semibold text-[#f1f5f9]">
                    Latency Across {report.samples.length} Repeated Runs
                  </h3>
                  <p className="text-[12px] text-[#9aa6c4] mt-0.5 mb-3">
                    Note: Edge compute and Cloud end-to-end RTT are distinct measurement categories.
                  </p>
                  <div className="h-[250px] w-full rounded-md bg-[#131728] border border-[#313b61] p-2">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={iterData} margin={{ top: 8, right: 10, left: 0, bottom: 8 }}>
                        <CartesianGrid stroke="#252e4f" strokeDasharray="3 3" />
                        <XAxis dataKey="run" stroke="#8d9ab8" tick={{ fill: '#8d9ab8', fontSize: 11, fontFamily: 'IBM Plex Mono' }} />
                        <YAxis stroke="#8d9ab8" tick={{ fill: '#8d9ab8', fontSize: 11, fontFamily: 'IBM Plex Mono' }} width={46} />
                        <Tooltip contentStyle={{ backgroundColor: '#161a2e', borderColor: '#313b61', fontSize: '12px', fontFamily: 'IBM Plex Mono' }} />
                        <Legend wrapperStyle={{ fontSize: '11.5px' }} />
                        <Line type="monotone" dataKey="edge" name="Edge (ms)" stroke="#38bdf8" strokeWidth={1.8} dot={false} isAnimationActive={false} />
                        <Line type="monotone" dataKey="cloudE2E" name="Cloud E2E (ms)" stroke="#f59e0b" strokeWidth={1.8} dot={false} isAnimationActive={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </section>

                <section className="rounded-lg border border-[#313b61] bg-[#222946] p-5">
                  <h3 className="text-[15px] font-semibold text-[#f1f5f9]">
                    Mean Latency Component Breakdown
                  </h3>
                  <p className="text-[12px] text-[#9aa6c4] mt-0.5 mb-3">
                    CPU est. {report.systemCpuPct.toFixed(1)}% · Heap {report.systemMemoryMb.toFixed(1)} MB
                  </p>
                  <div className="h-[250px] w-full rounded-md bg-[#131728] border border-[#313b61] p-2">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={breakdownData} layout="vertical" margin={{ top: 8, right: 18, left: 10, bottom: 8 }}>
                        <CartesianGrid stroke="#252e4f" strokeDasharray="3 3" />
                        <XAxis type="number" stroke="#8d9ab8" tick={{ fill: '#8d9ab8', fontSize: 11, fontFamily: 'IBM Plex Mono' }} />
                        <YAxis type="category" dataKey="metric" stroke="#8d9ab8" tick={{ fill: '#cbd5e1', fontSize: 10.5 }} width={132} />
                        <Tooltip contentStyle={{ backgroundColor: '#161a2e', borderColor: '#313b61', fontSize: '12px', fontFamily: 'IBM Plex Mono' }} />
                        <Bar dataKey="ms" name="Mean (ms)" fill="#38bdf8" radius={[0, 4, 4, 0]} isAnimationActive={false} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </section>
              </div>

              {/* Statistical Summary Table */}
              <section className="rounded-lg border border-[#313b61] bg-[#222946] p-5">
                <h3 className="text-[15px] font-semibold text-[#f1f5f9] mb-3">
                  Statistical Summary (ms)
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-[12.5px]">
                    <thead>
                      <tr className="border-b border-[#313b61] text-[#9aa6c4] text-left">
                        <th className="py-2 font-medium">Measurement Category</th>
                        <th className="py-2 text-right font-medium">Mean</th>
                        <th className="py-2 text-right font-medium">Median</th>
                        <th className="py-2 text-right font-medium">Std Dev</th>
                        <th className="py-2 text-right font-medium">Min</th>
                        <th className="py-2 text-right font-medium">Max</th>
                        <th className="py-2 text-right font-medium">P95</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#313b61] font-mono tabular-nums">
                      {[
                        ['Edge Compute Time (measured)', report.edgeStats],
                        ['Cloud Compute Time (simulated)', report.cloudComputeStats],
                        ['Network Transmission RTT (simulated)', report.networkStats],
                        ['Cloud End-to-End Response (delivered)', report.cloudEndToEndStats],
                      ].map(([label, st]) => {
                        const s = st as BenchmarkReport['edgeStats'];
                        return (
                          <tr key={label as string}>
                            <td className="py-2.5 pr-3 font-sans text-[#e8edf5] whitespace-nowrap">{label as string}</td>
                            <td className="py-2.5 text-right text-[#f1f5f9]">{s.mean.toFixed(2)}</td>
                            <td className="py-2.5 text-right text-[#f1f5f9]">{s.median.toFixed(2)}</td>
                            <td className="py-2.5 text-right text-[#9aa6c4]">{s.std.toFixed(2)}</td>
                            <td className="py-2.5 text-right text-[#34d399]">{s.min.toFixed(2)}</td>
                            <td className="py-2.5 text-right text-[#fbbf24]">{s.max.toFixed(2)}</td>
                            <td className="py-2.5 text-right text-[#38bdf8]">{s.p95.toFixed(2)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Explicit Bandwidth Analysis Table */}
              <section className="rounded-lg border border-[#313b61] bg-[#222946] p-5 space-y-3">
                <h3 className="text-[15px] font-semibold text-[#f1f5f9]">
                  Network Resource Analysis (20,000 Hz · 16-bit · 1 ch)
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-[12.5px]">
                    <thead>
                      <tr className="border-b border-[#313b61] text-[#9aa6c4] text-left">
                        <th className="py-2 font-medium">Transmission Path</th>
                        <th className="py-2 text-right font-medium">bps</th>
                        <th className="py-2 text-right font-medium">Bytes/s</th>
                        <th className="py-2 text-right font-medium">KB/s</th>
                        <th className="py-2 text-right font-medium">MB/hour</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#313b61] font-mono tabular-nums">
                      <tr>
                        <td className="py-2.5 font-sans text-[#e8edf5]">Continuous Raw Vibration</td>
                        <td className="py-2.5 text-right text-[#f1f5f9]">{report.bandwidth.rawBitsPerSec.toLocaleString()}</td>
                        <td className="py-2.5 text-right text-[#f1f5f9]">{report.bandwidth.rawBytesPerSec.toLocaleString()}</td>
                        <td className="py-2.5 text-right text-[#f1f5f9]">{report.bandwidth.rawKBPerSec.toFixed(2)}</td>
                        <td className="py-2.5 text-right text-[#fb7185]">{report.bandwidth.rawMBPerHour.toFixed(2)}</td>
                      </tr>
                      <tr>
                        <td className="py-2.5 font-sans text-[#e8edf5]">
                          Edge Features ({report.bandwidth.recordsPerSec} rec/s, {report.bandwidth.rawPayloadBytesPerRecord}+{report.bandwidth.mqttOverheadBytesPerPacket} B)
                        </td>
                        <td className="py-2.5 text-right text-[#34d399]">{report.bandwidth.processedBitsPerSec.toLocaleString()}</td>
                        <td className="py-2.5 text-right text-[#34d399]">{report.bandwidth.processedBytesPerSec.toLocaleString()}</td>
                        <td className="py-2.5 text-right text-[#34d399]">{report.bandwidth.processedKBPerSec.toFixed(2)}</td>
                        <td className="py-2.5 text-right text-[#34d399]">{report.bandwidth.processedMBPerHour.toFixed(2)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <ul className="text-[12px] text-[#9aa6c4] space-y-1 pt-1 list-disc list-inside">
                  {report.bandwidth.assumptions.map((a, i) => (
                    <li key={i}>{a}</li>
                  ))}
                </ul>
              </section>
            </>
          ) : (
            <div className="rounded-lg border border-dashed border-[#313b61] bg-[#222946] p-12 text-center text-[#9aa6c4]">
              Configure latency parameters and click Run Benchmark to measure edge compute times
              against simulated cloud round-trip delays.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
