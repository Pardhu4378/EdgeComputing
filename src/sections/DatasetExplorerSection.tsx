import React, { useMemo } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, Play } from 'lucide-react';
import { BEARING_CONDITIONS } from '../engine/signalGenerator';
import { downsampleForChart } from '../engine/signalProcessing';
import { downloadTextFile, rowsToCsv } from '../engine/format';
import type {
  BearingCondition,
  DatasetRecord,
  ExtractedFeatures,
  GeneratedSignal,
  SignalConfig,
} from '../engine/types';

interface DatasetExplorerSectionProps {
  config: SignalConfig;
  signal: GeneratedSignal;
  features: ExtractedFeatures;
  records: DatasetRecord[];
  onChangeConfig: (next: SignalConfig) => void;
  onGenerate: () => void;
}

export const DatasetExplorerSection: React.FC<DatasetExplorerSectionProps> = ({
  config,
  signal,
  features,
  records,
  onChangeConfig,
  onGenerate,
}) => {
  const chartData = useMemo(() => {
    const pts = downsampleForChart(signal.time, signal.amplitude, 700);
    return pts.map((p) => ({
      ms: Number((p.x * 1000).toFixed(3)),
      g: Number(p.y.toFixed(4)),
    }));
  }, [signal]);

  const handleDownloadSignalCsv = () => {
    const rows = signal.time.map((t, i) => ({
      sample_index: i,
      time_s: t.toFixed(6),
      amplitude_g: signal.amplitude[i].toFixed(6),
      condition: signal.config.condition,
      sampling_rate_hz: signal.config.samplingRate,
      seed: signal.config.seed,
    }));
    downloadTextFile(
      `vibration_${signal.config.condition.toLowerCase().replace(/\s+/g, '_')}_seed${signal.config.seed}.csv`,
      rowsToCsv(rows),
      'text/csv'
    );
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Parameter Controls */}
        <section className="xl:col-span-4 rounded-lg border border-[#313b61] bg-[#222946] p-5 space-y-4">
          <div>
            <h2 className="text-[16px] font-semibold text-[#f1f5f9]">
              Synthetic Dataset Generator
            </h2>
            <p className="text-[12.5px] text-[#9aa6c4] mt-0.5">
              CWRU-inspired seeded waveform model. Not measured hardware data.
            </p>
          </div>

          <div className="space-y-3.5">
            <div>
              <label htmlFor="ds-condition" className="block text-[12px] font-medium text-[#cbd5e1] mb-1.5">
                Bearing Condition
              </label>
              <select
                id="ds-condition"
                value={config.condition}
                onChange={(e) =>
                  onChangeConfig({ ...config, condition: e.target.value as BearingCondition })
                }
                className="w-full rounded-md border border-[#313b61] bg-[#131728] px-3 py-2 text-[13.5px] text-[#f1f5f9] focus:border-[#38bdf8] focus:outline-none"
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
                <label htmlFor="ds-fs" className="block text-[12px] font-medium text-[#cbd5e1] mb-1.5">
                  Sampling Rate (Hz)
                </label>
                <select
                  id="ds-fs"
                  value={config.samplingRate}
                  onChange={(e) =>
                    onChangeConfig({ ...config, samplingRate: Number(e.target.value) })
                  }
                  className="w-full rounded-md border border-[#313b61] bg-[#131728] px-3 py-2 text-[13px] font-mono tabular-nums text-[#f1f5f9] focus:border-[#38bdf8] focus:outline-none"
                >
                  {[4096, 8000, 12000, 20000, 25600].map((fs) => (
                    <option key={fs} value={fs}>
                      {fs.toLocaleString()} Hz
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="ds-seed" className="block text-[12px] font-medium text-[#cbd5e1] mb-1.5">
                  Random Seed
                </label>
                <input
                  id="ds-seed"
                  type="number"
                  min={0}
                  max={999999}
                  value={config.seed}
                  onChange={(e) =>
                    onChangeConfig({ ...config, seed: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className="w-full rounded-md border border-[#313b61] bg-[#131728] px-3 py-2 text-[13px] font-mono tabular-nums text-[#f1f5f9] focus:border-[#38bdf8] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-[12px] mb-1">
                <label htmlFor="ds-duration" className="font-medium text-[#cbd5e1]">
                  Signal Duration
                </label>
                <span className="font-mono tabular-nums text-[#38bdf8]">
                  {config.duration.toFixed(2)} s ({Math.round(config.samplingRate * config.duration)} pts)
                </span>
              </div>
              <input
                id="ds-duration"
                type="range"
                min={0.1}
                max={0.6}
                step={0.05}
                value={config.duration}
                onChange={(e) =>
                  onChangeConfig({ ...config, duration: Number(e.target.value) })
                }
                className="w-full accent-[#38bdf8]"
              />
            </div>

            <div>
              <div className="flex justify-between text-[12px] mb-1">
                <label htmlFor="ds-noise" className="font-medium text-[#cbd5e1]">
                  Noise Std Dev
                </label>
                <span className="font-mono tabular-nums text-[#38bdf8]">
                  {config.noiseLevel.toFixed(2)} g
                </span>
              </div>
              <input
                id="ds-noise"
                type="range"
                min={0.01}
                max={0.35}
                step={0.01}
                value={config.noiseLevel}
                onChange={(e) =>
                  onChangeConfig({ ...config, noiseLevel: Number(e.target.value) })
                }
                className="w-full accent-[#38bdf8]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex justify-between text-[12px] mb-1">
                  <label htmlFor="ds-rpm" className="font-medium text-[#cbd5e1]">
                    Shaft RPM
                  </label>
                  <span className="font-mono tabular-nums text-[#9aa6c4]">{config.shaftRpm}</span>
                </div>
                <input
                  id="ds-rpm"
                  type="range"
                  min={900}
                  max={3000}
                  step={50}
                  value={config.shaftRpm}
                  onChange={(e) =>
                    onChangeConfig({ ...config, shaftRpm: Number(e.target.value) })
                  }
                  className="w-full accent-[#38bdf8]"
                />
              </div>
              <div>
                <div className="flex justify-between text-[12px] mb-1">
                  <label htmlFor="ds-sev" className="font-medium text-[#cbd5e1]">
                    Severity
                  </label>
                  <span className="font-mono tabular-nums text-[#9aa6c4]">
                    {config.severity.toFixed(2)}x
                  </span>
                </div>
                <input
                  id="ds-sev"
                  type="range"
                  min={0.5}
                  max={1.5}
                  step={0.05}
                  value={config.severity}
                  onChange={(e) =>
                    onChangeConfig({ ...config, severity: Number(e.target.value) })
                  }
                  className="w-full accent-[#38bdf8]"
                />
              </div>
            </div>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={onGenerate}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-[#38bdf8] text-[#0c1220] text-[13px] font-semibold hover:bg-[#7dd3fc] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Play className="h-4 w-4" />
              Generate Dataset
            </button>
            <button
              type="button"
              onClick={handleDownloadSignalCsv}
              className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-md border border-[#313b61] bg-[#1a1f36] text-[#e8edf5] text-[13px] font-medium hover:border-[#38bdf8]/60 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Download className="h-4 w-4" />
              CSV
            </button>
          </div>
        </section>

        {/* Waveform & Statistics */}
        <section className="xl:col-span-8 space-y-6">
          <div className="rounded-lg border border-[#313b61] bg-[#222946] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h3 className="text-[15.5px] font-semibold text-[#f1f5f9]">
                  Time-Domain Vibration Waveform · {signal.config.condition}
                </h3>
                <p className="text-[12px] font-mono tabular-nums text-[#9aa6c4] mt-0.5">
                  fr={signal.characteristicFreqs.fr.toFixed(1)} Hz · BPFI=
                  {signal.characteristicFreqs.bpfi.toFixed(1)} Hz · BPFO=
                  {signal.characteristicFreqs.bpfo.toFixed(1)} Hz
                </p>
              </div>
              <span className="text-[12px] font-mono tabular-nums text-[#9aa6c4]">
                {signal.amplitude.length.toLocaleString()} samples
              </span>
            </div>

            <div className="h-[310px] w-full rounded-md bg-[#131728] border border-[#313b61] p-2">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 10 }}>
                  <CartesianGrid stroke="#252e4f" strokeDasharray="3 3" />
                  <XAxis
                    dataKey="ms"
                    type="number"
                    domain={['dataMin', 'dataMax']}
                    tickCount={7}
                    tickFormatter={(v) => `${Math.round(Number(v))}`}
                    stroke="#8d9ab8"
                    tick={{ fill: '#8d9ab8', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                    label={{ value: 'Time (ms)', position: 'insideBottom', offset: -6, fill: '#9aa6c4', fontSize: 11 }}
                  />
                  <YAxis
                    stroke="#8d9ab8"
                    tick={{ fill: '#8d9ab8', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                    width={54}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#161a2e',
                      borderColor: '#313b61',
                      color: '#f1f5f9',
                      fontSize: '12px',
                      fontFamily: 'IBM Plex Mono',
                    }}
                    formatter={(value: unknown) => [`${Number(value).toFixed(4)} g`, 'Accel']}
                    labelFormatter={(label) => `t = ${label} ms`}
                  />
                  <Line
                    type="monotone"
                    dataKey="g"
                    stroke="#38bdf8"
                    strokeWidth={1.35}
                    dot={false}
                    isAnimationActive={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* Instant statistics row */}
            <div className="mt-4 grid grid-cols-2 sm:grid-cols-5 gap-3 text-[12px]">
              {[
                ['Mean', `${features.timeDomain.mean.toFixed(4)} g`],
                ['Std Dev', `${features.timeDomain.std.toFixed(4)} g`],
                ['RMS', `${features.timeDomain.rms.toFixed(4)} g`],
                ['Pearson Kurt', features.timeDomain.pearsonKurtosis.toFixed(3)],
                ['Crest Factor', features.timeDomain.crestFactor.toFixed(3)],
              ].map(([k, v]) => (
                <div key={k} className="rounded-md bg-[#131728] border border-[#313b61] px-3 py-2">
                  <div className="text-[#8d9ab8]">{k}</div>
                  <div className="mt-0.5 font-mono tabular-nums font-semibold text-[#f1f5f9]">
                    {v}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Generated Dataset Records */}
          <div className="rounded-lg border border-[#313b61] bg-[#222946] p-5">
            <h3 className="text-[15.5px] font-semibold text-[#f1f5f9]">
              Generated Dataset History
            </h3>
            <p className="text-[12.5px] text-[#9aa6c4] mt-0.5 mb-3">
              Every generated waveform is logged with its exact seed and summary statistics.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-[12.5px]">
                <thead>
                  <tr className="border-b border-[#313b61] text-[#9aa6c4] text-left">
                    <th className="py-2 pr-3 font-medium">Condition</th>
                    <th className="py-2 px-2 font-medium text-right">Fs (Hz)</th>
                    <th className="py-2 px-2 font-medium text-right">Seed</th>
                    <th className="py-2 px-2 font-medium text-right">RMS (g)</th>
                    <th className="py-2 px-2 font-medium text-right">Kurt (P)</th>
                    <th className="py-2 px-2 font-medium text-right">Crest</th>
                    <th className="py-2 pl-2 font-medium text-right">Dom Hz</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#313b61]/70 font-mono tabular-nums">
                  {records.map((r) => (
                    <tr key={r.id} className="hover:bg-[#1a1f36]/60">
                      <td className="py-2 pr-3 font-sans text-[#e8edf5] whitespace-nowrap">{r.condition}</td>
                      <td className="py-2 px-2 text-right text-[#cbd5e1]">{r.samplingRate.toLocaleString()}</td>
                      <td className="py-2 px-2 text-right text-[#9aa6c4]">{r.seed}</td>
                      <td className="py-2 px-2 text-right text-[#f1f5f9]">{r.rms.toFixed(4)}</td>
                      <td className="py-2 px-2 text-right text-[#f1f5f9]">{r.pearsonKurtosis.toFixed(2)}</td>
                      <td className="py-2 px-2 text-right text-[#f1f5f9]">{r.crestFactor.toFixed(2)}</td>
                      <td className="py-2 pl-2 text-right text-[#38bdf8]">{r.dominantFreq.toFixed(1)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
