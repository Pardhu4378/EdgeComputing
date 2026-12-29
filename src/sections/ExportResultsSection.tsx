import React, { useState } from 'react';
import { Archive, BookOpen, Download, FileJson, FileSpreadsheet, FileText } from 'lucide-react';
import { downloadBlobFile, downloadTextFile, rowsToCsv } from '../engine/format';
import { buildPythonProjectZip } from '../engine/pythonKit';
import type {
  AppLogEntry,
  BenchmarkReport,
  ClassificationResult,
  DatasetRecord,
  EvaluationMetrics,
  ExtractedFeatures,
  GeneratedSignal,
} from '../engine/types';

interface ExportResultsSectionProps {
  signal: GeneratedSignal;
  features: ExtractedFeatures;
  classification: ClassificationResult;
  evaluation: EvaluationMetrics | null;
  benchmark: BenchmarkReport | null;
  records: DatasetRecord[];
  logs: AppLogEntry[];
  onOpenReport: () => void;
  onLog: (level: 'INFO' | 'WARN' | 'ERROR', service: string, message: string) => void;
}

export const ExportResultsSection: React.FC<ExportResultsSectionProps> = ({
  signal,
  features,
  classification,
  evaluation,
  benchmark,
  records,
  logs,
  onOpenReport,
  onLog,
}) => {
  const [zipping, setZipping] = useState(false);

  const exportFeaturesCsv = () => {
    const row = {
      timestamp: features.timestamp,
      source_condition: signal.config.condition,
      predicted_condition: classification.predicted,
      model: classification.model,
      sampling_rate_hz: features.samplingRate,
      sample_count: features.sampleCount,
      rms_g: features.timeDomain.rms.toFixed(6),
      mean_g: features.timeDomain.mean.toFixed(6),
      std_g: features.timeDomain.std.toFixed(6),
      peak_abs_g: features.timeDomain.peakAbs.toFixed(6),
      peak_to_peak_g: features.timeDomain.peakToPeak.toFixed(6),
      pearson_kurtosis: features.timeDomain.pearsonKurtosis.toFixed(4),
      excess_kurtosis: features.timeDomain.excessKurtosis.toFixed(4),
      crest_factor: features.timeDomain.crestFactor.toFixed(4),
      skewness: features.timeDomain.skewness.toFixed(4),
      shape_factor: features.timeDomain.shapeFactor.toFixed(4),
      dominant_freq_hz: features.frequencyDomain.dominantFreq.toFixed(2),
      spectral_centroid_hz: features.frequencyDomain.spectralCentroid.toFixed(2),
      resonance_band_ratio: features.frequencyDomain.resonanceBandRatio.toFixed(4),
      edge_latency_ms: classification.edgeLatencyMs.toFixed(4),
    };
    downloadTextFile('extracted_features.csv', rowsToCsv([row]), 'text/csv');
    onLog('INFO', 'Export', 'Exported extracted_features.csv');
  };

  const exportWaveformCsv = () => {
    const rows = signal.time.map((t, i) => ({
      sample_index: i,
      time_s: t.toFixed(6),
      amplitude_g: signal.amplitude[i].toFixed(6),
      condition: signal.config.condition,
      seed: signal.config.seed,
    }));
    downloadTextFile('generated_vibration_signal.csv', rowsToCsv(rows), 'text/csv');
    onLog('INFO', 'Export', `Exported generated_vibration_signal.csv (${rows.length} samples)`);
  };

  const exportBenchmarkCsv = () => {
    if (!benchmark) return;
    const rows = benchmark.samples.map((s) => ({
      iteration: s.iteration,
      edge_compute_ms: s.edgeComputeMs.toFixed(4),
      cloud_compute_sim_ms: s.cloudComputeMs.toFixed(3),
      network_rtt_sim_ms: s.networkDelayMs.toFixed(3),
      cloud_end_to_end_sim_ms: s.cloudEndToEndMs.toFixed(3),
      packet_dropped: s.packetDropped,
      raw_bytes: s.rawBytes,
      feature_bytes: s.featureBytes,
      predicted_condition: s.predictedCondition,
    }));
    downloadTextFile('edge_cloud_benchmark.csv', rowsToCsv(rows), 'text/csv');
    onLog('INFO', 'Export', `Exported edge_cloud_benchmark.csv (${rows.length} rows)`);
  };

  const exportSummaryJson = () => {
    const summary = {
      project: 'Edge-Based Intelligent Predictive Maintenance System for Electric Motors Using Vibration Analysis',
      generated_at: new Date().toISOString(),
      disclaimer:
        'Synthetic vibration signals inspired by CWRU bearing geometry; network latency and cloud delays are simulated.',
      latest_signal: signal.config,
      extracted_features: features,
      classification,
      classifier_evaluation: evaluation,
      benchmark_summary: benchmark
        ? {
            config: benchmark.config,
            delivered: benchmark.deliveredCount,
            dropped: benchmark.droppedCount,
            edge_stats_ms: benchmark.edgeStats,
            cloud_compute_stats_ms: benchmark.cloudComputeStats,
            network_rtt_stats_ms: benchmark.networkStats,
            cloud_end_to_end_stats_ms: benchmark.cloudEndToEndStats,
            bandwidth: benchmark.bandwidth,
          }
        : null,
      dataset_history_count: records.length,
    };
    downloadTextFile(
      'experiment_summary.json',
      JSON.stringify(summary, null, 2),
      'application/json'
    );
    onLog('INFO', 'Export', 'Exported experiment_summary.json');
  };

  const exportLogsJson = () => {
    downloadTextFile('application_logs.json', JSON.stringify(logs, null, 2), 'application/json');
    onLog('INFO', 'Export', `Exported application_logs.json (${logs.length} entries)`);
  };

  const handleDownloadPythonKit = async () => {
    setZipping(true);
    try {
      const blob = await buildPythonProjectZip();
      downloadBlobFile('edge_predictive_maintenance_python_kit.zip', blob);
      onLog('INFO', 'Export', 'Downloaded complete Python / Streamlit / Docker project archive.');
    } finally {
      setZipping(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {[
          {
            title: 'Extracted Features (CSV)',
            desc: 'RMS, Pearson & Excess Kurtosis, Crest Factor, Skewness, Shape Factor, FFT dominant frequency, and prediction.',
            meta: `${features.sampleCount.toLocaleString()} samples analyzed`,
            icon: FileSpreadsheet,
            action: exportFeaturesCsv,
            disabled: false,
            btn: 'Download CSV',
          },
          {
            title: 'Benchmark Results (CSV)',
            desc: 'Per-iteration edge compute time, simulated cloud compute time, RTT jitter, packet loss, and payload sizes.',
            meta: benchmark ? `${benchmark.samples.length} iterations saved` : 'Run benchmark first',
            icon: FileSpreadsheet,
            action: exportBenchmarkCsv,
            disabled: !benchmark,
            btn: 'Download CSV',
          },
          {
            title: 'Experiment Summary (JSON)',
            desc: 'Full reproducible experiment snapshot including config, features, evaluation metrics, and bandwidth math.',
            meta: evaluation ? 'Includes confusion matrix' : 'Ready to export',
            icon: FileJson,
            action: exportSummaryJson,
            disabled: false,
            btn: 'Download JSON',
          },
          {
            title: 'Generated Waveform (CSV)',
            desc: 'Raw synthetic acceleration time-series samples (time_s, amplitude_g) for external Python or MATLAB analysis.',
            meta: `${signal.amplitude.length.toLocaleString()} rows · Seed ${signal.config.seed}`,
            icon: Download,
            action: exportWaveformCsv,
            disabled: false,
            btn: 'Download CSV',
          },
          {
            title: 'Application Logs (JSON)',
            desc: 'Timestamped service events covering signal generation, sensor fallback, MQTT publishes, and exports.',
            meta: `${logs.length} log entries`,
            icon: FileText,
            action: exportLogsJson,
            disabled: false,
            btn: 'Download JSON',
          },
          {
            title: 'Review-1 Python & Docker Kit',
            desc: 'Complete executable Streamlit + Paho-MQTT + PySerial + Dockerfile + docker-compose.yml + pytest archive.',
            meta: 'Matches required folder structure',
            icon: Archive,
            action: handleDownloadPythonKit,
            disabled: zipping,
            btn: zipping ? 'Packaging ZIP...' : 'Download .ZIP Kit',
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <section
              key={card.title}
              className="rounded-lg border border-[#313b61] bg-[#222946] p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center gap-2.5">
                  <Icon className="h-4.5 w-4.5 text-[#38bdf8] shrink-0" />
                  <h3 className="text-[15px] font-semibold text-[#f1f5f9]">{card.title}</h3>
                </div>
                <p className="mt-2 text-[13px] text-[#9aa6c4] leading-relaxed">{card.desc}</p>
              </div>
              <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#313b61]">
                <span className="text-[11.5px] font-mono tabular-nums text-[#8d9ab8] truncate">
                  {card.meta}
                </span>
                <button
                  type="button"
                  disabled={card.disabled}
                  onClick={card.action}
                  className="px-3.5 py-2 rounded-md bg-[#38bdf8] text-[#0c1220] text-[12.5px] font-semibold disabled:opacity-40 hover:bg-[#7dd3fc] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {card.btn}
                </button>
              </div>
            </section>
          );
        })}
      </div>

      {/* Academic report callout */}
      <section className="rounded-lg border border-[#313b61] bg-[#222946] p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h3 className="text-[16px] font-semibold text-[#f1f5f9]">
            Academic Technical Report, Diagrams &amp; Viva Guide
          </h3>
          <p className="text-[13px] text-[#9aa6c4] mt-1">
            Read all nine Review-1 chapters, literature survey, architecture/testbed/failure-recovery
            diagrams, PowerShell deployment steps, demonstration script, and viva Q&amp;A.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenReport}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md border border-[#313b61] bg-[#1a1f36] text-[#f1f5f9] text-[13px] font-semibold hover:border-[#38bdf8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <BookOpen className="h-4 w-4 text-[#38bdf8]" />
          Open Review-1 Report
        </button>
      </section>

      {/* Recent Application Log Table */}
      <section className="rounded-lg border border-[#313b61] bg-[#222946] p-5">
        <h3 className="text-[15.5px] font-semibold text-[#f1f5f9] mb-3">
          Recent Monitoring Logs
        </h3>
        <div className="overflow-x-auto max-h-[260px] overflow-y-auto">
          <table className="w-full text-[12px] font-mono tabular-nums">
            <thead>
              <tr className="border-b border-[#313b61] text-[#9aa6c4] text-left">
                <th className="py-2 pr-3 font-medium">Time</th>
                <th className="py-2 px-2 font-medium">Level</th>
                <th className="py-2 px-2 font-medium">Service</th>
                <th className="py-2 pl-2 font-medium">Message</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#313b61]/70">
              {logs.slice(0, 20).map((log) => (
                <tr key={log.id}>
                  <td className="py-2 pr-3 text-[#9aa6c4] whitespace-nowrap">
                    {new Date(log.timestamp).toLocaleTimeString()}
                  </td>
                  <td
                    className={`py-2 px-2 whitespace-nowrap ${
                      log.level === 'ERROR'
                        ? 'text-[#fb7185]'
                        : log.level === 'WARN'
                        ? 'text-[#fbbf24]'
                        : 'text-[#34d399]'
                    }`}
                  >
                    {log.level}
                  </td>
                  <td className="py-2 px-2 text-[#cbd5e1] whitespace-nowrap">{log.service}</td>
                  <td className="py-2 pl-2 font-sans text-[#e8edf5]">{log.message}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
