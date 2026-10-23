/**
 * Audio Normalization DSP Engine for KBT_CallRecorder
 * Standardizes volume levels of recorded calls to target peaks (e.g. -3dBFS)
 * to ensure consistent playback loudness, prevent distortion, and maintain broadcast headroom.
 */

export interface NormalizationConfig {
  targetPeakDb: number;        // Target peak level in dBFS (default: -3.0 dB)
  preventClipping: boolean;     // Soft-knee limiting for transient bursts (default: true)
  channelLinked: boolean;       // Maintain stereo phase balance by using uniform gain (default: true)
  noiseGateThresholdDb?: number;// Optional noise floor gate in dBFS (e.g. -50dB)
}

export interface NormalizationStats {
  inputPeakLinear: number;
  inputPeakDb: number;
  inputRmsLinear: number;
  inputRmsDb: number;
  targetPeakDb: number;
  gainFactor: number;
  appliedGainDb: number;
  outputPeakLinear: number;
  outputPeakDb: number;
  outputRmsLinear: number;
  outputRmsDb: number;
  headroomDb: number;
  dynamicRangeDb: number;
  samplesProcessed: number;
}

export interface NormalizationResult {
  normalizedSignal: Float32Array;
  stats: NormalizationStats;
}

export interface StereoNormalizationResult {
  left: Float32Array;
  right: Float32Array;
  stats: NormalizationStats;
}

/**
 * Calculates peak linear magnitude across a buffer
 */
export function calculatePeak(buffer: Float32Array): number {
  let peak = 0;
  for (let i = 0; i < buffer.length; i++) {
    const abs = Math.abs(buffer[i]);
    if (abs > peak) peak = abs;
  }
  return peak;
}

/**
 * Calculates RMS (Root Mean Square) energy of a buffer
 */
export function calculateRms(buffer: Float32Array): number {
  if (buffer.length === 0) return 0;
  let sumSq = 0;
  for (let i = 0; i < buffer.length; i++) {
    sumSq += buffer[i] * buffer[i];
  }
  return Math.sqrt(sumSq / buffer.length);
}

/**
 * Converts linear amplitude to decibels full scale (dBFS)
 */
export function linearToDb(linear: number): number {
  if (linear <= 0.000001) return -120;
  return 20 * Math.log10(linear);
}

/**
 * Converts decibels full scale (dBFS) to linear amplitude
 */
export function dbToLinear(db: number): number {
  return Math.pow(10, db / 20);
}

/**
 * Standardizes single-channel audio buffer to target peak level (e.g. -3.0 dBFS)
 */
export function normalizeAudioBuffer(
  inputSignal: Float32Array,
  config: Partial<NormalizationConfig> = {}
): NormalizationResult {
  const targetPeakDb = config.targetPeakDb ?? -3.0;
  const preventClipping = config.preventClipping ?? true;

  const targetLinear = dbToLinear(targetPeakDb); // -3dB -> ~0.70795
  const inputPeakLinear = calculatePeak(inputSignal);
  const inputPeakDb = linearToDb(inputPeakLinear);
  const inputRmsLinear = calculateRms(inputSignal);
  const inputRmsDb = linearToDb(inputRmsLinear);

  // If signal is virtually silent, return unmodified
  if (inputPeakLinear < 0.0001) {
    return {
      normalizedSignal: new Float32Array(inputSignal),
      stats: {
        inputPeakLinear,
        inputPeakDb,
        inputRmsLinear,
        inputRmsDb,
        targetPeakDb,
        gainFactor: 1.0,
        appliedGainDb: 0.0,
        outputPeakLinear: inputPeakLinear,
        outputPeakDb: inputPeakDb,
        outputRmsLinear: inputRmsLinear,
        outputRmsDb: inputRmsDb,
        headroomDb: Math.abs(targetPeakDb),
        dynamicRangeDb: 0,
        samplesProcessed: inputSignal.length
      }
    };
  }

  // Calculate required gain factor to scale peak to target
  const gainFactor = targetLinear / inputPeakLinear;
  const appliedGainDb = targetPeakDb - inputPeakDb;

  const outputSignal = new Float32Array(inputSignal.length);
  const hardCeiling = preventClipping ? Math.min(0.999, targetLinear * 1.05) : 1.0;

  for (let i = 0; i < inputSignal.length; i++) {
    let sample = inputSignal[i] * gainFactor;

    // Soft-knee limiter protection for extreme transients
    if (preventClipping) {
      if (sample > hardCeiling) {
        sample = hardCeiling - (1 / (1 + (sample - hardCeiling) * 2) - 1) * 0.05;
      } else if (sample < -hardCeiling) {
        sample = -hardCeiling + (1 / (1 + (-sample - hardCeiling) * 2) - 1) * 0.05;
      }
    }

    outputSignal[i] = sample;
  }

  const outputPeakLinear = calculatePeak(outputSignal);
  const outputPeakDb = linearToDb(outputPeakLinear);
  const outputRmsLinear = calculateRms(outputSignal);
  const outputRmsDb = linearToDb(outputRmsLinear);
  const headroomDb = Math.max(0, -outputPeakDb);
  const dynamicRangeDb = Math.max(0, outputPeakDb - (outputRmsDb - 24));

  return {
    normalizedSignal: outputSignal,
    stats: {
      inputPeakLinear,
      inputPeakDb: Number(inputPeakDb.toFixed(2)),
      inputRmsLinear,
      inputRmsDb: Number(inputRmsDb.toFixed(2)),
      targetPeakDb: Number(targetPeakDb.toFixed(2)),
      gainFactor: Number(gainFactor.toFixed(3)),
      appliedGainDb: Number(appliedGainDb.toFixed(2)),
      outputPeakLinear,
      outputPeakDb: Number(outputPeakDb.toFixed(2)),
      outputRmsLinear,
      outputRmsDb: Number(outputRmsDb.toFixed(2)),
      headroomDb: Number(headroomDb.toFixed(2)),
      dynamicRangeDb: Number(dynamicRangeDb.toFixed(2)),
      samplesProcessed: inputSignal.length
    }
  };
}

/**
 * Standardizes dual-channel stereo audio buffers to target peak level (-3dBFS)
 * while preserving stereo channel separation and spatial imaging.
 */
export function normalizeStereoPcm(
  left: Float32Array,
  right: Float32Array,
  config: Partial<NormalizationConfig> = {}
): StereoNormalizationResult {
  const targetPeakDb = config.targetPeakDb ?? -3.0;
  const targetLinear = dbToLinear(targetPeakDb);

  const leftPeak = calculatePeak(left);
  const rightPeak = calculatePeak(right);
  const globalPeak = Math.max(leftPeak, rightPeak, 0.0001);

  const globalRms = Math.sqrt((calculateRms(left) ** 2 + calculateRms(right) ** 2) / 2);
  const inputPeakDb = linearToDb(globalPeak);
  const inputRmsDb = linearToDb(globalRms);

  const gainFactor = targetLinear / globalPeak;
  const appliedGainDb = targetPeakDb - inputPeakDb;

  const normLeft = new Float32Array(left.length);
  const normRight = new Float32Array(right.length);

  for (let i = 0; i < left.length; i++) {
    normLeft[i] = Math.max(-1.0, Math.min(1.0, left[i] * gainFactor));
  }
  for (let i = 0; i < right.length; i++) {
    normRight[i] = Math.max(-1.0, Math.min(1.0, right[i] * gainFactor));
  }

  const outLeftPeak = calculatePeak(normLeft);
  const outRightPeak = calculatePeak(normRight);
  const outGlobalPeak = Math.max(outLeftPeak, outRightPeak);
  const outGlobalRms = Math.sqrt((calculateRms(normLeft) ** 2 + calculateRms(normRight) ** 2) / 2);

  return {
    left: normLeft,
    right: normRight,
    stats: {
      inputPeakLinear: globalPeak,
      inputPeakDb: Number(inputPeakDb.toFixed(2)),
      inputRmsLinear: globalRms,
      inputRmsDb: Number(inputRmsDb.toFixed(2)),
      targetPeakDb: Number(targetPeakDb.toFixed(2)),
      gainFactor: Number(gainFactor.toFixed(3)),
      appliedGainDb: Number(appliedGainDb.toFixed(2)),
      outputPeakLinear: outGlobalPeak,
      outputPeakDb: Number(linearToDb(outGlobalPeak).toFixed(2)),
      outputRmsLinear: outGlobalRms,
      outputRmsDb: Number(linearToDb(outGlobalRms).toFixed(2)),
      headroomDb: Number(Math.max(0, -linearToDb(outGlobalPeak)).toFixed(2)),
      dynamicRangeDb: Number(Math.max(0, linearToDb(outGlobalPeak) - linearToDb(outGlobalRms)).toFixed(2)),
      samplesProcessed: left.length + right.length
    }
  };
}
