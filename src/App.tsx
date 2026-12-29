import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PlannedOverlay } from './components/PlannedOverlay';
import { ReportModal } from './components/ReportModal';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import {
  DEFAULT_BENCHMARK_CONFIG,
  readRuntimeMemoryMb,
  runEdgeCloudBenchmark,
} from './engine/benchmark';
import {
  classifyLiveWindow,
  evaluateClassifier,
  getDefaultNaiveBayesModel,
} from './engine/faultDetection';
import { downloadTextFile } from './engine/format';
import {
  DEFAULT_SIGNAL_CONFIG,
  generateFourClassWindow,
  generateVibrationSignal,
} from './engine/signalGenerator';
import {
  applyDigitalFilter,
  extractFeatures,
} from './engine/signalProcessing';
import type {
  AppLogEntry,
  BearingCondition,
  BenchmarkConfig,
  BenchmarkReport,
  ClassifierType,
  DatasetRecord,
  EvaluationMetrics,
  FilterMode,
  GeneratedSignal,
  LiveSourceType,
  LiveStreamMetrics,
  MqttMessageRecord,
  NavSection,
  NetworkMode,
  PredictedFaultClass,
  RollingWindowMetric,
  SessionLogEntry,
  SignalConfig,
} from './engine/types';
import { BenchmarkSection } from './sections/BenchmarkSection';
import { DatasetExplorerSection } from './sections/DatasetExplorerSection';
import { ExportResultsSection } from './sections/ExportResultsSection';
import { MqttBridgeSection } from './sections/MqttBridgeSection';
import { OverviewSection } from './sections/OverviewSection';
import { SensorAcquisitionSection } from './sections/SensorAcquisitionSection';
import {
  SignalProcessingSection,
  type WindowSizeOption,
} from './sections/SignalProcessingSection';

// Inline Web Serial API type declarations so TypeScript compiles cleanly without @types/w3c-web-serial.
interface SerialOptions {
  baudRate: number;
}

interface SerialPortLike {
  readable: ReadableStream<Uint8Array> | null;
  open: (options: SerialOptions) => Promise<void>;
  close: () => Promise<void>;
  getInfo?: () => { usbVendorId?: number; usbProductId?: number };
}

interface SerialApiLike {
  requestPort: () => Promise<SerialPortLike>;
}

const RING_BUFFER_SIZE = 256;
const ROLLING_WINDOW_LIMIT = 20;
const SESSION_LOG_LIMIT = 5000;
const SERIAL_WINDOW_HOP = 32;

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

function buildLiveSignal(
  samples: number[],
  samplingRate: number,
  sourceType: LiveSourceType,
  conditionHint: BearingCondition,
  seed: number,
  timestamp: string
): GeneratedSignal {
  const shaftRpm = 1750;
  const fr = shaftRpm / 60;
  const bpfi = 5.4152 * fr;
  const bpfo = 3.5848 * fr;
  const safeFs = Math.max(100, samplingRate);
  const time = samples.map((_, i) => i / safeFs);
  const source: GeneratedSignal['source'] =
    sourceType === 'serial'
      ? 'serial-hardware'
      : sourceType === 'websocket'
      ? 'websocket-stream'
      : 'synthetic-sensor-fallback';

  return {
    config: {
      condition: conditionHint,
      samplingRate: safeFs,
      duration: samples.length / safeFs,
      noiseLevel: 0.05,
      shaftRpm,
      seed,
      severity: 1.0,
    },
    time,
    amplitude: samples,
    timestamp,
    characteristicFreqs: { fr, bpfi, bpfo },
    source,
  };
}

function parseNumericTokens(text: string): number[] {
  const parts = text.split(/[\s,;]+/);
  const out: number[] = [];
  for (const p of parts) {
    if (!p) continue;
    const n = Number(p);
    if (Number.isFinite(n)) out.push(n);
  }
  return out;
}

function parseWebSocketPayload(raw: string): { samples: number[]; fs?: number } | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    try {
      const parsed: unknown = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        const vals = parsed.filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
        return vals.length > 0 ? { samples: vals } : null;
      }
      if (parsed && typeof parsed === 'object') {
        const obj = parsed as { samples?: unknown; data?: unknown; fs?: unknown; samplingRate?: unknown };
        const arr = Array.isArray(obj.samples)
          ? obj.samples
          : Array.isArray(obj.data)
          ? obj.data
          : null;
        if (arr) {
          const vals = arr.filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
          const fsVal =
            typeof obj.fs === 'number' && Number.isFinite(obj.fs)
              ? obj.fs
              : typeof obj.samplingRate === 'number' && Number.isFinite(obj.samplingRate)
              ? obj.samplingRate
              : undefined;
          return vals.length > 0 ? { samples: vals, fs: fsVal } : null;
        }
      }
    } catch {
      // Fall through to newline float parsing
    }
  }
  const vals = parseNumericTokens(trimmed);
  return vals.length > 0 ? { samples: vals } : null;
}

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  // Signal generation state (used by Dataset Explorer and Demo Fallback)
  const [signalConfig, setSignalConfig] = useState<SignalConfig>(DEFAULT_SIGNAL_CONFIG);
  const [signal, setSignal] = useState<GeneratedSignal>(() =>
    generateVibrationSignal({
      ...DEFAULT_SIGNAL_CONFIG,
      duration: RING_BUFFER_SIZE / DEFAULT_SIGNAL_CONFIG.samplingRate,
    })
  );

  // Filter & classifier state
  const [filterMode, setFilterMode] = useState<FilterMode>('none');
  const [lowCutHz, setLowCutHz] = useState<number>(500);
  const [highCutHz, setHighCutHz] = useState<number>(3800);
  const [classifierType, setClassifierType] = useState<ClassifierType>('naive-bayes');
  const [evaluation, setEvaluation] = useState<EvaluationMetrics | null>(null);

  // Live hardware / WebSocket / Demo Fallback state
  const [sourceType, setSourceType] = useState<LiveSourceType>('demo');
  const [isConnected, setIsConnected] = useState<boolean>(true);
  const [isStreaming, setIsStreaming] = useState<boolean>(true);
  const [wsUrl, setWsUrl] = useState<string>('ws://localhost:8765');
  const [baudRate, setBaudRate] = useState<number>(115200);
  const [portLabel, setPortLabel] = useState<string>('DEMO-FALLBACK (Synthetic)');
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [packetsReceived, setPacketsReceived] = useState<number>(0);
  const [lastPacketAtMs, setLastPacketAtMs] = useState<number | null>(null);
  const [demoCondition, setDemoCondition] = useState<BearingCondition>('Normal');
  const [selectedFaultClass, setSelectedFaultClass] = useState<PredictedFaultClass>('Normal');
  const [windowSize, setWindowSize] = useState<WindowSizeOption>(1024);

  // Network link state (connected | limited | disconnected)
  const [networkMode, setNetworkMode] = useState<NetworkMode>('connected');

  // Live ring buffer (256 samples), rolling window history (20), session log
  const [ringSamples, setRingSamples] = useState<number[]>(() => {
    const init = generateVibrationSignal(
      {
        ...DEFAULT_SIGNAL_CONFIG,
        duration: 0.05,
        samplingRate: 12000,
        seed: 100,
      },
      'synthetic-sensor-fallback'
    );
    return init.amplitude.slice(-RING_BUFFER_SIZE);
  });
  const [rollingWindows, setRollingWindows] = useState<RollingWindowMetric[]>([]);
  const [sessionLog, setSessionLog] = useState<SessionLogEntry[]>([]);
  const [liveStats, setLiveStats] = useState<LiveStreamMetrics>({
    windowsProcessed: 0,
    avgEdgeLatencyMs: 0,
    totalRawBytes: 0,
    totalEdgeBytes: 0,
    lastRawBytes: 0,
    lastEdgeBytes: 0,
    bandwidthReductionPct: 0,
  });

  // Benchmark state seeded with one real initial 30-run experiment
  const [benchmarkConfig, setBenchmarkConfig] = useState<BenchmarkConfig>(
    DEFAULT_BENCHMARK_CONFIG
  );
  const [benchmark, setBenchmark] = useState<BenchmarkReport | null>(() =>
    runEdgeCloudBenchmark(DEFAULT_BENCHMARK_CONFIG)
  );

  // MQTT state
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
    makeLog('INFO', 'System', 'Initialized live Edge Predictive Maintenance workbench (Demo Fallback active).'),
    makeLog('INFO', 'Benchmark', 'Completed initial 30-iteration baseline benchmark.'),
    makeLog('INFO', 'MQTTBridge', 'Simulated local MQTT broker active on factory/motor01/bearing/features.'),
  ]);

  // Refs for hardware handles & latest state inside async callbacks
  const serialPortRef = useRef<SerialPortLike | null>(null);
  const serialReaderRef = useRef<ReadableStreamDefaultReader<Uint8Array> | null>(null);
  const serialActiveRef = useRef<boolean>(false);
  const wsRef = useRef<WebSocket | null>(null);
  const ringBufferRef = useRef<number[]>(ringSamples);
  const windowCounterRef = useRef<number>(0);
  const demoSeedRef = useRef<number>(101);
  const latencySumRef = useRef<number>(0);
  const rawBytesSumRef = useRef<number>(0);
  const edgeBytesSumRef = useRef<number>(0);

  const networkModeRef = useRef<NetworkMode>(networkMode);
  const mqttConnectedRef = useRef<boolean>(mqttConnected);
  const mqttSettingsRef = useRef(mqttSettings);
  const classifierTypeRef = useRef<ClassifierType>(classifierType);
  const demoConditionRef = useRef<BearingCondition>(demoCondition);
  const selectedFaultClassRef = useRef<PredictedFaultClass>(selectedFaultClass);
  const windowSizeRef = useRef<WindowSizeOption>(windowSize);
  const signalConfigRef = useRef<SignalConfig>(signalConfig);
  const isStreamingRef = useRef<boolean>(isStreaming);

  networkModeRef.current = networkMode;
  mqttConnectedRef.current = mqttConnected;
  mqttSettingsRef.current = mqttSettings;
  classifierTypeRef.current = classifierType;
  demoConditionRef.current = demoCondition;
  selectedFaultClassRef.current = selectedFaultClass;
  windowSizeRef.current = windowSize;
  signalConfigRef.current = signalConfig;
  isStreamingRef.current = isStreaming;

  const addLog = useCallback((level: AppLogEntry['level'], service: string, message: string) => {
    setLogs((prev) => [makeLog(level, service, message), ...prev].slice(0, 120));
  }, []);

  // Pre-warm Naive Bayes model once so live latency reflects steady-state inference
  useEffect(() => {
    getDefaultNaiveBayesModel();
  }, []);

  const processIncomingWindow = useCallback(
    (incomingSamples: number[], samplingRate: number, src: LiveSourceType) => {
      if (incomingSamples.length === 0) return;

      const t0 = performance.now();
      const nowIso = new Date().toISOString();
      const nowMs = Date.now();
      const windowId = ++windowCounterRef.current;

      const targetWinSize = windowSizeRef.current;
      // Maintain 256-sample ring buffer for Sensor Acquisition display
      const mergedRing =
        incomingSamples.length >= RING_BUFFER_SIZE
          ? incomingSamples.slice(-RING_BUFFER_SIZE)
          : [...ringBufferRef.current, ...incomingSamples].slice(-RING_BUFFER_SIZE);
      ringBufferRef.current = mergedRing;

      // Full analysis window matches the active Signal Processing Window Size (256 / 512 / 1024)
      const activeWindow =
        incomingSamples.length >= targetWinSize
          ? incomingSamples.slice(-targetWinSize)
          : mergedRing;

      const liveSig = buildLiveSignal(
        activeWindow,
        samplingRate,
        src,
        demoConditionRef.current,
        windowId,
        nowIso
      );

      // Run real DSP & 4-class fault detection math on the live window
      const { features: f } = extractFeatures(liveSig);
      const cls = classifyLiveWindow(f, classifierTypeRef.current);
      const measuredEdgeLatencyMs = Math.max(0.01, performance.now() - t0);

      const curNetMode = networkModeRef.current;
      const curMqttConnected = mqttConnectedRef.current;
      const curMqtt = mqttSettingsRef.current;

      // Real byte sizing: 16-bit raw PCM equivalent vs serialized JSON payload
      const rawBytes = activeWindow.length * 2;
      const payload: Record<string, unknown> = {
        timestamp: nowIso,
        source: src,
        window_id: windowId,
        node_id: 'edge-motor-01',
        sampling_rate_hz: samplingRate,
        raw_bytes: rawBytes,
        edge_latency_ms: Number(measuredEdgeLatencyMs.toFixed(3)),
        predicted_class: cls.predicted,
        severity: cls.severityLevel,
        network_mode: curNetMode,
        rms: Number(f.timeDomain.rms.toFixed(4)),
        variance: Number(f.timeDomain.variance.toFixed(5)),
        peak: Number(f.timeDomain.peakAbs.toFixed(4)),
        kurtosis: Number(f.timeDomain.pearsonKurtosis.toFixed(3)),
        crest_factor: Number(f.timeDomain.crestFactor.toFixed(3)),
        dominant_freq_hz: Number(f.frequencyDomain.dominantFreq.toFixed(1)),
      };

      // First pass to compute exact serialized JSON bytes including edge_bytes field
      const prelimBytes = new TextEncoder().encode(JSON.stringify({ ...payload, edge_bytes: 0 })).length;
      payload.edge_bytes = prelimBytes;
      const edgeBytes = new TextEncoder().encode(JSON.stringify(payload)).length;
      payload.edge_bytes = edgeBytes;

      // Modeled cloud RTT (paused/0 when disconnected, higher jitter when limited)
      const jitter = Math.sin(windowId * 1.7) * 6 + ((windowId * 13) % 7);
      const cloudRttMs =
        curNetMode === 'disconnected'
          ? 0
          : curNetMode === 'limited'
          ? Number(Math.max(90, 145 + jitter * 3.5).toFixed(2))
          : Number(Math.max(24, 48 + jitter).toFixed(2));

      const queuedOffline = curNetMode === 'disconnected' || !curMqttConnected;

      // Accumulate real live KPI totals
      latencySumRef.current += measuredEdgeLatencyMs;
      rawBytesSumRef.current += rawBytes;
      edgeBytesSumRef.current += edgeBytes;
      const totalRaw = rawBytesSumRef.current;
      const totalEdge = edgeBytesSumRef.current;
      const bwReductionPct = totalRaw > 0 ? ((totalRaw - totalEdge) / totalRaw) * 100 : 0;

      const logEntry: SessionLogEntry = {
        timestamp: nowIso,
        source: src,
        window_id: windowId,
        raw_bytes: rawBytes,
        edge_bytes: edgeBytes,
        edge_latency_ms: Number(measuredEdgeLatencyMs.toFixed(3)),
        cloud_rtt_ms: cloudRttMs,
        predicted_class: cls.predicted,
        network_mode: curNetMode,
        rms: Number(f.timeDomain.rms.toFixed(4)),
        variance: Number(f.timeDomain.variance.toFixed(5)),
        peak: Number(f.timeDomain.peakAbs.toFixed(4)),
        dominant_freq_hz: Number(f.frequencyDomain.dominantFreq.toFixed(1)),
      };

      const rollingMetric: RollingWindowMetric = {
        windowId,
        timestamp: nowIso,
        edgeLatencyMs: Number(measuredEdgeLatencyMs.toFixed(3)),
        cloudLatencyMs: cloudRttMs,
        rawBytes,
        edgeBytes,
        rms: logEntry.rms,
        variance: logEntry.variance,
        peak: logEntry.peak,
        dominantFreqHz: logEntry.dominant_freq_hz,
        predictedClass: cls.predicted,
        networkMode: curNetMode,
        queuedOffline,
      };

      const mqttRecord: MqttMessageRecord = {
        id: `${nowMs}-${windowId}`,
        timestamp: nowIso,
        topic: curMqtt.topic,
        qos: curMqtt.qos,
        direction: queuedOffline ? 'publish' : 'subscribe',
        mode: curMqtt.mode,
        bytes: edgeBytes,
        payload,
      };

      setRingSamples(mergedRing);
      setSignal(liveSig);
      setPacketsReceived((p) => p + 1);
      setLastPacketAtMs(nowMs);
      setRollingWindows((prev) => [...prev, rollingMetric].slice(-ROLLING_WINDOW_LIMIT));
      setSessionLog((prev) => {
        const next = [...prev, logEntry];
        return next.length > SESSION_LOG_LIMIT ? next.slice(-SESSION_LOG_LIMIT) : next;
      });
      setLiveStats({
        windowsProcessed: windowId,
        avgEdgeLatencyMs: latencySumRef.current / windowId,
        totalRawBytes: totalRaw,
        totalEdgeBytes: totalEdge,
        lastRawBytes: rawBytes,
        lastEdgeBytes: edgeBytes,
        bandwidthReductionPct: bwReductionPct,
      });

      if (queuedOffline) {
        setOfflineQueue((prev) => [mqttRecord, ...prev].slice(0, 200));
      } else {
        setMqttMessages((prev) => [mqttRecord, ...prev].slice(0, 60));
      }
    },
    []
  );

  // Stop any active hardware serial / WebSocket handle
  const cleanupActiveTransport = useCallback(async () => {
    serialActiveRef.current = false;
    if (serialReaderRef.current) {
      try {
        await serialReaderRef.current.cancel();
      } catch {
        // Ignore cancel errors on already closed reader
      }
      serialReaderRef.current = null;
    }
    if (serialPortRef.current) {
      try {
        await serialPortRef.current.close();
      } catch {
        // Ignore close errors on disconnected hardware
      }
      serialPortRef.current = null;
    }
    if (wsRef.current) {
      try {
        wsRef.current.onopen = null;
        wsRef.current.onmessage = null;
        wsRef.current.onerror = null;
        wsRef.current.onclose = null;
        wsRef.current.close();
      } catch {
        // Ignore socket close errors
      }
      wsRef.current = null;
    }
  }, []);

  // Ensure hardware handles close cleanly on unmount
  useEffect(() => {
    return () => {
      void cleanupActiveTransport();
    };
  }, [cleanupActiveTransport]);

  // Demo Simulation Fallback streaming loop (strictly labeled as fallback)
  useEffect(() => {
    if (sourceType !== 'demo' || !isConnected || !isStreaming) return;
    const timer = window.setInterval(() => {
      const seed = demoSeedRef.current++;
      const cfg = signalConfigRef.current;
      const chunk = generateFourClassWindow(
        selectedFaultClassRef.current,
        windowSizeRef.current,
        12000,
        seed,
        cfg.noiseLevel,
        cfg.shaftRpm,
        cfg.severity,
        'synthetic-sensor-fallback'
      );
      processIncomingWindow(chunk.amplitude, 12000, 'demo');
    }, 360);
    return () => window.clearInterval(timer);
  }, [sourceType, isConnected, isStreaming, processIncomingWindow]);

  // Connect Arduino (USB Serial) via Web Serial API at selected baud rate (default 115200)
  const handleConnectArduinoSerial = async () => {
    setConnectionError(null);
    const serialApi = (navigator as unknown as { serial?: SerialApiLike }).serial;
    if (!serialApi) {
      const msg =
        'Web Serial API is unavailable in this browser. Use Chrome or Edge over HTTPS/localhost, or stay on Demo Simulation Fallback.';
      setConnectionError(msg);
      addLog('WARN', 'DataAcquisition', msg);
      return;
    }

    await cleanupActiveTransport();
    try {
      const port = await serialApi.requestPort();
      await port.open({ baudRate });
      serialPortRef.current = port;
      serialActiveRef.current = true;

      const info = port.getInfo?.();
      const label = info?.usbVendorId
        ? `USB Serial ${info.usbVendorId.toString(16).toUpperCase()} @ ${baudRate}`
        : `Arduino USB Serial @ ${baudRate}`;
      setSourceType('serial');
      setPortLabel(label);
      setIsConnected(true);
      setIsStreaming(true);
      addLog('INFO', 'DataAcquisition', `Connected ${label}. Reading newline-separated floats.`);

      if (port.readable) {
        const reader = port.readable.getReader();
        serialReaderRef.current = reader;
        const decoder = new TextDecoder();
        let lineBuffer = '';
        let sampleAccum: number[] = [];

        void (async () => {
          try {
            while (serialActiveRef.current) {
              const { value, done } = await reader.read();
              if (done) break;
              if (!value) continue;
              lineBuffer += decoder.decode(value, { stream: true });
              const lines = lineBuffer.split(/\r?\n/);
              lineBuffer = lines.pop() ?? '';

              for (const line of lines) {
                const nums = parseNumericTokens(line);
                if (nums.length > 0) {
                  sampleAccum.push(...nums);
                }
              }

              if (sampleAccum.length >= SERIAL_WINDOW_HOP) {
                const batch = sampleAccum.splice(0, sampleAccum.length);
                if (isStreamingRef.current) {
                  processIncomingWindow(batch, 12000, 'serial');
                }
              }
            }
          } catch (err) {
            if (serialActiveRef.current) {
              const msg = err instanceof Error ? err.message : 'Serial stream interrupted';
              setConnectionError(`Serial read error: ${msg}`);
              setIsConnected(false);
              addLog('ERROR', 'DataAcquisition', `Serial read error: ${msg}`);
            }
          } finally {
            try {
              reader.releaseLock();
            } catch {
              // Ignore
            }
          }
        })();
      }
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'No port selected';
      const msg = `Arduino USB Serial connection cancelled or failed (${detail}).`;
      setConnectionError(msg);
      addLog('WARN', 'DataAcquisition', msg);
    }
  };

  // Connect Python WebSocket (ws://localhost:8765) for real CWRU 12 kHz .mat window arrays
  const handleConnectWebSocket = async (targetUrl?: string) => {
    const url = (targetUrl ?? wsUrl).trim();
    setWsUrl(url);
    setConnectionError(null);
    await cleanupActiveTransport();

    try {
      const ws = new WebSocket(url);
      wsRef.current = ws;
      setSourceType('websocket');
      setPortLabel(url);
      setIsConnected(false);

      ws.onopen = () => {
        setIsConnected(true);
        setIsStreaming(true);
        setConnectionError(null);
        addLog('INFO', 'DataAcquisition', `Connected Python WebSocket stream at ${url}.`);
      };

      ws.onmessage = (event) => {
        if (!isStreamingRef.current) return;
        if (typeof event.data !== 'string') return;
        const parsed = parseWebSocketPayload(event.data);
        if (parsed && parsed.samples.length > 0) {
          processIncomingWindow(parsed.samples, parsed.fs ?? 12000, 'websocket');
        }
      };

      ws.onerror = () => {
        const msg = `WebSocket connection error on ${url}. Ensure your local Python CWRU streamer is running on that port.`;
        setConnectionError(msg);
        setIsConnected(false);
        addLog('WARN', 'DataAcquisition', msg);
      };

      ws.onclose = () => {
        if (wsRef.current === ws) {
          setIsConnected(false);
          addLog('WARN', 'DataAcquisition', `WebSocket closed (${url}).`);
        }
      };
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Invalid WebSocket URL';
      const msg = `Failed to open WebSocket (${detail}).`;
      setConnectionError(msg);
      setIsConnected(false);
      addLog('ERROR', 'DataAcquisition', msg);
    }
  };

  // Activate labeled Demo Simulation Fallback
  const handleEnableDemoFallback = async () => {
    await cleanupActiveTransport();
    setConnectionError(null);
    setSourceType('demo');
    setPortLabel('DEMO-FALLBACK (Synthetic)');
    setIsConnected(true);
    setIsStreaming(true);
    addLog('INFO', 'DataAcquisition', 'Switched to Demo Simulation Fallback (synthetic waveform stream).');
  };

  const handleDisconnectSource = async () => {
    await cleanupActiveTransport();
    setIsStreaming(false);
    setIsConnected(false);
    addLog('INFO', 'DataAcquisition', 'Active data ingestion channel disconnected.');
  };

  const handleToggleStream = () => {
    setIsStreaming((prev) => {
      const next = !prev;
      addLog('INFO', 'DataAcquisition', next ? 'Resumed live stream processing.' : 'Paused live stream processing.');
      return next;
    });
  };

  const handleSetNetworkMode = useCallback(
    (mode: NetworkMode) => {
      setNetworkMode(mode);
      if (mode === 'disconnected') {
        setMqttConnected(false);
        addLog('WARN', 'Network', 'Simulated network disconnect: Edge → Cloud link offline, buffering locally.');
      } else if (mode === 'limited') {
        setMqttConnected(true);
        addLog('WARN', 'Network', 'Simulated limited uplink: elevated RTT and jitter active.');
      } else {
        setMqttConnected(true);
        setOfflineQueue((queued) => {
          if (queued.length > 0) {
            const flushed = queued.map((q) => ({
              ...q,
              direction: 'subscribe' as const,
            }));
            setMqttMessages((prev) => [...flushed, ...prev].slice(0, 60));
            addLog('INFO', 'Network', `Network restored: flushed ${queued.length} queued Edge telemetry packets to Cloud.`);
          } else {
            addLog('INFO', 'Network', 'Network restored: Edge → Cloud link connected.');
          }
          return [];
        });
      }
    },
    [addLog]
  );

  // Real-time derived signal processing & local 4-class edge classification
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

  const liveClassification = useMemo(
    () => classifyLiveWindow(features, classifierType),
    [features, classifierType]
  );

  const runtimeMemory = useMemo(() => readRuntimeMemoryMb(), []);

  const handleSelectFaultClass = useCallback(
    (cls: PredictedFaultClass) => {
      setSelectedFaultClass(cls);
      if (cls !== 'Rolling Element Fault') {
        setDemoCondition(cls);
      }
      // Immediately recompute a live window for crisp visual response
      const seed = demoSeedRef.current++;
      const cfg = signalConfigRef.current;
      const fresh = generateFourClassWindow(
        cls,
        windowSizeRef.current,
        12000,
        seed,
        cfg.noiseLevel,
        cfg.shaftRpm,
        cfg.severity,
        'synthetic-sensor-fallback'
      );
      processIncomingWindow(fresh.amplitude, 12000, sourceType === 'demo' ? 'demo' : sourceType);
    },
    [processIncomingWindow, sourceType]
  );

  const handleSendToProcessing = useCallback(
    (cls: PredictedFaultClass, noiseLevel: number, shaftRpm: number, severity: number) => {
      setSelectedFaultClass(cls);
      if (cls !== 'Rolling Element Fault') {
        setDemoCondition(cls);
      }
      setSignalConfig((prev) => ({ ...prev, noiseLevel, shaftRpm, severity }));
      const seed = demoSeedRef.current++;
      const fresh = generateFourClassWindow(
        cls,
        windowSizeRef.current,
        12000,
        seed,
        noiseLevel,
        shaftRpm,
        severity,
        'synthetic-cwru-inspired'
      );
      const { features: f } = extractFeatures(fresh);
      const rec: DatasetRecord = {
        id: `${Date.now()}-${seed}`,
        condition: cls === 'Rolling Element Fault' ? 'Outer Race Fault' : cls,
        samplingRate: 12000,
        duration: windowSizeRef.current / 12000,
        noiseLevel,
        seed,
        rms: f.timeDomain.rms,
        pearsonKurtosis: f.timeDomain.pearsonKurtosis,
        excessKurtosis: f.timeDomain.excessKurtosis,
        crestFactor: f.timeDomain.crestFactor,
        dominantFreq: f.frequencyDomain.dominantFreq,
        sampleCount: fresh.amplitude.length,
        timestamp: fresh.timestamp,
      };
      setDatasetRecords((prev) => [rec, ...prev].slice(0, 25));
      processIncomingWindow(fresh.amplitude, 12000, 'demo');
      setActiveSection('processing');
      addLog('INFO', 'DatasetExplorer', `Loaded ${cls} (${windowSizeRef.current} samples @ 12 kHz) into Signal Processing.`);
    },
    [processIncomingWindow, addLog]
  );

  const handleChangeWindowSize = useCallback(
    (size: WindowSizeOption) => {
      setWindowSize(size);
      windowSizeRef.current = size;
      const seed = demoSeedRef.current++;
      const cfg = signalConfigRef.current;
      const fresh = generateFourClassWindow(
        selectedFaultClassRef.current,
        size,
        12000,
        seed,
        cfg.noiseLevel,
        cfg.shaftRpm,
        cfg.severity,
        'synthetic-sensor-fallback'
      );
      processIncomingWindow(fresh.amplitude, 12000, 'demo');
      addLog('INFO', 'SignalProcessing', `Switched live window size to ${size} samples.`);
    },
    [processIncomingWindow, addLog]
  );

  const handleGenerateDataset = () => {
    const nextSig = generateVibrationSignal(signalConfig);
    setSignal(nextSig);
    setRingSamples(nextSig.amplitude.slice(-RING_BUFFER_SIZE));
    ringBufferRef.current = nextSig.amplitude.slice(-RING_BUFFER_SIZE);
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
    handleSetNetworkMode('connected');
  };

  const handleMqttDisconnect = () => {
    handleSetNetworkMode('disconnected');
  };

  const handleMqttPublish = (payload: Record<string, unknown>) => {
    const bytes = new TextEncoder().encode(JSON.stringify(payload)).length;
    const isOffline = networkMode === 'disconnected' || !mqttConnected;
    const msg: MqttMessageRecord = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      topic: mqttSettings.topic,
      qos: mqttSettings.qos,
      direction: isOffline ? 'publish' : 'subscribe',
      mode: mqttSettings.mode,
      bytes,
      payload,
    };
    if (!isOffline) {
      setMqttMessages((prev) => [msg, ...prev].slice(0, 60));
      addLog('INFO', 'MQTTBridge', `Published ${bytes} B live JSON payload to ${mqttSettings.topic}.`);
    } else {
      setOfflineQueue((prev) => [msg, ...prev].slice(0, 200));
      addLog('WARN', 'MQTTBridge', `Network offline: queued ${bytes} B telemetry packet in local Edge buffer.`);
    }
  };

  const handleQuickExportJson = () => {
    const summary = {
      generated_at: new Date().toISOString(),
      source_type: sourceType,
      network_mode: networkMode,
      live_stats: liveStats,
      signal_config: signal.config,
      features,
      classification: liveClassification,
      session_log_count: sessionLog.length,
      session_log: sessionLog,
    };
    downloadTextFile(
      'edge_pdm_session_snapshot.json',
      JSON.stringify(summary, null, 2),
      'application/json'
    );
    addLog('INFO', 'Export', `Exported edge_pdm_session_snapshot.json (${sessionLog.length} live windows).`);
  };

  return (
    <div className="min-h-screen flex bg-[#1a1f36] text-[#e8edf5]">
      <Sidebar
        activeSection={activeSection}
        onSelect={setActiveSection}
        onOpenReport={() => setReportOpen(true)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        mqttConnected={mqttConnected && networkMode !== 'disconnected'}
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
              liveClassification={liveClassification}
              benchmark={benchmark}
              liveStats={liveStats}
              isConnected={isConnected}
              isStreaming={isStreaming}
              sourceType={sourceType}
              networkMode={networkMode}
              edgeQueueCount={offlineQueue.length}
              mqttConnected={mqttConnected && networkMode !== 'disconnected'}
              mqttMode={mqttSettings.mode}
              mqttMessageCount={mqttMessages.length}
              cpuPct={benchmark?.systemCpuPct ?? 12.4}
              memoryMb={benchmark?.systemMemoryMb ?? runtimeMemory.value}
              memoryEstimated={runtimeMemory.isEstimated}
              logs={logs}
              onSetNetworkMode={handleSetNetworkMode}
              onNavigate={setActiveSection}
              onOpenReport={() => setReportOpen(true)}
            />
          )}

          {activeSection === 'dataset' && (
            <DatasetExplorerSection
              config={signalConfig}
              selectedClass={selectedFaultClass}
              records={datasetRecords}
              onChangeConfig={setSignalConfig}
              onSelectClass={handleSelectFaultClass}
              onSendToProcessing={handleSendToProcessing}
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
              liveClassification={liveClassification}
              evaluation={evaluation}
              windowSize={windowSize}
              selectedFaultClass={selectedFaultClass}
              liveStats={liveStats}
              isConnected={isConnected}
              isStreaming={isStreaming}
              sourceType={sourceType}
              onChangeWindowSize={handleChangeWindowSize}
              onChangeFaultClass={handleSelectFaultClass}
              onToggleStream={handleToggleStream}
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
            <PlannedOverlay
              title="Sensor Acquisition"
              description="Live USB Serial (Arduino / ESP32 at 115200 baud) and Python WebSocket ingestion for real hardware vibration streams."
              onNavigate={setActiveSection}
            >
              <div className="space-y-6 p-5">
                <div className="grid grid-cols-4 gap-4">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="h-24 rounded-lg border border-[#313b61] bg-[#222946] p-4 space-y-2">
                      <div className="h-3 w-20 rounded bg-[#313b61]" />
                      <div className="h-6 w-28 rounded bg-[#38bdf8]/20" />
                      <div className="h-2.5 w-24 rounded bg-[#313b61]/70" />
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-12 gap-6">
                  <div className="col-span-4 h-[420px] rounded-lg border border-[#313b61] bg-[#222946] p-5 space-y-4">
                    <div className="h-4 w-40 rounded bg-[#313b61]" />
                    <div className="h-24 rounded bg-[#131728]" />
                    <div className="h-24 rounded bg-[#131728]" />
                    <div className="h-24 rounded bg-[#131728]" />
                  </div>
                  <div className="col-span-8 h-[420px] rounded-lg border border-[#313b61] bg-[#222946] p-5 space-y-4">
                    <div className="h-4 w-56 rounded bg-[#313b61]" />
                    <div className="h-[320px] rounded bg-[#131728] flex items-center justify-center">
                      <div className="h-24 w-[90%] rounded bg-gradient-to-r from-[#38bdf8]/15 via-[#10b981]/15 to-[#38bdf8]/15" />
                    </div>
                  </div>
                </div>
              </div>
            </PlannedOverlay>
          )}

          {activeSection === 'mqtt' && (
            <PlannedOverlay
              title="MQTT Bridge"
              description="Compact JSON publish/subscribe telemetry bridge with Mosquitto broker integration and automatic offline Edge queueing."
              onNavigate={setActiveSection}
            >
              <div className="grid grid-cols-12 gap-6 p-5">
                <div className="col-span-4 h-[460px] rounded-lg border border-[#313b61] bg-[#222946] p-5 space-y-4">
                  <div className="h-4 w-44 rounded bg-[#313b61]" />
                  <div className="h-10 rounded bg-[#f43f5e]/20" />
                  <div className="h-10 rounded bg-[#131728]" />
                  <div className="h-10 rounded bg-[#131728]" />
                  <div className="h-10 rounded bg-[#131728]" />
                  <div className="h-10 rounded bg-[#38bdf8]/20" />
                </div>
                <div className="col-span-8 h-[460px] rounded-lg border border-[#313b61] bg-[#222946] p-5 space-y-4">
                  <div className="h-4 w-56 rounded bg-[#313b61]" />
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-28 rounded border border-[#313b61] bg-[#131728] p-4 space-y-2">
                      <div className="h-3 w-48 rounded bg-[#38bdf8]/25" />
                      <div className="h-2.5 w-3/4 rounded bg-[#313b61]" />
                      <div className="h-2.5 w-1/2 rounded bg-[#313b61]" />
                    </div>
                  ))}
                </div>
              </div>
            </PlannedOverlay>
          )}

          {activeSection === 'benchmark' && (
            <PlannedOverlay
              title="Edge vs Cloud"
              description="Side-by-side Edge compute vs simulated Cloud RTT latency benchmarking, rolling telemetry trends, and packet-loss analysis."
              onNavigate={setActiveSection}
            >
              <div className="space-y-6 p-5">
                <div className="grid grid-cols-4 gap-4">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="h-24 rounded-lg border border-[#313b61] bg-[#222946] p-4 space-y-2">
                      <div className="h-3 w-24 rounded bg-[#313b61]" />
                      <div className="h-6 w-20 rounded bg-[#f59e0b]/20" />
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-6">
                  <div className="h-[300px] rounded-lg border border-[#313b61] bg-[#222946] p-5">
                    <div className="h-full rounded bg-[#131728] flex items-end gap-4 p-6">
                      {[30, 55, 40, 75, 60, 85, 50].map((h, idx) => (
                        <div key={idx} className="flex-1 rounded-t bg-[#38bdf8]/25" style={{ height: `${h}%` }} />
                      ))}
                    </div>
                  </div>
                  <div className="h-[300px] rounded-lg border border-[#313b61] bg-[#222946] p-5">
                    <div className="h-full rounded bg-[#131728] flex items-end gap-4 p-6">
                      {[65, 35, 80, 45, 70, 30, 60].map((h, idx) => (
                        <div key={idx} className="flex-1 rounded-t bg-[#f59e0b]/25" style={{ height: `${h}%` }} />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </PlannedOverlay>
          )}

          {activeSection === 'export' && (
            <PlannedOverlay
              title="Export Results"
              description="One-click CSV and JSON session log exports, reproducible benchmark snapshots, and downloadable Python/Docker deployment kit."
              onNavigate={setActiveSection}
            >
              <div className="space-y-6 p-5">
                <div className="grid grid-cols-3 gap-4">
                  {[1, 2, 3, 4, 5, 6].map((i) => (
                    <div key={i} className="h-36 rounded-lg border border-[#313b61] bg-[#222946] p-5 flex flex-col justify-between">
                      <div className="space-y-2">
                        <div className="h-4 w-36 rounded bg-[#313b61]" />
                        <div className="h-3 w-full rounded bg-[#313b61]/60" />
                        <div className="h-3 w-2/3 rounded bg-[#313b61]/60" />
                      </div>
                      <div className="h-8 w-24 self-end rounded bg-[#38bdf8]/25" />
                    </div>
                  ))}
                </div>
                <div className="h-48 rounded-lg border border-[#313b61] bg-[#222946] p-5 space-y-3">
                  <div className="h-4 w-48 rounded bg-[#313b61]" />
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="h-6 rounded bg-[#131728]" />
                  ))}
                </div>
              </div>
            </PlannedOverlay>
          )}
        </main>
      </div>

      <ReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        sessionLog={sessionLog}
        liveStats={liveStats}
        isConnected={isConnected}
        sourceType={sourceType}
        networkMode={networkMode}
        activeFault={liveClassification.predicted}
        edgeQueueCount={offlineQueue.length}
      />
    </div>
  );
}
