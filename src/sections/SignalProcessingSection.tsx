import React, { useMemo } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Pause, Play } from 'lucide-react';
import { conditionColor } from '../engine/format';
import { KpiMetric } from '../components/KpiMetric';
import type {
  ClassifierType,
  EvaluationMetrics,
  ExtractedFeatures,
  FilterMode,
  FrequencySpectrum,
  GeneratedSignal,
  LiveClassificationResult,
  LiveSourceType,
  LiveStreamMetrics,
  PredictedFaultClass,
} from '../engine/types';

export type WindowSizeOption = 256 | 512 | 1024;

interface SignalProcessingSectionProps {
  signal: GeneratedSignal;
  filteredAmplitude: number[];
  filterMode: FilterMode;
  lowCutHz: number;
  highCutHz: number;
  features: ExtractedFeatures;
  spectrum: FrequencySpectrum;
  classifierType: ClassifierType;
  liveClassification: LiveClassificationResult;
  evaluation: EvaluationMetrics | null;
  windowSize: WindowSizeOption;
  selectedFaultClass: PredictedFaultClass;
  liveStats: LiveStreamMetrics;
  isConnected: boolean;
  isStreaming: boolean;
  sourceType: LiveSourceType;
  onChangeWindowSize: (size: WindowSizeOption) => void;
  onChangeFaultClass: (cls: PredictedFaultClass) => void;
  onToggleStream: () => void;
  onChangeFilter: (mode: FilterMode, lowCutHz: number, highCutHz: number) => void;
  onChangeClassifier: (model: ClassifierType) => void;
  onRunEvaluation: () => void;
}

const WINDOW_SIZES: WindowSizeOption[] = [256, 512, 1024];

export const SignalProcessingSection: React.FC<SignalProcessingSectionProps> = ({
  signal,
  filteredAmplitude,
  filterMode,
  lowCutHz,
  highCutHz,
  features,
  spectrum,
  classifierType,
  liveClassification,
  evaluation,
  windowSize,
  selectedFaultClass,
  liveStats,
  isConnected,
  isStreaming,
  sourceType,
  onChangeWindowSize,
  onChangeFaultClass,
  onToggleStream,
  onChangeFilter,
  onChangeClassifier,
  onRunEvaluation,
}) => {
  const waveformData = useMemo(() => {
    const fs = Math.max(100, signal.config.samplingRate);
    const activeRaw = signal.amplitude;
    const step = activeRaw.length > 512 ? 2 : 1;
    const out: { ms: number; raw: number; filtered: number }[] = [];
    for (let i = 0; i < activeRaw.length; i += step) {
      out.push({
        ms: Number(((i / fs) * 1000).toFixed(2)),
        raw: Number(activeRaw[i].toFixed(4)),
        filtered: Number((filteredAmplitude[i] ?? activeRaw[i]).toFixed(4)),
      });
    }
    return out;
  }, [signal.amplitude, signal.config.samplingRate, filteredAmplitude]);

  const fftData = useMemo(() => {
    const maxHz = Math.min(signal.config.samplingRate / 2, 4800);
    const out: { hz: number; mag: number }[] = [];
    for (let i = 0; i < spectrum.frequencies.length; i++) {
      if (spectrum.frequencies[i] <= maxHz) {
        out.push({
          hz: Math.round(spectrum.frequencies[i]),
          mag: Number(spectrum.magnitudes[i].toFixed(4)),
        });
      }
    }
    return out;
  }, [spectrum, signal.config.samplingRate]);

  const cc = conditionColor(liveClassification.predicted);
  const lastBwSavedPct =
    liveStats.lastRawBytes > 0
      ? ((liveStats.lastRawBytes - liveStats.lastEdgeBytes) / liveStats.lastRawBytes) * 100
      : 0;

  const sourceLabel =
    sourceType === 'serial'
      ? 'Hardware Serial'
      : sourceType === 'websocket'
      ? 'WebSocket'
      : 'Demo Fallback';

  return (
    <div className="space-y-6">
      {/* Live Ticking KPI Bar (6 requested metrics) */}
      <section aria-label="Live DSP stream KPIs" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5">
        <KpiMetric
          label="Windows Processed"
          value={liveStats.windowsProcessed.toLocaleString()}
          subtext={isConnected ? (isStreaming ? 'Streaming live' : 'Paused') : 'Disconnected'}
          tone="accent"
        />
        <KpiMetric
          label="Processing Latency"
          value={liveStats.avgEdgeLatencyMs.toFixed(3)}
          unit="ms"
          subtext={`Last ${liveClassification.edgeLatencyMs.toFixed(3)} ms`}
          tone="accent"
        />
        <KpiMetric
          label="Raw Window Size"
          value={liveStats.lastRawBytes.toLocaleString()}
          unit="B"
          subtext={`${windowSize} × 16-bit PCM`}
        />
        <KpiMetric
          label="Extracted Feature Size"
          value={liveStats.lastEdgeBytes.toLocaleString()}
          unit="B"
          subtext="Serialized JSON"
        />
        <KpiMetric
          label="Bandwidth Saved"
          value={lastBwSavedPct.toFixed(1)}
          unit="%"
          subtext={`Avg ${liveStats.bandwidthReductionPct.toFixed(1)}%`}
          tone="nominal"
        />
        <KpiMetric
          label="Predicted Fault Class"
          value={liveClassification.predicted.replace(' Fault', '')}
          subtext={cc.label}
          tone={
            liveClassification.predicted === 'Normal'
              ? 'nominal'
              : liveClassification.predicted === 'Inner Race Fault'
              ? 'critical'
              : 'warning'
          }
        />
      </section>

      {/* Controls Bar */}
      <section className="rounded-lg border border-[#313b61] bg-[#222946] p-4 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={!isConnected}
            onClick={onToggleStream}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#38bdf8] text-[#0c1220] text-[13px] font-semibold disabled:opacity-40 hover:bg-[#7dd3fc] transition-colors whitespace-nowrap cursor-pointer"
          >
            {isStreaming ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {isStreaming ? 'Pause Stream' : 'Start Stream'}
          </button>

          {/* Window Size Selector: 256 / 512 / 1024 */}
          <div className="flex items-center gap-2">
            <span className="text-[12.5px] font-medium text-[#cbd5e1] whitespace-nowrap">
              Window Size
            </span>
            <div className="inline-flex rounded-md border border-[#313b61] bg-[#131728] p-0.5">
              {WINDOW_SIZES.map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => onChangeWindowSize(sz)}
                  className={`px-2.5 py-1 rounded text-[12px] font-mono tabular-nums font-semibold transition-colors cursor-pointer ${
                    windowSize === sz
                      ? 'bg-[#38bdf8]/20 text-[#38bdf8]'
                      : 'text-[#9aa6c4] hover:text-[#f1f5f9]'
                  }`}
                >
                  {sz}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="sp-class" className="text-[12.5px] font-medium text-[#cbd5e1] whitespace-nowrap">
              Loaded Class
            </label>
            <select
              id="sp-class"
              value={selectedFaultClass}
              onChange={(e) => onChangeFaultClass(e.target.value as PredictedFaultClass)}
              className="rounded-md border border-[#313b61] bg-[#131728] px-3 py-1.5 text-[12.5px] text-[#f1f5f9] focus:border-[#38bdf8] focus:outline-none"
            >
              <option value="Normal">Normal</option>
              <option value="Inner Race Fault">Inner-race</option>
              <option value="Outer Race Fault">Outer-race</option>
              <option value="Rolling Element Fault">Rolling-element</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <label htmlFor="sp-filter" className="text-[12.5px] font-medium text-[#cbd5e1] whitespace-nowrap">
              Filter
            </label>
            <select
              id="sp-filter"
              value={filterMode}
              onChange={(e) => onChangeFilter(e.target.value as FilterMode, lowCutHz, highCutHz)}
              className="rounded-md border border-[#313b61] bg-[#131728] px-2.5 py-1.5 text-[12.5px] text-[#f1f5f9] focus:border-[#38bdf8] focus:outline-none"
            >
              <option value="none">None (Raw)</option>
              <option value="bandpass">Bandpass</option>
              <option value="highpass">Highpass</option>
              <option value="lowpass">Lowpass</option>
            </select>
          </div>

          {filterMode !== 'none' && (
            <>
              {(filterMode === 'bandpass' || filterMode === 'highpass') && (
                <input
                  id="sp-low"
                  aria-label="Low cutoff Hz"
                  type="number"
                  min={50}
                  max={3000}
                  step={50}
                  value={lowCutHz}
                  onChange={(e) =>
                    onChangeFilter(filterMode, Math.max(50, Number(e.target.value) || 50), highCutHz)
                  }
                  className="w-18 rounded-md border border-[#313b61] bg-[#131728] px-2 py-1 text-[12px] font-mono tabular-nums text-[#f1f5f9]"
                />
              )}
              {(filterMode === 'bandpass' || filterMode === 'lowpass') && (
                <input
                  id="sp-high"
                  aria-label="High cutoff Hz"
                  type="number"
                  min={300}
                  max={Math.floor(signal.config.samplingRate * 0.44)}
                  step={100}
                  value={highCutHz}
                  onChange={(e) =>
                    onChangeFilter(filterMode, lowCutHz, Math.max(300, Number(e.target.value) || 300))
                  }
                  className="w-18 rounded-md border border-[#313b61] bg-[#131728] px-2 py-1 text-[12px] font-mono tabular-nums text-[#f1f5f9]"
                />
              )}
            </>
          )}

          <select
            id="sp-model"
            aria-label="Classifier model"
            value={classifierType}
            onChange={(e) => onChangeClassifier(e.target.value as ClassifierType)}
            className="rounded-md border border-[#313b61] bg-[#131728] px-2.5 py-1.5 text-[12.5px] text-[#f1f5f9] focus:border-[#38bdf8] focus:outline-none"
          >
            <option value="naive-bayes">Naive Bayes</option>
            <option value="rule-based">Rule-Based</option>
          </select>

          <button
            type="button"
            onClick={onRunEvaluation}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#313b61] bg-[#1a1f36] text-[#e8edf5] text-[12.5px] font-medium hover:border-[#38bdf8] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Play className="h-3.5 w-3.5 text-[#38bdf8]" />
            Evaluate
          </button>
        </div>
      </section>

      {/* Rolling Time-Domain Waveform + FFT Spectrum */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <section className="rounded-lg border border-[#313b61] bg-[#222946] p-5">
          <h3 className="text-[15.5px] font-semibold text-[#f1f5f9]">
            Live Rolling Time-Domain Waveform ({signal.amplitude.length} Samples)
          </h3>
          <p className="text-[12px] text-[#9aa6c4] mt-0.5 mb-3">
            Source: {sourceLabel} · {signal.config.samplingRate.toLocaleString()} Hz · Input: {selectedFaultClass}
          </p>
          <div className="h-[275px] w-full rounded-md bg-[#131728] border border-[#313b61] p-2">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={waveformData} margin={{ top: 8, right: 12, left: 0, bottom: 8 }}>
                <CartesianGrid stroke="#252e4f" strokeDasharray="3 3" />
                <XAxis
                  dataKey="ms"
                  type="number"
                  domain={['dataMin', 'dataMax']}
                  tickCount={7}
                  tickFormatter={(v) => `${Number(v).toFixed(1)}`}
                  stroke="#8d9ab8"
                  tick={{ fill: '#8d9ab8', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                />
                <YAxis stroke="#8d9ab8" tick={{ fill: '#8d9ab8', fontSize: 11, fontFamily: 'IBM Plex Mono' }} width={48} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#161a2e', borderColor: '#313b61', fontSize: '12px', fontFamily: 'IBM Plex Mono' }}
                />
                <Line
                  type="monotone"
                  dataKey="raw"
                  name="Raw (g)"
                  stroke={filterMode === 'none' ? '#38bdf8' : '#64748b'}
                  strokeWidth={filterMode === 'none' ? 1.45 : 1.0}
                  dot={false}
                  isAnimationActive={false}
                />
                {filterMode !== 'none' && (
                  <Line
                    type="monotone"
                    dataKey="filtered"
                    name="Filtered (g)"
                    stroke="#10b981"
                    strokeWidth={1.6}
                    dot={false}
                    isAnimationActive={false}
                  />
                )}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-lg border border-[#313b61] bg-[#222946] p-5">
          <div className="mb-3">
            <h3 className="text-[15.5px] font-semibold text-[#f1f5f9]">
              Live Single-Sided FFT Frequency Spectrum
            </h3>
            <p className="text-[12px] text-[#9aa6c4] mt-0.5">
              Hann window · N={spectrum.windowSize} · Dominant peak {spectrum.dominantFreq.toFixed(1)} Hz
            </p>
          </div>
          <div className="h-[275px] w-full rounded-md bg-[#131728] border border-[#313b61] p-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={fftData} margin={{ top: 8, right: 12, left: 0, bottom: 8 }}>
                <CartesianGrid stroke="#252e4f" strokeDasharray="3 3" />
                <XAxis
                  dataKey="hz"
                  type="number"
                  domain={[0, 'dataMax']}
                  tickCount={7}
                  tickFormatter={(v) => `${Math.round(Number(v))}`}
                  stroke="#8d9ab8"
                  tick={{ fill: '#8d9ab8', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                />
                <YAxis stroke="#8d9ab8" tick={{ fill: '#8d9ab8', fontSize: 11, fontFamily: 'IBM Plex Mono' }} width={48} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#161a2e', borderColor: '#313b61', fontSize: '12px', fontFamily: 'IBM Plex Mono' }}
                  labelFormatter={(v) => `${v} Hz`}
                />
                <ReferenceLine x={Math.round(signal.characteristicFreqs.bpfo)} stroke="#f59e0b" strokeDasharray="4 3" label={{ value: 'BPFO', fill: '#fbbf24', fontSize: 10, position: 'insideTopRight' }} />
                <ReferenceLine x={Math.round(signal.characteristicFreqs.bpfi)} stroke="#f43f5e" strokeDasharray="4 3" label={{ value: 'BPFI', fill: '#fb7185', fontSize: 10, position: 'insideTopLeft' }} />
                <Area type="monotone" dataKey="mag" name="Magnitude" stroke="#38bdf8" fill="#38bdf8" fillOpacity={0.18} strokeWidth={1.5} isAnimationActive={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Extracted Features & Live 4-Class Prediction */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <section className="xl:col-span-5 rounded-lg border border-[#313b61] bg-[#222946] p-5 space-y-4">
          <div>
            <h3 className="text-[15.5px] font-semibold text-[#f1f5f9]">
              Local Edge Fault Classification (4-Class Live)
            </h3>
            <p className="text-[12px] text-[#9aa6c4] mt-0.5">
              Normal · Inner Race · Outer Race · Rolling Element · {liveClassification.edgeLatencyMs.toFixed(3)} ms
            </p>
          </div>

          <div className={`rounded-md border p-4 ${cc.bgSoft} ${cc.border}`}>
            <div className="text-[12px] text-[#cbd5e1]">Predicted Bearing Condition</div>
            <div className={`mt-1 text-[22px] font-bold tracking-tight ${cc.text}`}>
              {liveClassification.predicted}
            </div>
            <div className="mt-1 text-[12px] font-mono text-[#cbd5e1]">
              Severity: {liveClassification.severityLevel}
            </div>
          </div>

          {liveClassification.probabilities ? (
            <div className="space-y-2.5">
              <div className="text-[12px] font-medium text-[#cbd5e1]">
                Base Posterior Probabilities (Gaussian Naive Bayes)
              </div>
              {(['Normal', 'Inner Race Fault', 'Outer Race Fault'] as const).map((cls) => {
                const p = liveClassification.probabilities![cls];
                const c = conditionColor(cls);
                return (
                  <div key={cls} className="space-y-1">
                    <div className="flex justify-between text-[12px] font-mono tabular-nums">
                      <span className="font-sans text-[#cbd5e1]">{cls}</span>
                      <span className="text-[#f1f5f9]">{(p * 100).toFixed(1)}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-[#131728] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-200"
                        style={{ width: `${Math.max(1, p * 100)}%`, backgroundColor: c.hex }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-[12.5px] text-[#9aa6c4] rounded-md border border-[#313b61] bg-[#131728] p-3">
              Confidence percentages are omitted for the deterministic rule-based classifier.
            </p>
          )}

          <div className="space-y-1.5 text-[12.5px] text-[#b5bfd8]">
            {liveClassification.rationale.map((r, i) => (
              <p key={i} className="leading-relaxed">
                {r}
              </p>
            ))}
          </div>
        </section>

        <section className="xl:col-span-7 rounded-lg border border-[#313b61] bg-[#222946] p-5">
          <h3 className="text-[15.5px] font-semibold text-[#f1f5f9] mb-3">
            Live Extracted Time &amp; Frequency Features
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-[12.5px]">
            {[
              ['RMS', features.timeDomain.rms.toFixed(4), 'g'],
              ['Variance (σ²)', features.timeDomain.variance.toFixed(5), 'g²'],
              ['Peak |x|', features.timeDomain.peakAbs.toFixed(4), 'g'],
              ['Crest Factor', features.timeDomain.crestFactor.toFixed(3), 'ratio'],
              ['Kurtosis (Pearson)', features.timeDomain.pearsonKurtosis.toFixed(3), 'K = μ₄/σ⁴'],
              ['Kurtosis (Excess)', features.timeDomain.excessKurtosis.toFixed(3), 'K − 3'],
              ['Skewness', features.timeDomain.skewness.toFixed(3), 'μ₃/σ³'],
              ['Shape Factor', features.timeDomain.shapeFactor.toFixed(3), 'RMS/|x|̄'],
              ['Dominant Freq', features.frequencyDomain.dominantFreq.toFixed(1), 'Hz'],
              ['Spectral Centroid', features.frequencyDomain.spectralCentroid.toFixed(1), 'Hz'],
              ['Resonance Ratio', `${(features.frequencyDomain.resonanceBandRatio * 100).toFixed(1)}%`, '1.2–4 kHz'],
              ['Mid Band (0.5–2 kHz)', features.frequencyDomain.midBandEnergy.toFixed(3), 'g²'],
            ].map(([label, val, unit]) => (
              <div key={label} className="rounded-md bg-[#131728] border border-[#313b61] p-3">
                <div className="text-[11.5px] text-[#9aa6c4] truncate">{label}</div>
                <div className="mt-1 font-mono tabular-nums text-[16px] font-semibold text-[#f1f5f9]">
                  {val}
                </div>
                <div className="text-[10.5px] font-mono text-[#7f8cb0]">{unit}</div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Leakage-Free Evaluation Matrix */}
      {evaluation && (
        <section className="rounded-lg border border-[#313b61] bg-[#222946] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-[15.5px] font-semibold text-[#f1f5f9]">
                Baseline Evaluation (Leakage-Free Holdout Split)
              </h3>
              <p className="text-[12.5px] text-[#9aa6c4] mt-0.5">
                Model: {evaluation.model === 'naive-bayes' ? 'Gaussian Naive Bayes' : 'Rule-Based'} ·
                Train: {evaluation.trainCount} independent waveforms · Test: {evaluation.testCount} independent waveforms · Seed: {evaluation.seed}
              </p>
            </div>
            <div className="flex items-center gap-4 font-mono tabular-nums text-[13px]">
              <span className="text-[#34d399]">Accuracy {(evaluation.accuracy * 100).toFixed(1)}%</span>
              <span className="text-[#38bdf8]">Macro F1 {(evaluation.macroF1 * 100).toFixed(1)}%</span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="overflow-x-auto">
              <div className="text-[12px] font-medium text-[#cbd5e1] mb-2">Confusion Matrix (Rows = Actual, Cols = Predicted)</div>
              <table className="w-full text-[12.5px] border-collapse">
                <thead>
                  <tr className="text-[#9aa6c4] border-b border-[#313b61]">
                    <th className="py-2 text-left font-medium">Actual \ Pred</th>
                    <th className="py-2 text-center font-medium">Normal</th>
                    <th className="py-2 text-center font-medium">IRF</th>
                    <th className="py-2 text-center font-medium">ORF</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#313b61] font-mono tabular-nums">
                  {evaluation.classes.map((cls, i) => (
                    <tr key={cls}>
                      <td className="py-2.5 pr-3 font-sans text-[#e8edf5] whitespace-nowrap">{cls}</td>
                      {evaluation.confusionMatrix[i].map((count, j) => (
                        <td
                          key={j}
                          className={`py-2.5 text-center font-semibold rounded-sm ${
                            i === j
                              ? 'bg-[#10b981]/15 text-[#34d399]'
                              : count > 0
                              ? 'bg-[#f43f5e]/15 text-[#fb7185]'
                              : 'text-[#64748b]'
                          }`}
                        >
                          {count}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="overflow-x-auto">
              <div className="text-[12px] font-medium text-[#cbd5e1] mb-2">Per-Class Classification Metrics</div>
              <table className="w-full text-[12.5px]">
                <thead>
                  <tr className="text-[#9aa6c4] border-b border-[#313b61] text-left">
                    <th className="py-2 font-medium">Class</th>
                    <th className="py-2 text-right font-medium">Precision</th>
                    <th className="py-2 text-right font-medium">Recall</th>
                    <th className="py-2 text-right font-medium">F1-Score</th>
                    <th className="py-2 text-right font-medium">Support</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#313b61] font-mono tabular-nums">
                  {evaluation.classes.map((cls) => {
                    const m = evaluation.perClass[cls];
                    return (
                      <tr key={cls}>
                        <td className="py-2.5 font-sans text-[#e8edf5] whitespace-nowrap">{cls}</td>
                        <td className="py-2.5 text-right text-[#f1f5f9]">{(m.precision * 100).toFixed(1)}%</td>
                        <td className="py-2.5 text-right text-[#f1f5f9]">{(m.recall * 100).toFixed(1)}%</td>
                        <td className="py-2.5 text-right text-[#38bdf8]">{(m.f1 * 100).toFixed(1)}%</td>
                        <td className="py-2.5 text-right text-[#9aa6c4]">{m.support}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
