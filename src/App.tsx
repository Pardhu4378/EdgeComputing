import { useMemo, useState } from 'react';
import { ReportModal } from './components/ReportModal';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import {
  DEFAULT_BENCHMARK_CONFIG,
  readRuntimeMemoryMb,
  runEdgeCloudBenchmark,
} from './engine/benchmark';
import { classifyBearingCondition, evaluateClassifier } from './engine/faultDetection';
import { downloadTextFile } from './engine/format';
import {
  DEFAULT_SIGNAL_CONFIG,
  generateVibrationSignal,
} from './engine/signalGenerator';
import {
  applyDigitalFilter,
  extractFeatures,
} from './engine/signalProcessing';
import type {
  AppLogEntry,
  BenchmarkConfig,
  BenchmarkReport,
  ClassifierType,
  DatasetRecord,
  EvaluationMetrics,
  FilterMode,
  GeneratedSignal,
  MqttMessageRecord,
  NavSection,
  SignalConfig,
} from './engine/types';
import { BenchmarkSection } from './sections/BenchmarkSection';
import { DatasetExplorerSection } from './sections/DatasetExplorerSection';
import { ExportResultsSection } from './sections/ExportResultsSection';
import { MqttBridgeSection } from './sections/MqttBridgeSection';
import { OverviewSection } from './sections/OverviewSection';
import { SensorAcquisitionSection } from './sections/SensorAcquisitionSection';
import { SignalProcessingSection } from './sections/SignalProcessingSection';

function makeLog(
  level: AppLogEntry['level'],
  service: string,
  message: string
): AppLogEntry {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
    level,
    service,
    message,
  };
}

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  // Signal generation state
  const [signalConfig, setSignalConfig] = useState<SignalConfig>(DEFAULT_SIGNAL_CONFIG);
  const [signal, setSignal] = useState<GeneratedSignal>(() =>
    generateVibrationSignal(DEFAULT_SIGNAL_CONFIG)
  );

  // Filter & classifier state
  const [filterMode, setFilterMode] = useState<FilterMode>('none');
  const [lowCutHz, setLowCutHz] = useState<number>(500);
  const [highCutHz, setHighCutHz] = useState<number>(3800);
  const [classifierType, setClassifierType] = useState<ClassifierType>('naive-bayes');
  const [evaluation, setEvaluation] = useState<EvaluationMetrics | null>(null);

  // Benchmark state seeded with one real initial 30-run experiment
  const [benchmarkConfig, setBenchmarkConfig] = useState<BenchmarkConfig>(
    DEFAULT_BENCHMARK_CONFIG
  );
  const [benchmark, setBenchmark] = useState<BenchmarkReport | null>(() =>
    runEdgeCloudBenchmark(DEFAULT_BENCHMARK_CONFIG)
  );

  // MQTT state (simulated local broker active by default for zero-hardware demos)
  const [mqttSettings, setMqttSettings] = useState<{
    mode: 'simulated' | 'broker';
    brokerHost: string;
    brokerPort: number;
    topic: string;
    qos: 0 | 1 | 2;
  }>({
    mode: 'simulated',
    brokerHost: 'localhost',
    brokerPort: 1883,
    topic: 'factory/motor01/bearing/features',
    qos: 0,
  });
  const [mqttConnected, setMqttConnected] = useState<boolean>(true);
  const [mqttMessages, setMqttMessages] = useState<MqttMessageRecord[]>([]);
  const [offlineQueue, setOfflineQueue] = useState<MqttMessageRecord[]>([]);

  // History & logs
  const [datasetRecords, setDatasetRecords] = useState<DatasetRecord[]>(() => {
    const initSig = generateVibrationSignal(DEFAULT_SIGNAL_CONFIG);
    const { features } = extractFeatures(initSig);
    return [
      {
        id: 'init-record-1',
        condition: initSig.config.condition,
        samplingRate: initSig.config.samplingRate,
        duration: initSig.config.duration,
        noiseLevel: initSig.config.noiseLevel,
        seed: initSig.config.seed,
        rms: features.timeDomain.rms,
        pearsonKurtosis: features.timeDomain.pearsonKurtosis,
        excessKurtosis: features.timeDomain.excessKurtosis,
        crestFactor: features.timeDomain.crestFactor,
        dominantFreq: features.frequencyDomain.dominantFreq,
        sampleCount: initSig.amplitude.length,
        timestamp: initSig.timestamp,
      },
    ];
  });
  const [logs, setLogs] = useState<AppLogEntry[]>(() => [
    makeLog('INFO', 'System', 'Initialized synthetic CWRU-inspired bearing diagnostic workbench.'),
    makeLog('INFO', 'Benchmark', 'Completed initial 30-iteration baseline benchmark.'),
    makeLog('INFO', 'MQTTBridge', 'Simulated local MQTT broker active on factory/motor01/bearing/features.'),
  ]);

  const addLog = (level: AppLogEntry['level'], service: string, message: string) => {
    setLogs((prev) => [makeLog(level, service, message), ...prev].slice(0, 120));
  };

  // Real-time derived signal processing & local edge classification
  const filteredAmplitude = useMemo(
    () =>
      applyDigitalFilter(
        signal.amplitude,
        signal.config.samplingRate,
        filterMode,
        lowCutHz,
        highCutHz
      ),
    [signal, filterMode, lowCutHz, highCutHz]
  );

  const { features, spectrum } = useMemo(
    () => extractFeatures(signal, filteredAmplitude),
    [signal, filteredAmplitude]
  );

  const classification = useMemo(
    () => classifyBearingCondition(features, classifierType),
    [features, classifierType]
  );

  const runtimeMemory = useMemo(() => readRuntimeMemoryMb(), []);

  const handleGenerateDataset = () => {
    const nextSig = generateVibrationSignal(signalConfig);
    setSignal(nextSig);
    const { features: f } = extractFeatures(nextSig);
    const rec: DatasetRecord = {
      id: `${Date.now()}-${nextSig.config.seed}`,
      condition: nextSig.config.condition,
      samplingRate: nextSig.config.samplingRate,
      duration: nextSig.config.duration,
      noiseLevel: nextSig.config.noiseLevel,
      seed: nextSig.config.seed,
      rms: f.timeDomain.rms,
      pearsonKurtosis: f.timeDomain.pearsonKurtosis,
      excessKurtosis: f.timeDomain.excessKurtosis,
      crestFactor: f.timeDomain.crestFactor,
      dominantFreq: f.frequencyDomain.dominantFreq,
      sampleCount: nextSig.amplitude.length,
      timestamp: nextSig.timestamp,
    };
    setDatasetRecords((prev) => [rec, ...prev].slice(0, 25));
    addLog(
      'INFO',
      'SignalGenerator',
      `Generated ${nextSig.config.condition} waveform (${nextSig.amplitude.length} samples, seed=${nextSig.config.seed}).`
    );
  };

  const handleRunEvaluation = () => {
    const res = evaluateClassifier(classifierType, 30, signal.config.samplingRate, 777);
    setEvaluation(res);
    addLog(
      'INFO',
      'FaultDetection',
      `Evaluated ${classifierType} on ${res.testCount} independent signals: accuracy ${(res.accuracy * 100).toFixed(1)}%.`
    );
  };

  const handleRunBenchmark = () => {
    const rep = runEdgeCloudBenchmark(benchmarkConfig);
    setBenchmark(rep);
    addLog(
      'INFO',
      'Benchmark',
      `Ran ${rep.samples.length} iterations: edge mean ${rep.edgeStats.mean.toFixed(2)} ms, sim cloud E2E ${rep.cloudEndToEndStats.mean.toFixed(1)} ms, BW savings ${rep.bandwidth.savingsPercent.toFixed(1)}%.`
    );
  };

  const handleMqttConnect = () => {
    if (mqttSettings.mode === 'broker') {
      addLog(
        'WARN',
        'MQTTBridge',
        `Direct TCP port ${mqttSettings.brokerPort} is unavailable inside browsers; switched to Simulated fallback mode.`
      );
      setMqttSettings((s) => ({ ...s, mode: 'simulated' }));
    }
    setMqttConnected(true);
    if (offlineQueue.length > 0) {
      const flushed = offlineQueue.map((q) => ({
        ...q,
        direction: 'subscribe' as const,
        mode: 'simulated' as const,
      }));
      setMqttMessages((prev) => [...flushed, ...prev].slice(0, 50));
      addLog('INFO', 'MQTTBridge', `Reconnected and flushed ${offlineQueue.length} queued offline messages.`);
      setOfflineQueue([]);
    } else {
      addLog('INFO', 'MQTTBridge', `Connected in simulated mode to ${mqttSettings.topic}.`);
    }
  };

  const handleMqttDisconnect = () => {
    setMqttConnected(false);
    addLog('WARN', 'MQTTBridge', 'MQTT disconnected. Outgoing telemetry will buffer locally.');
  };

  const handleMqttPublish = (payload: Record<string, unknown>) => {
    const bytes = new TextEncoder().encode(JSON.stringify(payload)).length;
    const msg: MqttMessageRecord = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      topic: mqttSettings.topic,
      qos: mqttSettings.qos,
      direction: mqttConnected ? 'subscribe' : 'publish',
      mode: 'simulated',
      bytes,
      payload,
    };
    if (mqttConnected) {
      setMqttMessages((prev) => [msg, ...prev].slice(0, 50));
      addLog('INFO', 'MQTTBridge', `Published ${bytes} B JSON payload to ${mqttSettings.topic} (simulated).`);
    } else {
      setOfflineQueue((prev) => [msg, ...prev].slice(0, 50));
      addLog('WARN', 'MQTTBridge', `Broker offline: queued ${bytes} B telemetry packet in local circular buffer.`);
    }
  };

  const handleQuickExportJson = () => {
    const summary = {
      generated_at: new Date().toISOString(),
      signal_config: signal.config,
      features,
      classification,
      benchmark_mean_edge_ms: benchmark?.edgeStats.mean ?? null,
      benchmark_sim_cloud_e2e_ms: benchmark?.cloudEndToEndStats.mean ?? null,
      bandwidth_savings_percent: benchmark?.bandwidth.savingsPercent ?? null,
    };
    downloadTextFile(
      'edge_pdm_snapshot.json',
      JSON.stringify(summary, null, 2),
      'application/json'
    );
    addLog('INFO', 'Export', 'Exported edge_pdm_snapshot.json');
  };

  return (
    <div className="min-h-screen flex bg-[#1a1f36] text-[#e8edf5]">
      <Sidebar
        activeSection={activeSection}
        onSelect={setActiveSection}
        onOpenReport={() => setReportOpen(true)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        mqttConnected={mqttConnected}
        mqttMode={mqttSettings.mode}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          activeSection={activeSection}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenReport={() => setReportOpen(true)}
          onExportQuick={handleQuickExportJson}
        />

        <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {activeSection === 'overview' && (
            <OverviewSection
              features={features}
              classification={classification}
              benchmark={benchmark}
              mqttConnected={mqttConnected}
              mqttMode={mqttSettings.mode}
              mqttMessageCount={mqttMessages.length}
              cpuPct={benchmark?.systemCpuPct ?? 12.4}
              memoryMb={benchmark?.systemMemoryMb ?? runtimeMemory.value}
              memoryEstimated={runtimeMemory.isEstimated}
              logs={logs}
              onNavigate={setActiveSection}
              onOpenReport={() => setReportOpen(true)}
            />
          )}

          {activeSection === 'dataset' && (
            <DatasetExplorerSection
              config={signalConfig}
              signal={signal}
              features={features}
              records={datasetRecords}
              onChangeConfig={setSignalConfig}
              onGenerate={handleGenerateDataset}
            />
          )}

          {activeSection === 'processing' && (
            <SignalProcessingSection
              signal={signal}
              filteredAmplitude={filteredAmplitude}
              filterMode={filterMode}
              lowCutHz={lowCutHz}
              highCutHz={highCutHz}
              features={features}
              spectrum={spectrum}
              classifierType={classifierType}
              classification={classification}
              evaluation={evaluation}
              onChangeFilter={(mode, lo, hi) => {
                setFilterMode(mode);
                setLowCutHz(lo);
                setHighCutHz(hi);
              }}
              onChangeClassifier={setClassifierType}
              onRunEvaluation={handleRunEvaluation}
            />
          )}

          {activeSection === 'sensor' && (
            <SensorAcquisitionSection onLog={addLog} />
          )}

          {activeSection === 'mqtt' && (
            <MqttBridgeSection
              features={features}
              classification={classification}
              connected={mqttConnected}
              mode={mqttSettings.mode}
              brokerHost={mqttSettings.brokerHost}
              brokerPort={mqttSettings.brokerPort}
              topic={mqttSettings.topic}
              qos={mqttSettings.qos}
              messages={mqttMessages}
              offlineQueue={offlineQueue}
              onUpdateSettings={setMqttSettings}
              onConnect={handleMqttConnect}
              onDisconnect={handleMqttDisconnect}
              onPublish={handleMqttPublish}
              onClearMessages={() => setMqttMessages([])}
            />
          )}

          {activeSection === 'benchmark' && (
            <BenchmarkSection
              config={benchmarkConfig}
              report={benchmark}
              onChangeConfig={setBenchmarkConfig}
              onRunBenchmark={handleRunBenchmark}
            />
          )}

          {activeSection === 'export' && (
            <ExportResultsSection
              signal={signal}
              features={features}
              classification={classification}
              evaluation={evaluation}
              benchmark={benchmark}
              records={datasetRecords}
              logs={logs}
              onOpenReport={() => setReportOpen(true)}
              onLog={addLog}
            />
          )}
        </main>
      </div>

      <ReportModal open={reportOpen} onClose={() => setReportOpen(false)} />
    </div>
  );
}
