import React, { useState } from 'react';
import { Archive, BookOpen, Download, FileJson, FileSpreadsheet, FileText } from 'lucide-react';
import { downloadBlobFile, downloadTextFile, rowsToCsv } from '../engine/format';
import { buildPythonProjectZip } from '../engine/pythonKit';
import type {
  AppLogEntry,
  BenchmarkReport,
  DatasetRecord,
  EvaluationMetrics,
  ExtractedFeatures,
  GeneratedSignal,
  LiveClassificationResult,
  LiveStreamMetrics,
  SessionLogEntry,
} from '../engine/types';

interface ExportResultsSectionProps {
  signal: GeneratedSignal;
  features: ExtractedFeatures;
  liveClassification: LiveClassificationResult;
  evaluation: EvaluationMetrics | null;
  benchmark: BenchmarkReport | null;
  records: DatasetRecord[];
  sessionLog: SessionLogEntry[];
  liveStats: LiveStreamMetrics;
  logs: AppLogEntry[];
  onOpenReport: () => void;
  onLog: (level: 'INFO' | 'WARN' | 'ERROR', service: string, message: string) => void;
}

export const ExportResultsSection: React.FC<ExportResultsSectionProps> = ({
  signal,
  features,
  liveClassification,
  evaluation,
  benchmark,
  records,
  sessionLog,
  liveStats,
  logs,
  onOpenReport,
  onLog,
}) => {
  const [zipping, setZipping] = useState(false);

  const exportSessionLogCsv = () => {
    if (sessionLog.length === 0) return;
    const rows = sessionLog.map((e) => ({
      timestamp: e.timestamp,
      source: e.source,
      window_id: e.window_id,
      raw_bytes: e.raw_bytes,
      edge_bytes: e.edge_bytes,
      edge_latency_ms: e.edge_latency_ms,
      cloud_rtt_ms: e.cloud_rtt_ms,
      predicted_class: e.predicted_class,
      network_mode: e.network_mode,
      rms: e.rms,
      variance: e.variance,
      peak: e.peak,
      dominant_freq_hz: e.dominant_freq_hz,
    }));
    downloadTextFile('live_session_log.csv', rowsToCsv(rows), 'text/csv');
    onLog('INFO', 'Export', `Exported live_session_log.csv (${rows.length} recorded windows).`);
  };

  const exportSessionLogJson = () => {
    const payload = {
      exported_at: new Date().toISOString(),
      summary: liveStats,
      window_count: sessionLog.length,
      session_log: sessionLog,
    };
    downloadTextFile(
      'live_session_log.json',
      JSON.stringify(payload, null, 2),
      'application/json'
    );
    onLog('INFO', 'Export', `Exported live_session_log.json (${sessionLog.length} recorded windows).`);
  };

  const exportFeaturesCsv = () => {
    const row = {
      timestamp: features.timestamp,
      source: signal.source,
      predicted_class: liveClassification.predicted,
      model: liveClassification.model,
      sampling_rate_hz: features.samplingRate,
      sample_count: features.sampleCount,
      rms_g: features.timeDomain.rms.toFixed(6),
      variance_g2: features.timeDomain.variance.toFixed(6),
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
      edge_latency_ms: liveClassification.edgeLatencyMs.toFixed(4),
    };
    downloadTextFile('extracted_features.csv', rowsToCsv([row]), 'text/csv');
    onLog('INFO', 'Export', 'Exported extracted_features.csv');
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
      live_stats: liveStats,
      latest_signal: signal.config,
      extracted_features: features,
      classification: liveClassification,
      classifier_evaluation: evaluation,
      session_log_count: sessionLog.length,
      session_log: sessionLog,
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

  const recentSessionRows = [...sessionLog].reverse().slice(0, 15);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {[
          {
            title: 'Live Session Log (CSV)',
            desc: 'Exact recorded stream windows: timestamp, source, window_id, raw_bytes, edge_bytes, edge_latency_ms, predicted_class, network_mode.',
            meta: `${sessionLog.length.toLocaleString()} live windows`,
            icon: FileSpreadsheet,
            action: exportSessionLogCsv,
            disabled: sessionLog.length === 0,
            btn: 'Download CSV',
          },
          {
            title: 'Live Session Log (JSON)',
            desc: 'Full structured JSON containing every real processed window plus cumulative bandwidth reduction and latency statistics.',
            meta: `${liveStats.bandwidthReductionPct.toFixed(1)}% BW saved`,
            icon: FileJson,
            action: exportSessionLogJson,
            disabled: sessionLog.length === 0,
            btn: 'Download JSON',
          },
          {
            title: 'Latest Extracted Features (CSV)',
            desc: 'RMS, Variance, Peak, Pearson & Excess Kurtosis, Crest Factor, Skewness, dominant FFT peak, and live prediction.',
            meta: `${features.sampleCount.toLocaleString()} samples in window`,
            icon: FileSpreadsheet,
            action: exportFeaturesCsv,
            disabled: false,
            btn: 'Download CSV',
          },
          {
            title: 'Batch Benchmark Results (CSV)',
            desc: 'Per-iteration edge compute time, simulated cloud compute time, RTT jitter, packet loss, and payload sizes.',
            meta: benchmark ? `${benchmark.samples.length} iterations saved` : 'Run benchmark first',
            icon: Download,
            action: exportBenchmarkCsv,
            disabled: !benchmark,
            btn: 'Download CSV',
          },
          {
            title: 'Full Experiment Report (JSON)',
            desc: 'Reproducible snapshot combining live session readings, features, evaluation metrics, and batch benchmark math.',
            meta: evaluation ? 'Includes confusion matrix' : 'Ready to export',
            icon: FileText,
            action: exportSummaryJson,
            disabled: false,
            btn: 'Download JSON',
          },
          {
            title: 'Review-1 Python & Docker Kit',
            desc: 'Complete executable Streamlit + Paho-MQTT + PySerial + Dockerfile + docker-compose.yml + pytest archive.',
            meta: 'Local runner kit',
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

      {/* Live Recorded Session Readings Preview */}
      <section className="rounded-lg border border-[#313b61] bg-[#222946] p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-[15.5px] font-semibold text-[#f1f5f9]">
              Live Recorded Session Readings ({sessionLog.length.toLocaleString()} total)
            </h3>
            <p className="text-[12px] text-[#9aa6c4] mt-0.5">
              Showing the latest {recentSessionRows.length} real processed windows recorded during
              this run.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={sessionLog.length === 0}
              onClick={exportSessionLogCsv}
              className="px-3 py-1.5 rounded-md border border-[#313b61] bg-[#1a1f36] text-[12px] font-medium text-[#e8edf5] disabled:opacity-40 hover:border-[#38bdf8] transition-colors cursor-pointer"
            >
              Export CSV
            </button>
            <button
              type="button"
              disabled={sessionLog.length === 0}
              onClick={exportSessionLogJson}
              className="px-3 py-1.5 rounded-md border border-[#313b61] bg-[#1a1f36] text-[12px] font-medium text-[#e8edf5] disabled:opacity-40 hover:border-[#38bdf8] transition-colors cursor-pointer"
            >
              Export JSON
            </button>
          </div>
        </div>

        <div className="overflow-x-auto max-h-[300px] overflow-y-auto">
          <table className="w-full text-[12px] font-mono tabular-nums">
            <thead>
              <tr className="border-b border-[#313b61] text-[#9aa6c4] text-left">
                <th className="py-2 pr-3 font-medium">Win</th>
                <th className="py-2 px-2 font-medium">Source</th>
                <th className="py-2 px-2 font-medium">Class</th>
                <th className="py-2 px-2 text-right font-medium">Raw B</th>
                <th className="py-2 px-2 text-right font-medium">Edge B</th>
                <th className="py-2 px-2 text-right font-medium">Edge ms</th>
                <th className="py-2 px-2 text-right font-medium">RMS</th>
                <th className="py-2 px-2 text-right font-medium">Var</th>
                <th className="py-2 pl-2 font-medium">Network</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#313b61]/70">
              {recentSessionRows.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-6 text-center font-sans text-[#9aa6c4]">
                    No live windows recorded yet. Start the stream to populate session telemetry.
                  </td>
                </tr>
              ) : (
                recentSessionRows.map((row) => (
                  <tr key={row.window_id}>
                    <td className="py-2 pr-3 text-[#38bdf8]">#{row.window_id}</td>
                    <td className="py-2 px-2 text-[#cbd5e1]">{row.source}</td>
                    <td className="py-2 px-2 font-sans text-[#f1f5f9] whitespace-nowrap">{row.predicted_class}</td>
                    <td className="py-2 px-2 text-right text-[#cbd5e1]">{row.raw_bytes}</td>
                    <td className="py-2 px-2 text-right text-[#34d399]">{row.edge_bytes}</td>
                    <td className="py-2 px-2 text-right text-[#f1f5f9]">{row.edge_latency_ms.toFixed(3)}</td>
                    <td className="py-2 px-2 text-right text-[#f1f5f9]">{row.rms.toFixed(4)}</td>
                    <td className="py-2 px-2 text-right text-[#9aa6c4]">{row.variance.toFixed(5)}</td>
                    <td
                      className={`py-2 pl-2 whitespace-nowrap ${
                        row.network_mode === 'disconnected'
                          ? 'text-[#fb7185]'
                          : row.network_mode === 'limited'
                          ? 'text-[#fbbf24]'
                          : 'text-[#34d399]'
                      }`}
                    >
                      {row.network_mode}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Academic report callout */}
      <section className="rounded-lg border border-[#313b61] bg-[#222946] p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h3 className="text-[16px] font-semibold text-[#f1f5f9]">
            Academic Technical Report, Diagrams &amp; Viva Guide
          </h3>
          <p className="text-[13px] text-[#9aa6c4] mt-1">
            View all nine Review-1 chapters, literature survey, reactive diagrams, deployment steps,
            and download the exact recorded session report.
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
        <div className="overflow-x-auto max-h-[240px] overflow-y-auto">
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
