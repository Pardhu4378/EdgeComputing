import type { BearingCondition, GeneratedSignal, SignalConfig } from './types';

/**
 * Reproducible seeded PRNG (Mulberry32) so identical experimental seeds
 * always regenerate identical vibration waveforms.
 */
export function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Box-Muller transform for standard normal Gaussian noise N(0, 1). */
function nextGaussian(rand: () => number): number {
  const u1 = Math.max(1e-12, rand());
  const u2 = rand();
  return Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
}

/**
 * Simplified bearing geometry inspired by SKF 6205-2RS deep-groove ball bearing
 * used at the Drive End of the Case Western Reserve University (CWRU) rig:
 *   BPFI ≈ 5.4152 × fr
 *   BPFO ≈ 3.5848 × fr
 * Note: These synthetic signals approximate characteristic impact dynamics and
 * are NOT substitutes for measured CWRU accelerometer recordings.
 */
export function computeCharacteristicFreqs(shaftRpm: number) {
  const fr = Math.max(1, shaftRpm / 60);
  return {
    fr,
    bpfi: 5.4152 * fr,
    bpfo: 3.5848 * fr,
  };
}

/**
 * Generates a synthetic bearing vibration waveform representing Normal,
 * Inner Race Fault (IRF), or Outer Race Fault (ORF) conditions.
 */
export function generateVibrationSignal(
  config: SignalConfig,
  source: GeneratedSignal['source'] = 'synthetic-cwru-inspired'
): GeneratedSignal {
  const safeFs = Math.max(1000, Math.min(48000, Math.round(config.samplingRate)));
  const safeDuration = Math.max(0.05, Math.min(2.0, config.duration));
  const safeNoise = Math.max(0, Math.min(2.0, config.noiseLevel));
  const safeRpm = Math.max(300, Math.min(6000, config.shaftRpm));
  const safeSeverity = Math.max(0.5, Math.min(1.5, config.severity));
  const n = Math.max(128, Math.round(safeFs * safeDuration));

  const rand = createSeededRandom(config.seed);
  const { fr, bpfi, bpfo } = computeCharacteristicFreqs(safeRpm);

  const time = new Array<number>(n);
  const amplitude = new Array<number>(n);

  // Structural bearing housing resonance frequencies (synthetic model assumptions)
  const resonanceIrf = Math.min(safeFs * 0.36, 2850);
  const resonanceOrf = Math.min(safeFs * 0.31, 2150);
  const dampingIrf = 420;
  const dampingOrf = 310;
  const phaseJitter = rand() * Math.PI * 2;

  for (let i = 0; i < n; i++) {
    const t = i / safeFs;
    time[i] = t;

    // Baseline rotational harmonics (present in healthy and faulty bearings)
    let x =
      0.16 * Math.sin(2 * Math.PI * fr * t + phaseJitter) +
      0.07 * Math.sin(2 * Math.PI * 2 * fr * t + 0.4) +
      0.03 * Math.sin(2 * Math.PI * 3 * fr * t + 1.1);

    if (config.condition === 'Inner Race Fault') {
      // Inner race rotates with the shaft, producing BPFI impacts whose amplitude
      // is modulated by the load zone at 1x shaft rotational frequency (fr).
      const period = 1 / bpfi;
      const localPhase = ((t + period * 0.1) % period + period) % period;
      const loadModulation = 0.62 + 0.38 * Math.cos(2 * Math.PI * fr * t);
      const decay = Math.exp(-dampingIrf * localPhase);
      const impulse =
        safeSeverity *
        1.95 *
        loadModulation *
        decay *
        Math.sin(2 * Math.PI * resonanceIrf * localPhase);
      // Characteristic fault sideband component
      const faultHarm =
        safeSeverity * 0.24 * Math.sin(2 * Math.PI * bpfi * t) * loadModulation;
      x += impulse + faultHarm;
    } else if (config.condition === 'Outer Race Fault') {
      // Outer race is stationary relative to load zone, yielding more uniform
      // periodic BPFO impacts with slightly lower peak kurtosis than IRF.
      const period = 1 / bpfo;
      const localPhase = ((t + period * 0.25) % period + period) % period;
      const decay = Math.exp(-dampingOrf * localPhase);
      const impulse =
        safeSeverity *
        1.25 *
        decay *
        Math.sin(2 * Math.PI * resonanceOrf * localPhase);
      const faultHarm = safeSeverity * 0.38 * Math.sin(2 * Math.PI * bpfo * t);
      const secondHarm = safeSeverity * 0.18 * Math.sin(2 * Math.PI * 2 * bpfo * t);
      x += impulse + faultHarm + secondHarm;
    }

    // Additive white Gaussian measurement noise
    const noiseAmp =
      config.condition === 'Normal' ? Math.max(0.015, safeNoise * 0.9) : safeNoise;
    x += noiseAmp * nextGaussian(rand);

    amplitude[i] = x;
  }

  return {
    config: {
      ...config,
      samplingRate: safeFs,
      duration: safeDuration,
      noiseLevel: safeNoise,
      shaftRpm: safeRpm,
      severity: safeSeverity,
    },
    time,
    amplitude,
    timestamp: new Date().toISOString(),
    characteristicFreqs: { fr, bpfi, bpfo },
    source,
  };
}

/**
 * Generates independent, non-overlapping synthetic waveforms for training
 * and evaluating the baseline classifier without data leakage.
 */
export function generateLabeledBatch(
  samplesPerClass: number,
  samplingRate: number,
  duration: number,
  baseSeed: number
): { label: BearingCondition; signal: GeneratedSignal }[] {
  const classes: BearingCondition[] = [
    'Normal',
    'Inner Race Fault',
    'Outer Race Fault',
  ];
  const rand = createSeededRandom(baseSeed);
  const out: { label: BearingCondition; signal: GeneratedSignal }[] = [];

  for (let c = 0; c < classes.length; c++) {
    const label = classes[c];
    for (let i = 0; i < samplesPerClass; i++) {
      const seed = Math.floor(rand() * 1_000_000_000) + c * 10000 + i;
      const noiseLevel = 0.04 + rand() * 0.09; // varied realistic SNR
      const shaftRpm = 1650 + rand() * 240; // ~1650–1890 RPM (inspired by CWRU 1730–1797 RPM)
      const severity = 0.78 + rand() * 0.44;
      const signal = generateVibrationSignal({
        condition: label,
        samplingRate,
        duration,
        noiseLevel,
        shaftRpm,
        seed,
        severity,
      });
      out.push({ label, signal });
    }
  }
  return out;
}

export const BEARING_CONDITIONS: BearingCondition[] = [
  'Normal',
  'Inner Race Fault',
  'Outer Race Fault',
];

export const DEFAULT_SIGNAL_CONFIG: SignalConfig = {
  condition: 'Normal',
  samplingRate: 12000,
  duration: 0.25,
  noiseLevel: 0.06,
  shaftRpm: 1750,
  seed: 42,
  severity: 1.0,
};

export const ALL_FAULT_CLASSES: import('./types').PredictedFaultClass[] = [
  'Normal',
  'Inner Race Fault',
  'Outer Race Fault',
  'Rolling Element Fault',
];

/**
 * Generates a fixed-length vibration window for any of the 4 CWRU 12 kHz fault classes:
 * Normal, Inner Race Fault (BPFI), Outer Race Fault (BPFO), or Rolling Element Fault (BSF).
 */
export function generateFourClassWindow(
  faultClass: import('./types').PredictedFaultClass,
  windowSize: number = 1024,
  samplingRate: number = 12000,
  seed: number = 42,
  noiseLevel: number = 0.06,
  shaftRpm: number = 1750,
  severity: number = 1.0,
  source: GeneratedSignal['source'] = 'synthetic-cwru-inspired'
): GeneratedSignal {
  const safeN = Math.max(128, Math.round(windowSize));
  const safeFs = Math.max(1000, Math.round(samplingRate));

  if (faultClass !== 'Rolling Element Fault') {
    const base = generateVibrationSignal(
      {
        condition: faultClass,
        samplingRate: safeFs,
        duration: Math.max(0.05, safeN / safeFs + 0.005),
        noiseLevel,
        shaftRpm,
        seed,
        severity,
      },
      source
    );
    const time = base.time.slice(0, safeN);
    const amplitude = base.amplitude.slice(0, safeN);
    return {
      ...base,
      config: { ...base.config, duration: safeN / safeFs },
      time,
      amplitude,
    };
  }

  // Rolling Element (Ball) Fault — SKF 6205-2RS BSF ≈ 2.357 × fr, FTF (cage) ≈ 0.398 × fr
  const rand = createSeededRandom(seed);
  const { fr, bpfi, bpfo } = computeCharacteristicFreqs(shaftRpm);
  const bsf = 2.357 * fr;
  const ftf = 0.398 * fr;
  const resonanceBall = Math.min(safeFs * 0.25, 1320); // mid-band resonance (0.5–2 kHz)
  const dampingBall = 520;
  const phaseJitter = rand() * Math.PI * 2;
  const timeOffset = (seed % 100) * 0.0013;

  const time = new Array<number>(safeN);
  const amplitude = new Array<number>(safeN);
  for (let i = 0; i < safeN; i++) {
    const t = i / safeFs;
    const tp = t + timeOffset;
    time[i] = t;

    let x =
      0.14 * Math.sin(2 * Math.PI * fr * tp + phaseJitter) +
      0.06 * Math.sin(2 * Math.PI * 2 * fr * tp + 0.4);

    // Ball spin impacts hit both inner & outer race (2 × BSF), modulated at cage freq (FTF)
    const period = 1 / (2 * bsf);
    const localPhase = ((tp + period * 0.2) % period + period) % period;
    const cageMod = 0.45 + 0.55 * Math.max(0, Math.sin(2 * Math.PI * ftf * tp + phaseJitter));
    const decay = Math.exp(-dampingBall * localPhase);
    const impulse =
      severity * 2.15 * cageMod * decay * Math.sin(2 * Math.PI * resonanceBall * localPhase);
    const bsfHarm = severity * 0.22 * Math.sin(2 * Math.PI * bsf * tp) * cageMod;

    x += impulse + bsfHarm + noiseLevel * nextGaussian(rand);
    amplitude[i] = x;
  }

  return {
    config: {
      condition: 'Outer Race Fault',
      samplingRate: safeFs,
      duration: safeN / safeFs,
      noiseLevel,
      shaftRpm,
      seed,
      severity,
    },
    time,
    amplitude,
    timestamp: new Date().toISOString(),
    characteristicFreqs: { fr, bpfi, bpfo },
    source,
  };
}
