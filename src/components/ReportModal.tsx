import React, { useState } from 'react';
import { FileJson, FileSpreadsheet, X } from 'lucide-react';
import {
  FailureRecoveryDiagram,
  HybridArchitectureDiagram,
  TestbedDiagram,
} from './ArchitectureDiagrams';
import { downloadTextFile, rowsToCsv } from '../engine/format';
import type {
  LiveSourceType,
  LiveStreamMetrics,
  NetworkMode,
  PredictedFaultClass,
  SessionLogEntry,
} from '../engine/types';

interface ReportModalProps {
  open: boolean;
  onClose: () => void;
  sessionLog: SessionLogEntry[];
  liveStats: LiveStreamMetrics;
  isConnected: boolean;
  sourceType: LiveSourceType;
  networkMode: NetworkMode;
  activeFault: PredictedFaultClass;
  edgeQueueCount: number;
}

type ReportTab = 'chapters' | 'literature' | 'diagrams' | 'deploy' | 'viva';

export const ReportModal: React.FC<ReportModalProps> = ({
  open,
  onClose,
  sessionLog,
  liveStats,
  isConnected,
  sourceType,
  networkMode,
  activeFault,
  edgeQueueCount,
}) => {
  const [tab, setTab] = useState<ReportTab>('chapters');

  if (!open) return null;

  const handleDownloadCsv = () => {
    if (sessionLog.length === 0) return;
    downloadTextFile(
      'edge_pdm_session_report.csv',
      rowsToCsv(sessionLog as unknown as Record<string, unknown>[]),
      'text/csv'
    );
  };

  const handleDownloadJson = () => {
    const payload = {
      generated_at: new Date().toISOString(),
      source_type: sourceType,
      network_mode: networkMode,
      summary: liveStats,
      session_log_count: sessionLog.length,
      session_log: sessionLog,
    };
    downloadTextFile(
      'edge_pdm_session_report.json',
      JSON.stringify(payload, null, 2),
      'application/json'
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0b0e1c]/80 p-3 sm:p-6 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Review-1 Academic Technical Report"
    >
      <div className="flex h-[90vh] w-full max-w-5xl flex-col rounded-xl border border-[#313b61] bg-[#1a1f36] overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#313b61] bg-[#161a2e] px-5 py-4 shrink-0">
          <div className="min-w-0">
            <h2 className="text-[16px] sm:text-[18px] font-bold text-[#f8fafc] truncate">
              Review-1 Academic Technical Report &amp; Live Session Export
            </h2>
            <p className="text-[12px] text-[#9aa6c4] truncate">
              {sessionLog.length.toLocaleString()} live windows recorded · Source: {sourceType} · Network: {networkMode}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={sessionLog.length === 0}
              onClick={handleDownloadCsv}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#313b61] bg-[#222946] px-3 py-2 text-[12px] font-medium text-[#e8edf5] disabled:opacity-40 hover:border-[#38bdf8] transition-colors whitespace-nowrap cursor-pointer"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-[#38bdf8]" />
              Session CSV
            </button>
            <button
              type="button"
              onClick={handleDownloadJson}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#313b61] bg-[#222946] px-3 py-2 text-[12px] font-medium text-[#e8edf5] hover:border-[#38bdf8] transition-colors whitespace-nowrap cursor-pointer"
            >
              <FileJson className="h-3.5 w-3.5 text-[#34d399]" />
              Session JSON
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close report"
              className="rounded-md border border-[#313b61] bg-[#222946] p-2 text-[#cbd5e1] hover:text-white transition-colors shrink-0 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto border-b border-[#313b61] bg-[#161a2e] px-4 py-2 shrink-0">
          {(
            [
              ['chapters', '9 Chapters'],
              ['literature', 'Literature Survey'],
              ['diagrams', 'Diagrams'],
              ['deploy', 'Deployment & Demo'],
              ['viva', 'Viva Q&A'],
            ] as [ReportTab, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-3.5 py-1.5 rounded-md text-[13px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                tab === id
                  ? 'bg-[#222946] text-[#38bdf8] border border-[#313b61]'
                  : 'text-[#9aa6c4] border border-transparent hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-6 text-[13.5px] leading-relaxed text-[#cbd5e1]">
          {tab === 'chapters' && (
            <div className="space-y-6 max-w-4xl">
              <section className="space-y-2">
                <h3 className="text-[16px] font-semibold text-[#f1f5f9]">
                  Chapter 1: Problem Description and Objectives
                </h3>
                <p>
                  Electric induction motors drive the majority of industrial pumps, fans, compressors,
                  and conveyors. Rolling-element bearings are among the most failure-prone motor
                  sub-components due to cyclic fatigue, lubrication degradation, contamination, and
                  misalignment. Conventional manual inspections miss incipient defects, threshold-only
                  SCADA alarms lack frequency specificity, and cloud-only streaming continuously
                  transmits high-volume raw vibration data (40 KB/s at 20 kHz, 16-bit, 1 channel),
                  creating bandwidth overhead and sensitivity to network outages.
                </p>
                <p>
                  The proposed hybrid edge-cloud architecture executes local filtering, FFT spectrum
                  analysis, and fault classification (Normal, Inner Race Fault, Outer Race Fault) on
                  the edge node, sending only compact JSON telemetry records (~353 B including MQTT
                  framing) to a remote dashboard. Measurable objectives cover signal generation,
                  feature extraction, classification evaluation, MQTT messaging, configurable cloud
                  latency simulation, resource monitoring, and CSV/JSON export.
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="text-[16px] font-semibold text-[#f1f5f9]">
                  Chapter 2: Research Gap and Contribution
                </h3>
                <p>
                  Prior predictive maintenance prototypes frequently rely solely on centralized cloud
                  inference, omit offline recovery paths during MQTT broker loss, transmit raw time
                  series continuously, or report classification metrics without separating edge
                  compute time from network round-trip delay. This Review-1 educational prototype
                  integrates all seven modular services inside a transparent, reproducible workbench
                  while strictly distinguishing synthetic CWRU-inspired signals from real hardware
                  recordings.
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="text-[16px] font-semibold text-[#f1f5f9]">
                  Chapter 3: Services and Performance Metrics
                </h3>
                <p>
                  Seven independent services are implemented: Signal Generation, Data Acquisition
                  (serial + synthetic fallback), Signal Processing (RMS, Pearson &amp; Excess
                  Kurtosis, Crest Factor, Hann FFT, biquad filtering), Fault Detection (Gaussian Naive
                  Bayes &amp; Rule-Based), MQTT Transmission, Edge-Cloud Comparison Engine, and
                  Monitoring/Logging. Metrics are grouped into Effectiveness (potential downtime
                  reduction explicitly marked as an estimated operational benefit), Service
                  Performance (accuracy, precision, recall, F1-score, confusion matrix, edge vs cloud
                  ms), and System Performance (bytes/s, KB/s, MB/h, bandwidth savings %, CPU/RAM).
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="text-[16px] font-semibold text-[#f1f5f9]">
                  Chapter 4: Architecture Alternatives and Selection
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-[12.5px] border border-[#313b61]">
                    <thead className="bg-[#131728] text-[#9aa6c4]">
                      <tr>
                        <th className="p-2.5 text-left">Criterion</th>
                        <th className="p-2.5 text-left">Cloud-Only</th>
                        <th className="p-2.5 text-left">Hybrid Edge-to-Cloud (Selected)</th>
                        <th className="p-2.5 text-left">Mist (MCU-Only)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#313b61]">
                      <tr><td className="p-2.5">Response Time</td><td className="p-2.5">High (WAN RTT + queue)</td><td className="p-2.5 text-[#34d399]">Low (local ms inference)</td><td className="p-2.5">Very Low</td></tr>
                      <tr><td className="p-2.5">Bandwidth Use</td><td className="p-2.5">High (raw streams)</td><td className="p-2.5 text-[#34d399]">Low (summary JSON)</td><td className="p-2.5">Very Low</td></tr>
                      <tr><td className="p-2.5">Compute Headroom</td><td className="p-2.5">Elastic / High</td><td className="p-2.5">Moderate (FFT + ML)</td><td className="p-2.5">Severely Limited</td></tr>
                      <tr><td className="p-2.5">Offline Capability</td><td className="p-2.5">None</td><td className="p-2.5 text-[#34d399]">Autonomous + Buffered</td><td className="p-2.5">Autonomous (no history)</td></tr>
                    </tbody>
                  </table>
                </div>
              </section>

              <section className="space-y-2">
                <h3 className="text-[16px] font-semibold text-[#f1f5f9]">
                  Chapter 5: Development, Docker Deployment &amp; Maintenance
                </h3>
                <p>
                  The downloadable Python kit provides modular source files under <code>src/</code>,
                  <code>config/</code>, and <code>tests/</code>, plus <code>Dockerfile</code>,
                  <code>docker-compose.yml</code> with Eclipse Mosquitto, rotating logs, and
                  healthchecks. Maintenance covers versioned configs, log rotation, sensor
                  recalibration, and automatic fallback when brokers or serial ports disconnect.
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="text-[16px] font-semibold text-[#f1f5f9]">
                  Chapter 6: Resource Management Analysis
                </h3>
                <p className="font-mono text-[12.5px] text-[#38bdf8] bg-[#131728] border border-[#313b61] rounded-md p-3">
                  Raw = 20,000 samples/s × 16 bits = 320,000 bps = 40,000 B/s = 39.06 KB/s = 137.33 MB/hour
                  <br />
                  Processed (10 rec/s × ~353 B) = 3,530 B/s = 3.45 KB/s = 12.12 MB/hour → ~91.2% savings
                </p>
                <p>
                  Circular ring buffering retains only a fixed window of raw samples in memory while
                  archiving extracted features persistently and preserving abnormal event windows.
                  Raspberry Pi performance is identified analytically as suitable for future testing,
                  not claimed as empirically verified here.
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="text-[16px] font-semibold text-[#f1f5f9]">
                  Chapter 7–9: Testbed, Experimentation &amp; Failure Analysis
                </h3>
                <p>
                  Review 1 implements Configuration A (Software-Only Testbed) with physically
                  motivated SKF 6205-2RS synthetic models (BPFI ≈ 5.4152×fr, BPFO ≈ 3.5848×fr).
                  Mathematical definitions: <code>RMS = sqrt((1/N) Σ xᵢ²)</code>,{' '}
                  <code>Pearson Kurtosis K = E[(x−μ)⁴]/σ⁴</code>,{' '}
                  <code>Excess Kurtosis = K − 3</code>, <code>Crest Factor = max|x| / RMS</code>.
                  Domain failures (aliasing, sensor drift, placement error, load shifts) and software
                  failures (MQTT disconnect, serial drop, memory overflow) are mitigated through
                  Nyquist-safe sampling, input validation, circular buffers, local autonomous alerts,
                  and automated fallback modes.
                </p>
              </section>
            </div>
          )}

          {tab === 'literature' && (
            <div className="space-y-4">
              <p className="text-[12.5px] text-[#9aa6c4]">
                Foundational references in bearing fault diagnostics and edge computing. Exact DOIs
                and page numbers should be verified against publisher records prior to final thesis
                submission.
              </p>
              <div className="overflow-x-auto">
                <table className="w-full text-[12px] border border-[#313b61]">
                  <thead className="bg-[#131728] text-[#9aa6c4]">
                    <tr>
                      <th className="p-2.5 text-left">Author(s) &amp; Year</th>
                      <th className="p-2.5 text-left">Title / Resource</th>
                      <th className="p-2.5 text-left">Technique / Environment</th>
                      <th className="p-2.5 text-left">Relevance &amp; Limitation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#313b61]">
                    <tr>
                      <td className="p-2.5 whitespace-nowrap">CWRU Bearing Data Center (2000s)</td>
                      <td className="p-2.5">Seeded Fault Bearing Vibration Dataset (SKF 6205-2RS)</td>
                      <td className="p-2.5">Accelerometer rig at 12 kHz &amp; 48 kHz (Normal, IR, OR, Ball)</td>
                      <td className="p-2.5">Primary scientific reference for characteristic fault frequencies; lab rig differs from variable field loads.</td>
                    </tr>
                    <tr>
                      <td className="p-2.5 whitespace-nowrap">Randall &amp; Antoni (2011)</td>
                      <td className="p-2.5">Rolling element bearing diagnostics—A tutorial (MSSP, Elsevier)</td>
                      <td className="p-2.5">Envelope analysis, spectral kurtosis, BPFI/BPFO theory</td>
                      <td className="p-2.5">Grounds our time/frequency feature selection; classical signal processing requires manual tuning under heavy noise.</td>
                    </tr>
                    <tr>
                      <td className="p-2.5 whitespace-nowrap">Smith &amp; Randall (2015)</td>
                      <td className="p-2.5">Rolling element bearing diagnostics using the CWRU data: A benchmark study (MSSP)</td>
                      <td className="p-2.5">Systematic CWRU benchmark across fault locations &amp; severities</td>
                      <td className="p-2.5">Highlights caution against oversimplified claims on CWRU; verify DOI/page details before citing formally.</td>
                    </tr>
                    <tr>
                      <td className="p-2.5 whitespace-nowrap">Shi et al. (2016)</td>
                      <td className="p-2.5">Edge Computing: Vision and Challenges (IEEE IoT Journal)</td>
                      <td className="p-2.5">Architectural framing of edge processing, latency &amp; bandwidth</td>
                      <td className="p-2.5">Justifies hybrid edge-to-cloud topology over cloud-only streaming; general framework, not bearing-specific.</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'diagrams' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-[15px] font-semibold text-[#f1f5f9] mb-2">
                  1. Hybrid Edge-to-Cloud Architecture
                </h3>
                <HybridArchitectureDiagram
                  isConnected={isConnected}
                  sourceType={sourceType}
                  networkMode={networkMode}
                  activeFault={activeFault}
                  edgeQueueCount={edgeQueueCount}
                />
              </div>
              <div>
                <h3 className="text-[15px] font-semibold text-[#f1f5f9] mb-2">
                  2. Proposed Testbed Architecture (Software vs Hardware)
                </h3>
                <TestbedDiagram />
              </div>
              <div>
                <h3 className="text-[15px] font-semibold text-[#f1f5f9] mb-2">
                  3. Failure Recovery &amp; Offline Autonomy Workflow
                </h3>
                <FailureRecoveryDiagram />
              </div>
            </div>
          )}

          {tab === 'deploy' && (
            <div className="space-y-5 max-w-4xl">
              <section className="space-y-2">
                <h3 className="text-[15.5px] font-semibold text-[#f1f5f9]">
                  Windows PowerShell Setup (Downloaded Python Kit)
                </h3>
                <pre className="rounded-md border border-[#313b61] bg-[#131728] p-4 font-mono text-[12px] text-[#38bdf8] overflow-x-auto">
{`Expand-Archive edge_predictive_maintenance_python_kit.zip -DestinationPath .
cd edge_predictive_maintenance
python -m venv .venv
.\\.venv\\Scripts\\Activate.ps1
pip install -r requirements.txt
pytest -v
streamlit run app.py`}
                </pre>
              </section>

              <section className="space-y-2">
                <h3 className="text-[15.5px] font-semibold text-[#f1f5f9]">
                  Docker Compose Deployment (with Eclipse Mosquitto)
                </h3>
                <pre className="rounded-md border border-[#313b61] bg-[#131728] p-4 font-mono text-[12px] text-[#34d399] overflow-x-auto">
{`docker compose up --build -d
docker compose ps
docker compose logs -f edge-dashboard
# Verify broker: mosquitto_sub -h localhost -t "factory/motor01/bearing/#" -v`}
                </pre>
              </section>

              <section className="space-y-2">
                <h3 className="text-[15.5px] font-semibold text-[#f1f5f9]">
                  Step-by-Step Review-1 Demonstration Sequence
                </h3>
                <ol className="list-decimal list-inside space-y-1.5 text-[#cbd5e1]">
                  <li>Open <strong>Overview</strong> and explain the hybrid architecture and scientific scope (synthetic CWRU-inspired signals).</li>
                  <li>Go to <strong>Dataset Explorer</strong>, switch between Normal, Inner Race Fault, and Outer Race Fault with a fixed seed.</li>
                  <li>Open <strong>Signal Processing</strong>, enable the Bandpass filter, inspect FFT BPFI/BPFO peaks, and run <strong>Evaluate Classifier</strong> for the holdout confusion matrix.</li>
                  <li>Start the stream in <strong>Sensor Acquisition</strong> to show automatic fallback without an Arduino.</li>
                  <li>Disconnect and reconnect in <strong>MQTT Bridge</strong> to demonstrate offline queueing and compact JSON publish.</li>
                  <li>Run 30 iterations in <strong>Edge vs Cloud</strong> to compare measured local compute time against simulated cloud RTT and 20 kHz bandwidth savings.</li>
                  <li>Export CSV/JSON artifacts and the Python/Docker archive in <strong>Export Results</strong>.</li>
                </ol>
              </section>
            </div>
          )}

          {tab === 'viva' && (
            <div className="space-y-3.5 max-w-4xl">
              {[
                ['Why edge computing instead of cloud-only?', 'Continuous 20 kHz raw vibration consumes ~137 MB/hour per single-axis sensor. Local processing cuts network volume by >90% and keeps fault alerting operational during WAN outages.'],
                ['Why hybrid Edge-to-Cloud rather than MCU-only Mist?', 'Microcontrollers lack memory/compute headroom for multi-window FFT spectral diagnostics and retraining. A hybrid edge node balances fast local inference with centralized dashboard monitoring and historical trending.'],
                ['Why MQTT?', 'MQTT is a lightweight publish/subscribe protocol with tiny framing headers, QoS levels (0/1/2), and broker-based decoupling—well suited for industrial telemetry over constrained links.'],
                ['Why distinguish Pearson and Excess kurtosis?', 'Gaussian noise has Pearson kurtosis ≈ 3.0 and Excess kurtosis ≈ 0.0. Reporting which definition is used avoids misinterpreting impulsiveness thresholds across literature.'],
                ['Why can’t edge compute time be equated directly with cloud RTT?', 'Edge compute measures CPU execution alone, while cloud end-to-end response adds bidirectional network transmission, jitter, packet loss retries, and remote compute queues.'],
                ['How do you prevent data leakage in fault classification?', 'Training and testing datasets are generated as strictly separate independent waveform batches with distinct random seeds rather than splitting overlapping windows of the same recording.'],
                ['What are the current Review-1 limitations?', 'Signals are synthetic (not measured CWRU files), cloud latency is simulated, and physical Arduino/Raspberry Pi hardware testing is deferred to Review 2 (Configuration B).'],
              ].map(([q, a]) => (
                <div key={q} className="rounded-md border border-[#313b61] bg-[#131728] p-4">
                  <div className="font-semibold text-[#f1f5f9]">{q}</div>
                  <p className="mt-1.5 text-[#b5bfd8] text-[13px]">{a}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
