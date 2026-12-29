import type {
  ExtractedFeatures,
  FilterMode,
  FrequencySpectrum,
  GeneratedSignal,
  TimeDomainFeatures,
} from './types';

/** Computes exact time-domain vibration descriptors. */
export function computeTimeDomainFeatures(samples: number[]): TimeDomainFeatures {
  const n = samples.length;
  if (n === 0) {
    return {
      rms: 0,
      variance: 0,
      mean: 0,
      std: 0,
      peakAbs: 0,
      peakToPeak: 0,
      pearsonKurtosis: 0,
      excessKurtosis: 0,
      crestFactor: 0,
      skewness: 0,
      shapeFactor: 0,
      energy: 0,
    };
  }

  let sum = 0;
  let sumSq = 0;
  let sumAbs = 0;
  let maxVal = -Infinity;
  let minVal = Infinity;
  let peakAbs = 0;

  for (let i = 0; i < n; i++) {
    const x = samples[i];
    sum += x;
    sumSq += x * x;
    const ax = Math.abs(x);
    sumAbs += ax;
    if (ax > peakAbs) peakAbs = ax;
    if (x > maxVal) maxVal = x;
    if (x < minVal) minVal = x;
  }

  const mean = sum / n;
  const rms = Math.sqrt(sumSq / n);
  const meanAbs = sumAbs / n;

  let m2 = 0;
  let m3 = 0;
  let m4 = 0;
  for (let i = 0; i < n; i++) {
    const d = samples[i] - mean;
    const d2 = d * d;
    m2 += d2;
    m3 += d2 * d;
    m4 += d2 * d2;
  }

  const variance = m2 / n;
  const std = Math.sqrt(variance);
  const pearsonKurtosis = variance > 1e-18 ? m4 / n / (variance * variance) : 3.0;
  const excessKurtosis = pearsonKurtosis - 3.0;
  const skewness = std > 1e-12 ? m3 / n / (std * std * std) : 0;
  const crestFactor = rms > 1e-12 ? peakAbs / rms : 0;
  const shapeFactor = meanAbs > 1e-12 ? rms / meanAbs : 0;

  return {
    rms,
    variance,
    mean,
    std,
    peakAbs,
    peakToPeak: maxVal - minVal,
    pearsonKurtosis,
    excessKurtosis,
    crestFactor,
    skewness,
    shapeFactor,
    energy: sumSq,
  };
}

/** Nearest power of two <= n (minimum 64). */
function floorPow2(n: number): number {
  let p = 1;
  while (p * 2 <= n) p *= 2;
  return Math.max(64, p);
}

/** Iterative in-place Radix-2 Cooley-Tukey FFT. */
function fftInPlace(re: Float64Array, im: Float64Array): void {
  const n = re.length;
  // Bit-reversal permutation
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      const tr = re[i];
      re[i] = re[j];
      re[j] = tr;
      const ti = im[i];
      im[i] = im[j];
      im[j] = ti;
    }
  }

  for (let len = 2; len <= n; len <<= 1) {
    const half = len >> 1;
    const angle = (-2 * Math.PI) / len;
    const wStepRe = Math.cos(angle);
    const wStepIm = Math.sin(angle);
    for (let i = 0; i < n; i += len) {
      let wRe = 1;
      let wIm = 0;
      for (let j = 0; j < half; j++) {
        const uRe = re[i + j];
        const uIm = im[i + j];
        const vRe = re[i + j + half] * wRe - im[i + j + half] * wIm;
        const vIm = re[i + j + half] * wIm + im[i + j + half] * wRe;
        re[i + j] = uRe + vRe;
        im[i + j] = uIm + vIm;
        re[i + j + half] = uRe - vRe;
        im[i + j + half] = uIm - vIm;
        const nextWRe = wRe * wStepRe - wIm * wStepIm;
        wIm = wRe * wStepIm + wIm * wStepRe;
        wRe = nextWRe;
      }
    }
  }
}

/** Computes Hann-windowed single-sided FFT magnitude spectrum. */
export function computeFFTSpectrum(
  samples: number[],
  samplingRate: number
): FrequencySpectrum {
  const nFft = Math.min(4096, floorPow2(samples.length));
  const re = new Float64Array(nFft);
  const im = new Float64Array(nFft);

  let mean = 0;
  const copyLen = Math.min(nFft, samples.length);
  for (let i = 0; i < copyLen; i++) mean += samples[i];
  mean = copyLen > 0 ? mean / copyLen : 0;

  let windowSum = 0;
  for (let i = 0; i < copyLen; i++) {
    const w = 0.5 * (1 - Math.cos((2 * Math.PI * i) / Math.max(1, copyLen - 1)));
    re[i] = (samples[i] - mean) * w;
    windowSum += w;
  }

  fftInPlace(re, im);

  const half = nFft / 2;
  const scale = windowSum > 0 ? 2.0 / windowSum : 2.0 / nFft;
  const frequencies = new Array<number>(half);
  const magnitudes = new Array<number>(half);

  let dominantFreq = 0;
  let dominantMagnitude = -1;
  let spectralEnergy = 0;
  let centroidNum = 0;
  let centroidDen = 0;
  let lowBandEnergy = 0;
  let midBandEnergy = 0;
  let highBandEnergy = 0;
  let resonanceEnergy = 0;

  for (let k = 0; k < half; k++) {
    const freq = (k * samplingRate) / nFft;
    const mag = Math.hypot(re[k], im[k]) * (k === 0 ? scale * 0.5 : scale);
    frequencies[k] = freq;
    magnitudes[k] = mag;

    const e = mag * mag;
    spectralEnergy += e;
    centroidNum += freq * mag;
    centroidDen += mag;

    if (k > 0 && mag > dominantMagnitude) {
      dominantMagnitude = mag;
      dominantFreq = freq;
    }

    if (freq < 500) lowBandEnergy += e;
    else if (freq < 2000) midBandEnergy += e;
    else highBandEnergy += e;

    if (freq >= 1200 && freq <= 4000) resonanceEnergy += e;
  }

  return {
    frequencies,
    magnitudes,
    dominantFreq,
    dominantMagnitude: Math.max(0, dominantMagnitude),
    spectralEnergy,
    spectralCentroid: centroidDen > 1e-12 ? centroidNum / centroidDen : 0,
    resonanceBandRatio: spectralEnergy > 1e-12 ? resonanceEnergy / spectralEnergy : 0,
    lowBandEnergy,
    midBandEnergy,
    highBandEnergy,
    windowSize: nFft,
  };
}

/** Lightweight biquad filter (direct form II transposed) for real-time edge filtering. */
function runBiquad(
  samples: number[],
  b0: number,
  b1: number,
  b2: number,
  a0: number,
  a1: number,
  a2: number
): number[] {
  const nb0 = b0 / a0;
  const nb1 = b1 / a0;
  const nb2 = b2 / a0;
  const na1 = a1 / a0;
  const na2 = a2 / a0;

  const out = new Array<number>(samples.length);
  let z1 = 0;
  let z2 = 0;
  for (let i = 0; i < samples.length; i++) {
    const x = samples[i];
    const y = nb0 * x + z1;
    z1 = nb1 * x - na1 * y + z2;
    z2 = nb2 * x - na2 * y;
    out[i] = y;
  }
  return out;
}

function makeLowpass(fs: number, fc: number, q = 0.707) {
  const safeFc = Math.max(10, Math.min(fs * 0.45, fc));
  const w0 = (2 * Math.PI * safeFc) / fs;
  const cos = Math.cos(w0);
  const alpha = Math.sin(w0) / (2 * q);
  return {
    b0: (1 - cos) / 2,
    b1: 1 - cos,
    b2: (1 - cos) / 2,
    a0: 1 + alpha,
    a1: -2 * cos,
    a2: 1 - alpha,
  };
}

function makeHighpass(fs: number, fc: number, q = 0.707) {
  const safeFc = Math.max(10, Math.min(fs * 0.45, fc));
  const w0 = (2 * Math.PI * safeFc) / fs;
  const cos = Math.cos(w0);
  const alpha = Math.sin(w0) / (2 * q);
  return {
    b0: (1 + cos) / 2,
    b1: -(1 + cos),
    b2: (1 + cos) / 2,
    a0: 1 + alpha,
    a1: -2 * cos,
    a2: 1 - alpha,
  };
}

/** Applies configurable digital filter to vibration samples. */
export function applyDigitalFilter(
  samples: number[],
  samplingRate: number,
  mode: FilterMode,
  lowCutHz = 500,
  highCutHz = 3800
): number[] {
  if (mode === 'none' || samples.length < 16) return samples.slice();
  if (mode === 'lowpass') {
    const c = makeLowpass(samplingRate, highCutHz);
    return runBiquad(samples, c.b0, c.b1, c.b2, c.a0, c.a1, c.a2);
  }
  if (mode === 'highpass') {
    const c = makeHighpass(samplingRate, lowCutHz);
    return runBiquad(samples, c.b0, c.b1, c.b2, c.a0, c.a1, c.a2);
  }
  // Cascaded biquad bandpass
  const hp = makeHighpass(samplingRate, Math.min(lowCutHz, highCutHz - 100));
  const lp = makeLowpass(samplingRate, Math.max(highCutHz, lowCutHz + 100));
  const afterHp = runBiquad(samples, hp.b0, hp.b1, hp.b2, hp.a0, hp.a1, hp.a2);
  return runBiquad(afterHp, lp.b0, lp.b1, lp.b2, lp.a0, lp.a1, lp.a2);
}

/** Extracts full time + frequency feature descriptor from a signal. */
export function extractFeatures(
  signal: GeneratedSignal,
  samplesOverride?: number[]
): { features: ExtractedFeatures; spectrum: FrequencySpectrum } {
  const samples = samplesOverride ?? signal.amplitude;
  const timeDomain = computeTimeDomainFeatures(samples);
  const spectrum = computeFFTSpectrum(samples, signal.config.samplingRate);

  const features: ExtractedFeatures = {
    conditionHint: signal.config.condition,
    timestamp: new Date().toISOString(),
    samplingRate: signal.config.samplingRate,
    sampleCount: samples.length,
    timeDomain,
    frequencyDomain: {
      dominantFreq: spectrum.dominantFreq,
      dominantMagnitude: spectrum.dominantMagnitude,
      spectralEnergy: spectrum.spectralEnergy,
      spectralCentroid: spectrum.spectralCentroid,
      resonanceBandRatio: spectrum.resonanceBandRatio,
      lowBandEnergy: spectrum.lowBandEnergy,
      midBandEnergy: spectrum.midBandEnergy,
      highBandEnergy: spectrum.highBandEnergy,
    },
  };
  return { features, spectrum };
}

/** Downsamples arrays evenly for smooth chart rendering without losing peaks. */
export function downsampleForChart(
  xArr: number[],
  yArr: number[],
  maxPoints = 600
): { x: number; y: number }[] {
  const n = Math.min(xArr.length, yArr.length);
  if (n <= maxPoints) {
    return xArr.slice(0, n).map((x, i) => ({ x, y: yArr[i] }));
  }
  const bucket = Math.ceil(n / maxPoints);
  const out: { x: number; y: number }[] = [];
  for (let i = 0; i < n; i += bucket) {
    let minY = Infinity;
    let maxY = -Infinity;
    let minIdx = i;
    let maxIdx = i;
    const end = Math.min(n, i + bucket);
    for (let j = i; j < end; j++) {
      if (yArr[j] < minY) {
        minY = yArr[j];
        minIdx = j;
      }
      if (yArr[j] > maxY) {
        maxY = yArr[j];
        maxIdx = j;
      }
    }
    if (minIdx <= maxIdx) {
      out.push({ x: xArr[minIdx], y: yArr[minIdx] });
      if (maxIdx !== minIdx) out.push({ x: xArr[maxIdx], y: yArr[maxIdx] });
    } else {
      out.push({ x: xArr[maxIdx], y: yArr[maxIdx] });
      out.push({ x: xArr[minIdx], y: yArr[minIdx] });
    }
  }
  return out;
}
