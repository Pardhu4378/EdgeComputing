import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SIGNAL_CONFIG,
  generateVibrationSignal,
} from './signalGenerator';
import {
  applyDigitalFilter,
  computeFFTSpectrum,
  computeTimeDomainFeatures,
  extractFeatures,
} from './signalProcessing';
import { classifyBearingCondition, evaluateClassifier } from './faultDetection';
import {
  computeBandwidthAnalysis,
  computeStatSummary,
  DEFAULT_BENCHMARK_CONFIG,
  runEdgeCloudBenchmark,
} from './benchmark';

test('signal generator is deterministic for identical seeds', () => {
  const a = generateVibrationSignal({ ...DEFAULT_SIGNAL_CONFIG, seed: 12345 });
  const b = generateVibrationSignal({ ...DEFAULT_SIGNAL_CONFIG, seed: 12345 });
  assert.equal(a.amplitude.length, b.amplitude.length);
  assert.deepEqual(a.amplitude.slice(0, 50), b.amplitude.slice(0, 50));
});

test('faulty bearings produce higher RMS and kurtosis than Normal', () => {
  const normal = generateVibrationSignal({
    ...DEFAULT_SIGNAL_CONFIG,
    condition: 'Normal',
    seed: 10,
  });
  const irf = generateVibrationSignal({
    ...DEFAULT_SIGNAL_CONFIG,
    condition: 'Inner Race Fault',
    seed: 10,
  });
  const orf = generateVibrationSignal({
    ...DEFAULT_SIGNAL_CONFIG,
    condition: 'Outer Race Fault',
    seed: 10,
  });

  const fn = computeTimeDomainFeatures(normal.amplitude);
  const fi = computeTimeDomainFeatures(irf.amplitude);
  const fo = computeTimeDomainFeatures(orf.amplitude);

  assert.ok(fi.rms > fn.rms * 1.5, `Expected IRF RMS (${fi.rms}) > 1.5x Normal (${fn.rms})`);
  assert.ok(fo.rms > fn.rms * 1.5, `Expected ORF RMS (${fo.rms}) > 1.5x Normal (${fn.rms})`);
  assert.ok(fi.pearsonKurtosis > fn.pearsonKurtosis, 'Expected IRF kurtosis > Normal');
  assert.ok(
    Math.abs(fn.pearsonKurtosis - fn.excessKurtosis - 3) < 1e-9,
    'Excess kurtosis must equal Pearson kurtosis - 3'
  );
});

test('FFT accurately recovers pure sine wave frequency', () => {
  const fs = 4096;
  const targetFreq = 256;
  const samples = Array.from({ length: 1024 }, (_, i) =>
    Math.sin((2 * Math.PI * targetFreq * i) / fs)
  );
  const spec = computeFFTSpectrum(samples, fs);
  assert.ok(
    Math.abs(spec.dominantFreq - targetFreq) <= 4,
    `Expected dominant freq near ${targetFreq} Hz, got ${spec.dominantFreq}`
  );
  assert.ok(spec.dominantMagnitude > 0.85, `Expected magnitude near 1.0, got ${spec.dominantMagnitude}`);
});

test('bandpass filter attenuates out-of-band DC/low frequency signal', () => {
  const fs = 12000;
  const lowFreq = Array.from({ length: 1024 }, (_, i) =>
    Math.sin((2 * Math.PI * 30 * i) / fs)
  );
  const filtered = applyDigitalFilter(lowFreq, fs, 'bandpass', 500, 3800);
  const rawRms = computeTimeDomainFeatures(lowFreq).rms;
  const filtRms = computeTimeDomainFeatures(filtered.slice(128)).rms;
  assert.ok(filtRms < rawRms * 0.2, `Expected bandpass attenuation, raw=${rawRms} filt=${filtRms}`);
});

test('Naive Bayes returns normalized probabilities while Rule-Based omits them', () => {
  const sig = generateVibrationSignal({
    ...DEFAULT_SIGNAL_CONFIG,
    condition: 'Inner Race Fault',
    seed: 99,
  });
  const { features } = extractFeatures(sig);
  const nb = classifyBearingCondition(features, 'naive-bayes');
  assert.ok(nb.probabilities !== null);
  const sum =
    nb.probabilities!.Normal +
    nb.probabilities!['Inner Race Fault'] +
    nb.probabilities!['Outer Race Fault'];
  assert.ok(Math.abs(sum - 1) < 1e-6);

  const rb = classifyBearingCondition(features, 'rule-based');
  assert.equal(rb.probabilities, null);
});

test('leakage-free classifier evaluation achieves strong accuracy on synthetic test set', () => {
  const metrics = evaluateClassifier('naive-bayes', 20, 12000, 505);
  assert.equal(metrics.testCount, 60);
  assert.ok(metrics.accuracy >= 0.85, `Expected >= 0.85 accuracy, got ${metrics.accuracy}`);
  const rowSums = metrics.confusionMatrix.map((row) => row.reduce((a, b) => a + b, 0));
  assert.deepEqual(rowSums, [20, 20, 20]);
});

test('bandwidth analysis matches analytical 20kHz 16-bit calculation', () => {
  const bw = computeBandwidthAnalysis({
    samplingRateHz: 20000,
    bitDepth: 16,
    channels: 1,
    recordsPerSec: 10,
    rawPayloadBytesPerRecord: 280,
    mqttOverheadBytesPerPacket: 68,
  });
  assert.equal(bw.rawBitsPerSec, 320000);
  assert.equal(bw.rawBytesPerSec, 40000);
  assert.ok(Math.abs(bw.rawKBPerSec - 39.0625) < 1e-4);
  assert.ok(Math.abs(bw.rawMBPerHour - 137.3291) < 0.01);
  assert.equal(bw.processedBytesPerSec, 3480);
  assert.ok(bw.savingsPercent > 90);
});

test('benchmark produces valid statistical summaries and repeated samples', () => {
  const report = runEdgeCloudBenchmark({
    ...DEFAULT_BENCHMARK_CONFIG,
    repetitions: 30,
  });
  assert.equal(report.samples.length, 30);
  assert.ok(report.edgeStats.min <= report.edgeStats.median);
  assert.ok(report.edgeStats.median <= report.edgeStats.max);
  assert.ok(report.cloudEndToEndStats.mean > report.edgeStats.mean);

  const summary = computeStatSummary([10, 20, 30, 40]);
  assert.equal(summary.mean, 25);
  assert.equal(summary.median, 25);
  assert.equal(summary.min, 10);
  assert.equal(summary.max, 40);
});

test('computeTimeDomainFeatures reports accurate variance and classifyLiveWindow returns 4-class shape', async () => {
  const { classifyLiveWindow } = await import('./faultDetection');
  const feats = computeTimeDomainFeatures([-1, 1, -1, 1]);
  assert.ok(Math.abs(feats.variance - 1.0) < 1e-9, `Expected variance=1.0, got ${feats.variance}`);

  const sig = generateVibrationSignal({
    ...DEFAULT_SIGNAL_CONFIG,
    condition: 'Normal',
    seed: 202,
  });
  const { features } = extractFeatures(sig);
  const live = classifyLiveWindow(features, 'naive-bayes');
  assert.ok(
    ['Normal', 'Inner Race Fault', 'Outer Race Fault', 'Rolling Element Fault'].includes(
      live.predicted
    )
  );
  assert.ok(live.edgeLatencyMs >= 0);
});
