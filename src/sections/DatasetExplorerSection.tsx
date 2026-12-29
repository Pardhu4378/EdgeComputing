import React, { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, Download, RefreshCw } from 'lucide-react';
import { ALL_FAULT_CLASSES, generateFourClassWindow } from '../engine/signalGenerator';
import { downsampleForChart, extractFeatures } from '../engine/signalProcessing';
import { conditionColor, downloadTextFile, rowsToCsv } from '../engine/format';
import type {
  DatasetRecord,
  PredictedFaultClass,
  SignalConfig,
} from '../engine/types';

interface DatasetExplorerSectionProps {
  config: SignalConfig;
  selectedClass: PredictedFaultClass;
  records: DatasetRecord[];
  onChangeConfig: (next: SignalConfig) => void;
  onSelectClass: (cls: PredictedFaultClass) => void;
  onSendToProcessing: (cls: PredictedFaultClass, noiseLevel: number, shaftRpm: number, severity: number) => void;
}

const CLASS_META: Record<
  PredictedFaultClass,
  { shortLabel: string; faultFreq: string; summary: string }
> = {
  Normal: {
    shortLabel: 'Normal',
    faultFreq: '1× fr (shaft)',
    summary: 'Healthy drive-end bearing baseline dominated by rotational harmonics and low Gaussian noise.',
  },
  'Inner Race Fault': {
    shortLabel: 'Inner-race',
    faultFreq: 'BPFI ≈ 5.415×fr',
    summary: 'High-frequency resonance impulses modulated by shaft load zone rotation (sharp kurtosis spikes).',
  },
  'Outer Race Fault': {
    shortLabel: 'Outer-race',
    faultFreq: 'BPFO ≈ 3.585×fr',
    summary: 'Periodic stationary outer-race impacts with elevated RMS and resonance-band energy.',
  },
  'Rolling Element Fault': {
    shortLabel: 'Rolling-element',
    faultFreq: 'BSF ≈ 2.357×fr',
    summary: 'Ball-spin spall impacts modulated at cage frequency (FTF) with mid-band (~1.3 kHz) energy.',
  },
};

export const DatasetExplorerSection: React.FC<DatasetExplorerSectionProps> = ({
  config,
  selectedClass,
  records,
  onChangeConfig,
  onSelectClass,
  onSendToProcessing,
}) => {
  const [previewSeed, setPreviewSeed] = useState<number>(config.seed);

  // Immediately generate a live 12 kHz, 1024-sample preview window when class or params change
  const previewSignal = useMemo(
    () =>
      generateFourClassWindow(
        selectedClass,
        1024,
        12000,
        previewSeed,
        config.noiseLevel,
        config.shaftRpm,
        config.severity,
        'synthetic-cwru-inspired'
      ),
    [selectedClass, previewSeed, config.noiseLevel, config.shaftRpm, config.severity]
  );

  const { features: previewFeatures } = useMemo(
    () => extractFeatures(previewSignal),
    [previewSignal]
  );

  const chartData = useMemo(() => {
    const pts = downsampleForChart(previewSignal.time, previewSignal.amplitude, 512);
    return pts.map((p) => ({
      ms: Number((p.x * 1000).toFixed(2)),
      g: Number(p.y.toFixed(4)),
    }));
  }, [previewSignal]);

  const cc = conditionColor(selectedClass);

  const handleDownloadSignalCsv = () => {
    const rows = previewSignal.time.map((t, i) => ({
      sample_index: i,
      time_s: t.toFixed(6),
      amplitude_g: previewSignal.amplitude[i].toFixed(6),
      fault_class: selectedClass,
      sampling_rate_hz: 12000,
      window_size: 1024,
      seed: previewSeed,
    }));
    downloadTextFile(
      `cwru_preview_${selectedClass.toLowerCase().replace(/\s+/g, '_')}_1024.csv`,
      rowsToCsv(rows),
      'text/csv'
    );
  };

  return (
    <div className="space-y-6">
      {/* Signal Specifications Strip */}
      <section aria-label="CWRU dataset specifications" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Sampling Rate', value: '12 kHz', sub: '12,000 samples / sec' },
          { label: 'Window Size', value: '1024 samples', sub: '85.33 ms window length' },
          { label: 'Overlap', value: '50%', sub: '512-sample hop stride' },
          { label: 'Source', value: 'CWRU Data Center', sub: 'Representative 12 kHz profile' },
        ].map((spec) => (
          <div
            key={spec.label}
            className="rounded-lg border border-[#313b61] bg-[#222946] p-4"
          >
            <div className="text-[11.5px] font-medium text-[#9aa6c4]">{spec.label}</div>
            <div className="mt-1 text-[18px] font-mono font-bold tabular-nums text-[#f1f5f9]">
              {spec.value}
            </div>
            <div className="mt-0.5 text-[11px] font-mono text-[#38bdf8]">{spec.sub}</div>
          </div>
        ))}
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* 4-Class Switcher & Controls */}
        <section className="xl:col-span-4 rounded-lg border border-[#313b61] bg-[#222946] p-5 space-y-4">
          <div>
            <h2 className="text-[16px] font-semibold text-[#f1f5f9]">
              CWRU 12 kHz Fault Classes
            </h2>
            <p className="text-[12.5px] text-[#9aa6c4] mt-0.5">
              Select a bearing fault class to inspect its live waveform and extracted statistics.
            </p>
          </div>

          <div className="space-y-2" role="radiogroup" aria-label="Bearing fault class">
            {ALL_FAULT_CLASSES.map((cls) => {
              const meta = CLASS_META[cls];
              const clsColor = conditionColor(cls);
              const active = selectedClass === cls;
              return (
                <button
                  key={cls}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onSelectClass(cls)}
                  className={`w-full rounded-md border p-3 text-left transition-colors cursor-pointer ${
                    active
                      ? `${clsColor.bgSoft} ${clsColor.border}`
                      : 'border-[#313b61] bg-[#131728] hover:border-[#38bdf8]/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-[13.5px] font-semibold ${active ? clsColor.text : 'text-[#f1f5f9]'}`}>
                      {meta.shortLabel}
                    </span>
                    <span className="text-[11px] font-mono text-[#9aa6c4]">
                      {meta.faultFreq}
                    </span>
                  </div>
                  <p className="mt-1 text-[11.5px] text-[#9aa6c4] leading-snug">
                    {meta.summary}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Interactive Signal Tuning */}
          <div className="space-y-3 pt-2 border-t border-[#313b61]">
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
                max={0.3}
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
                  min={1200}
                  max={2400}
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
                    {config.severity.toFixed(2)}×
                  </span>
                </div>
                <input
                  id="ds-sev"
                  type="range"
                  min={0.6}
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

          {/* Primary Actions */}
          <div className="space-y-2.5 pt-2">
            <button
              type="button"
              onClick={() =>
                onSendToProcessing(selectedClass, config.noiseLevel, config.shaftRpm, config.severity)
              }
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-[#38bdf8] text-[#0c1220] text-[13px] font-semibold hover:bg-[#7dd3fc] transition-colors whitespace-nowrap cursor-pointer"
            >
              Send Selected Class to Signal Processing
              <ArrowRight className="h-4 w-4" />
            </button>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPreviewSeed((s) => s + 7)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md border border-[#313b61] bg-[#1a1f36] text-[#e8edf5] text-[12.5px] font-medium hover:border-[#38bdf8]/60 transition-colors whitespace-nowrap cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5 text-[#38bdf8]" />
                Resample Window
              </button>
              <button
                type="button"
                onClick={handleDownloadSignalCsv}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md border border-[#313b61] bg-[#1a1f36] text-[#e8edf5] text-[12.5px] font-medium hover:border-[#38bdf8]/60 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                CSV
              </button>
            </div>
          </div>
        </section>

        {/* Live Waveform Preview & Statistics */}
        <section className="xl:col-span-8 space-y-6">
          <div className="rounded-lg border border-[#313b61] bg-[#222946] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h3 className="text-[15.5px] font-semibold text-[#f1f5f9]">
                  Live Waveform Preview ·{' '}
                  <span className={cc.text}>{selectedClass}</span>
                </h3>
                <p className="text-[12px] font-mono tabular-nums text-[#9aa6c4] mt-0.5">
                  fr={previewSignal.characteristicFreqs.fr.toFixed(1)} Hz · BPFI=
                  {previewSignal.characteristicFreqs.bpfi.toFixed(1)} Hz · BPFO=
                  {previewSignal.characteristicFreqs.bpfo.toFixed(1)} Hz · BSF=
                  {(2.357 * previewSignal.characteristicFreqs.fr).toFixed(1)} Hz
                </p>
              </div>
              <span className="text-[12px] font-mono tabular-nums text-[#9aa6c4]">
                1,024 samples · seed {previewSeed}
              </span>
            </div>

            <div className="h-[320px] w-full rounded-md bg-[#131728] border border-[#313b61] p-2">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 10 }}>
                  <CartesianGrid stroke="#252e4f" strokeDasharray="3 3" />
                  <XAxis
                    dataKey="ms"
                    type="number"
                    domain={['dataMin', 'dataMax']}
                    tickCount={7}
                    tickFormatter={(v) => `${Number(v).toFixed(0)}`}
                    stroke="#8d9ab8"
                    tick={{ fill: '#8d9ab8', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                    label={{ value: 'Time (ms)', position: 'insideBottom', offset: -6, fill: '#9aa6c4', fontSize: 11 }}
                  />
                  <YAxis
                    stroke="#8d9ab8"
                    tick={{ fill: '#8d9ab8', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                    width={52}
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
                    stroke={cc.hex}
                    strokeWidth={1.45}
                    dot={false}
                    isAnimationActive={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* Real computed window stats */}
            <div className="mt-4 grid grid-cols-2 sm:grid-cols-5 gap-3 text-[12px]">
              {[
                ['RMS', `${previewFeatures.timeDomain.rms.toFixed(4)} g`],
                ['Variance', `${previewFeatures.timeDomain.variance.toFixed(5)} g²`],
                ['Peak |x|', `${previewFeatures.timeDomain.peakAbs.toFixed(4)} g`],
                ['Kurtosis (P)', previewFeatures.timeDomain.pearsonKurtosis.toFixed(3)],
                ['Crest Factor', previewFeatures.timeDomain.crestFactor.toFixed(3)],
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

          {/* Dataset History Table */}
          <div className="rounded-lg border border-[#313b61] bg-[#222946] p-5">
            <h3 className="text-[15.5px] font-semibold text-[#f1f5f9]">
              Generated Waveform History
            </h3>
            <p className="text-[12.5px] text-[#9aa6c4] mt-0.5 mb-3">
              Representative synthetic waveforms matching CWRU SKF 6205-2RS fault frequencies for in-browser exploration.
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
