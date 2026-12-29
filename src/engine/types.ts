export type BearingCondition = 'Normal' | 'Inner Race Fault' | 'Outer Race Fault';

export type PredictedFaultClass = BearingCondition | 'Rolling Element Fault';

export type LiveSourceType = 'serial' | 'websocket' | 'demo';

export type NetworkMode = 'connected' | 'limited' | 'disconnected';

export type NavSection =
  | 'overview'
  | 'dataset'
  | 'processing'
  | 'sensor'
  | 'mqtt'
  | 'benchmark'
  | 'export';

export type FilterMode = 'none' | 'bandpass' | 'highpass' | 'lowpass';

export type ClassifierType = 'naive-bayes' | 'rule-based';

export interface SignalConfig {
  condition: BearingCondition;
  samplingRate: number; // Hz
  duration: number; // seconds
  noiseLevel: number; // standard deviation in g
  shaftRpm: number; // rotational speed
  seed: number;
  severity: number; // 0.5 - 1.5 multiplier
}

export interface GeneratedSignal {
  config: SignalConfig;
  time: number[]; // seconds
  amplitude: number[]; // acceleration (g)
  timestamp: string;
  characteristicFreqs: {
    fr: number; // shaft frequency (Hz)
    bpfi: number; // ball pass frequency inner race (Hz)
    bpfo: number; // ball pass frequency outer race (Hz)
  };
  source:
    | 'synthetic-cwru-inspired'
    | 'serial-hardware'
    | 'websocket-stream'
    | 'synthetic-sensor-fallback';
}

export interface TimeDomainFeatures {
  rms: number;
  variance: number;
  mean: number;
  std: number;
  peakAbs: number;
  peakToPeak: number;
  pearsonKurtosis: number; // Normal Gaussian ≈ 3.0
  excessKurtosis: number; // Pearson - 3.0 (Normal Gaussian ≈ 0.0)
  crestFactor: number;
  skewness: number;
  shapeFactor: number;
  energy: number;
}

export interface FrequencySpectrum {
  frequencies: number[]; // Hz
  magnitudes: number[]; // single-sided amplitude
  dominantFreq: number; // Hz
  dominantMagnitude: number;
  spectralEnergy: number;
  spectralCentroid: number;
  resonanceBandRatio: number; // energy in 1200-4000 Hz / total
  lowBandEnergy: number;
  midBandEnergy: number;
  highBandEnergy: number;
  windowSize: number;
}

export interface ExtractedFeatures {
  conditionHint?: BearingCondition;
  timestamp: string;
  samplingRate: number;
  sampleCount: number;
  timeDomain: TimeDomainFeatures;
  frequencyDomain: {
    dominantFreq: number;
    dominantMagnitude: number;
    spectralEnergy: number;
    spectralCentroid: number;
    resonanceBandRatio: number;
    lowBandEnergy: number;
    midBandEnergy: number;
    highBandEnergy: number;
  };
}

export interface ClassificationResult {
  predicted: BearingCondition;
  model: ClassifierType;
  /** Probabilities are populated ONLY for the probabilistic Gaussian Naive Bayes model */
  probabilities: Record<BearingCondition, number> | null;
  rationale: string[];
  severityLevel: 'Nominal' | 'Warning' | 'Critical';
  edgeLatencyMs: number;
}

export interface LiveClassificationResult {
  predicted: PredictedFaultClass;
  baseCondition: BearingCondition;
  model: ClassifierType;
  probabilities: Record<BearingCondition, number> | null;
  rationale: string[];
  severityLevel: 'Nominal' | 'Warning' | 'Critical';
  edgeLatencyMs: number;
}

export interface SessionLogEntry {
  timestamp: string;
  source: LiveSourceType;
  window_id: number;
  raw_bytes: number;
  edge_bytes: number;
  edge_latency_ms: number;
  cloud_rtt_ms: number;
  predicted_class: PredictedFaultClass;
  network_mode: NetworkMode;
  rms: number;
  variance: number;
  peak: number;
  dominant_freq_hz: number;
}

export interface RollingWindowMetric {
  windowId: number;
  timestamp: string;
  edgeLatencyMs: number;
  cloudLatencyMs: number;
  rawBytes: number;
  edgeBytes: number;
  rms: number;
  variance: number;
  peak: number;
  dominantFreqHz: number;
  predictedClass: PredictedFaultClass;
  networkMode: NetworkMode;
  queuedOffline: boolean;
}

export interface EvaluationMetrics {
  model: ClassifierType;
  trainCount: number;
  testCount: number;
  seed: number;
  classes: BearingCondition[];
  confusionMatrix: number[][]; // rows = actual, cols = predicted
  accuracy: number;
  macroPrecision: number;
  macroRecall: number;
  macroF1: number;
  perClass: Record<
    BearingCondition,
    { precision: number; recall: number; f1: number; support: number }
  >;
}

export interface MqttMessageRecord {
  id: string;
  timestamp: string;
  topic: string;
  qos: 0 | 1 | 2;
  direction: 'publish' | 'subscribe';
  mode: 'simulated' | 'broker';
  bytes: number;
  payload: Record<string, unknown>;
}

export interface BenchmarkConfig {
  condition: BearingCondition;
  samplingRate: number;
  duration: number;
  noiseLevel: number;
  repetitions: number; // >= 30 recommended
  simulatedLatencyMs: number; // one-way mean network latency (ms)
  latencyJitterMs: number; // +/- std variation (ms)
  cloudProcessingDelayMs: number; // simulated remote compute overhead (ms)
  packetLossPct: number; // 0-25%
  seed: number;
  payloadRecordsPerSec: number;
}

export interface BenchmarkSample {
  iteration: number;
  edgeComputeMs: number;
  cloudComputeMs: number;
  networkDelayMs: number; // round-trip simulated delay
  cloudEndToEndMs: number; // networkDelayMs + cloudComputeMs
  packetDropped: boolean;
  rawBytes: number;
  featureBytes: number;
  predictedCondition: BearingCondition;
}

export interface StatSummary {
  mean: number;
  median: number;
  std: number;
  min: number;
  max: number;
  p95: number;
}

export interface BandwidthAnalysis {
  samplingRateHz: number;
  bitDepth: number;
  channels: number;
  recordsPerSec: number;
  rawPayloadBytesPerRecord: number;
  mqttOverheadBytesPerPacket: number;
  rawBitsPerSec: number;
  rawBytesPerSec: number;
  rawKBPerSec: number;
  rawMBPerHour: number;
  processedBitsPerSec: number;
  processedBytesPerSec: number;
  processedKBPerSec: number;
  processedMBPerHour: number;
  savingsPercent: number;
  compressionRatio: number;
  assumptions: string[];
}

export interface BenchmarkReport {
  config: BenchmarkConfig;
  timestamp: string;
  samples: BenchmarkSample[];
  deliveredCount: number;
  droppedCount: number;
  edgeStats: StatSummary;
  cloudComputeStats: StatSummary;
  networkStats: StatSummary;
  cloudEndToEndStats: StatSummary;
  bandwidth: BandwidthAnalysis;
  systemCpuPct: number;
  systemMemoryMb: number;
}

export interface AppLogEntry {
  id: string;
  timestamp: string;
  level: 'INFO' | 'WARN' | 'ERROR';
  service: string;
  message: string;
}

export interface DatasetRecord {
  id: string;
  condition: BearingCondition;
  samplingRate: number;
  duration: number;
  noiseLevel: number;
  seed: number;
  rms: number;
  pearsonKurtosis: number;
  excessKurtosis: number;
  crestFactor: number;
  dominantFreq: number;
  sampleCount: number;
  timestamp: string;
}

export interface LiveStreamMetrics {
  windowsProcessed: number;
  avgEdgeLatencyMs: number;
  totalRawBytes: number;
  totalEdgeBytes: number;
  lastRawBytes: number;
  lastEdgeBytes: number;
  bandwidthReductionPct: number;
}
