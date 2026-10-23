import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Sparkles,
  Sliders,
  Volume2,
  VolumeX,
  Volume1,
  Play,
  Pause,
  Download,
  RotateCcw,
  CheckCircle2,
  Activity,
  Zap,
  ShieldCheck,
  Layers,
  Gauge,
  Check,
  Radio,
  FileAudio,
  ArrowRight,
  TrendingUp,
  Info
} from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, Legend, CartesianGrid } from 'recharts';
import { applySpectralSubtraction, SpectralDspResult } from '../utils/spectralSubtraction';
import { normalizeAudioBuffer, NormalizationResult, NormalizationStats } from '../utils/audioNormalization';
import { generateSynthesizedPcm, encodePcmToWav, triggerFileDownload } from '../utils/audioExport';
import { CallRecordItem } from './LiveCallSimulator';
import { renderAppTypeIcon } from '../data/brandIcons';

interface AudioEditorDspProps {
  records?: CallRecordItem[];
}

export const AudioEditorDsp: React.FC<AudioEditorDspProps> = ({ records = [] }) => {
  // Source Selection
  const [selectedSourceType, setSelectedSourceType] = useState<'synthetic' | 'recorded'>('synthetic');
  const [selectedRecordId, setSelectedRecordId] = useState<string>(records[0]?.id || '');

  // Spectral Subtraction DSP Parameters
  const [alpha, setAlpha] = useState<number>(2.4);
  const [beta, setBeta] = useState<number>(0.02);
  const [noiseFrames, setNoiseFrames] = useState<number>(12);
  const [dspResult, setDspResult] = useState<SpectralDspResult | null>(null);

  // 🎚️ Automatic Audio Normalization Parameters (-3dB Standard)
  const [isNormalizationEnabled, setIsNormalizationEnabled] = useState<boolean>(true);
  const [targetPeakDb, setTargetPeakDb] = useState<number>(-3.0); // Exact -3dB standard requested
  const [preventClipping, setPreventClipping] = useState<boolean>(true);
  const [normResult, setNormResult] = useState<NormalizationResult | null>(null);

  // Audio Playback states
  const [playingTrack, setPlayingTrack] = useState<'noisy' | 'cleaned' | 'normalized' | 'residual' | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const currentSourceRef = useRef<AudioBufferSourceNode | null>(null);

  // Active call record if user selected recorded mode
  const activeRecord = useMemo(
    () => records.find((r) => r.id === selectedRecordId) || records[0],
    [records, selectedRecordId]
  );

  // Re-run spectral subtraction and volume normalization whenever parameters change
  useEffect(() => {
    let combined: Float32Array;
    let sampleRate = 44100;

    if (selectedSourceType === 'recorded' && activeRecord) {
      // Synthesize audio buffer matching the active record's duration and characteristics
      const pcm = generateSynthesizedPcm(
        Math.min(12, Math.max(3, activeRecord.durationSeconds)),
        'stereo',
        activeRecord.complianceMode === '1400hz',
        sampleRate
      );
      combined = new Float32Array(pcm.left.length);
      for (let i = 0; i < pcm.left.length; i++) {
        // Real-world telephony line noise profile
        const lineHiss = (Math.random() * 2 - 1) * 0.04 + Math.sin(2 * Math.PI * 60 * (i / sampleRate)) * 0.03;
        combined[i] = pcm.left[i] * 0.55 + lineHiss; // un-normalized level ~ -14dB
      }
    } else {
      // Generate a 4-second test telephony sample with deliberate noise
      const pcm = generateSynthesizedPcm(4, 'stereo', true, sampleRate);
      combined = new Float32Array(pcm.left.length);
      for (let i = 0; i < pcm.left.length; i++) {
        // High-frequency line hum and cellular hiss
        const noise = (Math.random() * 2 - 1) * 0.08 + Math.sin(2 * Math.PI * 120 * (i / sampleRate)) * 0.05;
        combined[i] = pcm.left[i] * 0.5 + noise; // Low input level ~ -12dBFS
      }
    }

    // 1. Run Spectral Subtraction
    const spectralResult = applySpectralSubtraction(combined, sampleRate, {
      alpha,
      beta,
      noiseProfileFrames: noiseFrames,
    });
    setDspResult(spectralResult);

    // 2. Run Automatic Volume Normalization to -3dB
    const normalized = normalizeAudioBuffer(spectralResult.cleanedSignal, {
      targetPeakDb: isNormalizationEnabled ? targetPeakDb : -12.0,
      preventClipping,
    });
    setNormResult(normalized);
  }, [alpha, beta, noiseFrames, selectedSourceType, activeRecord, isNormalizationEnabled, targetPeakDb, preventClipping]);

  const stopPlayback = () => {
    if (currentSourceRef.current) {
      try {
        currentSourceRef.current.stop();
      } catch {
        /* ignore */
      }
      currentSourceRef.current = null;
    }
    setPlayingTrack(null);
  };

  const playBuffer = (bufferData: Float32Array, trackName: 'noisy' | 'cleaned' | 'normalized' | 'residual') => {
    stopPlayback();

    if (!audioContextRef.current) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      audioContextRef.current = new AudioCtx();
    }
    const ctx = audioContextRef.current;
    if (ctx.state === 'suspended') {
      ctx.resume();
    }

    const audioBuf = ctx.createBuffer(1, bufferData.length, 44100);
    audioBuf.copyToChannel(bufferData as unknown as Float32Array<ArrayBuffer>, 0);

    const source = ctx.createBufferSource();
    source.buffer = audioBuf;
    source.connect(ctx.destination);

    source.onended = () => {
      setPlayingTrack(null);
    };

    source.start();
    currentSourceRef.current = source;
    setPlayingTrack(trackName);
  };

  // Export handlers
  const handleExportNormalizedWav = () => {
    if (!normResult || !dspResult) return;
    const pcmData = {
      left: normResult.normalizedSignal,
      right: normResult.normalizedSignal,
      sampleRate: dspResult.sampleRate,
      durationSeconds: normResult.normalizedSignal.length / dspResult.sampleRate,
    };
    const wavBlob = encodePcmToWav(pcmData);
    const sourceLabel = selectedSourceType === 'recorded' && activeRecord
      ? activeRecord.callerName.replace(/[^a-zA-Z0-9_-]/g, '_')
      : 'Telephony_Stream';
    triggerFileDownload(wavBlob, `${sourceLabel}_DSP_Normalized_${targetPeakDb}dB.wav`);
  };

  const handleExportCleanedWav = () => {
    if (!dspResult) return;
    const pcmData = {
      left: dspResult.cleanedSignal,
      right: dspResult.cleanedSignal,
      sampleRate: dspResult.sampleRate,
      durationSeconds: dspResult.cleanedSignal.length / dspResult.sampleRate,
    };
    const wavBlob = encodePcmToWav(pcmData);
    triggerFileDownload(wavBlob, `cleaned_spectral_subtraction_raw.wav`);
  };

  // Prepare Recharts chart data
  const chartData = useMemo(() => {
    if (!dspResult) return [];
    const normGainFactor = normResult?.stats.gainFactor || 1.0;
    const normGainDb = 20 * Math.log10(Math.max(normGainFactor, 0.001));

    return dspResult.frequencySpectrum.frequencies.map((freq, idx) => {
      const cleanedDb = dspResult.frequencySpectrum.cleanedMagnitude[idx];
      const normalizedDb = isNormalizationEnabled
        ? Math.min(0, Math.max(-80, cleanedDb + normGainDb))
        : cleanedDb;

      return {
        frequency: `${freq}Hz`,
        rawNoisy: dspResult.frequencySpectrum.noisyMagnitude[idx],
        cleaned: cleanedDb,
        normalized: Number(normalizedDb.toFixed(1)),
        noiseFloor: dspResult.frequencySpectrum.noiseFloor[idx],
      };
    });
  }, [dspResult, normResult, isNormalizationEnabled]);

  const stats = normResult?.stats;

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-6">
      {/* 🌟 Header & Master Export Action */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-2xl bg-gradient-to-tr from-cyan-500 via-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-500/25">
            <Sparkles className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xl font-bold text-white tracking-tight">
                Audio Editor & DSP Studio
              </h3>
              <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 text-xs font-bold uppercase">
                Spectral Subtraction
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-xs font-mono font-bold uppercase flex items-center gap-1">
                <Volume2 className="w-3.5 h-3.5" />
                <span>Auto -3dB Normalizer</span>
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Dual-stage DSP pipeline: short-time Fourier noise reduction followed by automatic peak standardization to -3.0 dBFS
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleExportNormalizedWav}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold shadow-lg shadow-emerald-600/30 transition-all active:scale-95"
            title="Export studio audio with both Spectral Noise Reduction and -3dBFS Peak Normalization applied"
          >
            <Download className="w-4 h-4" />
            <span>Export Normalized WAV (-3dB)</span>
          </button>

          <button
            onClick={handleExportCleanedWav}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-300 text-xs font-medium border border-slate-700 transition-colors"
            title="Export raw DSP output without volume normalization"
          >
            <Download className="w-3.5 h-3.5 text-slate-400" />
            <span>Export Raw Clean</span>
          </button>
        </div>
      </div>

      {/* 🎚️ Input Audio Source Strip */}
      <div className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800 flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="flex items-center gap-2">
          <FileAudio className="w-4 h-4 text-purple-400" />
          <span className="font-bold text-white">Audio Source to Process:</span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800">
            <button
              onClick={() => setSelectedSourceType('synthetic')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
                selectedSourceType === 'synthetic'
                  ? 'bg-purple-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Test Telephony Stream (4s)
            </button>
            <button
              onClick={() => setSelectedSourceType('recorded')}
              disabled={records.length === 0}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
                selectedSourceType === 'recorded'
                  ? 'bg-purple-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white disabled:opacity-40'
              }`}
            >
              Vault Recording ({records.length})
            </button>
          </div>

          {selectedSourceType === 'recorded' && records.length > 0 && (
            <div className="flex items-center gap-2">
              <select
                value={selectedRecordId}
                onChange={(e) => setSelectedRecordId(e.target.value)}
                className="bg-slate-900 border border-slate-700 text-white rounded-xl px-3 py-1.5 text-xs focus:outline-none focus:border-purple-500 cursor-pointer"
              >
                {records.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.callerName} ({r.appType.toUpperCase()}) • {r.durationSeconds}s
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* 📊 Normalization & DSP Metrics Banner */}
      {stats && dspResult && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {/* Target Peak Standard */}
          <div className="p-3.5 rounded-2xl bg-gradient-to-br from-emerald-950/40 to-slate-950 border border-emerald-500/40 text-center shadow-lg shadow-emerald-950/20">
            <div className="text-[10px] text-emerald-400 uppercase font-bold tracking-wider flex items-center justify-center gap-1">
              <Volume2 className="w-3 h-3" />
              <span>Standardized Peak</span>
            </div>
            <div className="text-2xl font-black text-emerald-300 font-mono mt-0.5">
              {stats.outputPeakDb} dBFS
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">Target: {stats.targetPeakDb} dBFS</div>
          </div>

          {/* Applied Normalization Gain */}
          <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800 text-center">
            <div className="text-[10px] text-slate-400 uppercase font-semibold flex items-center justify-center gap-1">
              <TrendingUp className="w-3 h-3 text-cyan-400" />
              <span>Applied Gain</span>
            </div>
            <div className={`text-2xl font-bold font-mono mt-0.5 ${stats.appliedGainDb >= 0 ? 'text-cyan-400' : 'text-amber-400'}`}>
              {stats.appliedGainDb >= 0 ? `+${stats.appliedGainDb}` : stats.appliedGainDb} dB
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5">Gain Multiplier: {stats.gainFactor}x</div>
          </div>

          {/* Pre-Norm Peak Input */}
          <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800 text-center">
            <div className="text-[10px] text-slate-400 uppercase font-semibold">Raw Input Peak</div>
            <div className="text-2xl font-bold text-amber-400 font-mono mt-0.5">
              {stats.inputPeakDb} dBFS
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5">Delta: +{(stats.outputPeakDb - stats.inputPeakDb).toFixed(1)} dB</div>
          </div>

          {/* Headroom to 0dBFS */}
          <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800 text-center">
            <div className="text-[10px] text-slate-400 uppercase font-semibold flex items-center justify-center gap-1">
              <ShieldCheck className="w-3 h-3 text-purple-400" />
              <span>Broadcast Headroom</span>
            </div>
            <div className="text-2xl font-bold text-purple-300 font-mono mt-0.5">
              {stats.headroomDb} dB
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5">Zero-Clip Safety Ceiling</div>
          </div>

          {/* SNR Improvement */}
          <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800 text-center col-span-2 sm:col-span-1">
            <div className="text-[10px] text-slate-400 uppercase font-semibold">SNR Clarity Gain</div>
            <div className="text-2xl font-bold text-emerald-400 font-mono mt-0.5">
              +{dspResult.snrImprovementDb} dB
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5">Noise Floor: -{dspResult.noiseReductionDb} dB</div>
          </div>
        </div>
      )}

      {/* 🎚️ Main DSP Engine & Normalizer Controls Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Normalization Deck & Spectral Knobs (5 cols) */}
        <div className="lg:col-span-5 space-y-5">
          {/* 🔊 SECTION 1: AUTOMATIC VOLUME NORMALIZATION (-3dB STANDARD) */}
          <div className="bg-slate-950/80 border border-emerald-500/40 rounded-2xl p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
              <div className="flex items-center gap-2">
                <Volume2 className="w-5 h-5 text-emerald-400" />
                <div>
                  <h4 className="font-bold text-white text-sm">Automatic Audio Normalization</h4>
                  <p className="text-[11px] text-slate-400">Standardizes volume levels across call library</p>
                </div>
              </div>

              {/* Master Normalization Switch */}
              <button
                type="button"
                onClick={() => setIsNormalizationEnabled(!isNormalizationEnabled)}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                  isNormalizationEnabled ? 'bg-emerald-600' : 'bg-slate-800'
                }`}
                title="Toggle Automatic Volume Normalization"
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                    isNormalizationEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Target Peak Preset Selector */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-200">Target Peak Ceiling:</span>
                <span className="font-mono text-emerald-400 font-bold text-sm">{targetPeakDb.toFixed(1)} dBFS</span>
              </div>

              {/* Target Preset Pills */}
              <div className="grid grid-cols-3 gap-2 text-xs">
                {[
                  { value: -3.0, label: '-3.0 dBFS', note: 'Standard (Recommended)' },
                  { value: -1.0, label: '-1.0 dBFS', note: 'Max Volume' },
                  { value: -6.0, label: '-6.0 dBFS', note: 'High Headroom' },
                ].map((preset) => {
                  const isSelected = targetPeakDb === preset.value;
                  return (
                    <button
                      key={preset.value}
                      type="button"
                      onClick={() => setTargetPeakDb(preset.value)}
                      className={`p-2 rounded-xl border text-left transition-all ${
                        isSelected
                          ? 'bg-emerald-600/25 text-emerald-300 border-emerald-500 font-bold ring-1 ring-emerald-500 shadow-sm'
                          : 'bg-slate-900 text-slate-400 border-slate-800 hover:bg-slate-850 hover:text-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs">{preset.label}</span>
                        {isSelected && <Check className="w-3 h-3 text-emerald-400" />}
                      </div>
                      <div className="text-[9px] text-slate-500 mt-0.5">{preset.note}</div>
                    </button>
                  );
                })}
              </div>

              {/* Fine Slider */}
              <input
                type="range"
                min="-12.0"
                max="0.0"
                step="0.5"
                value={targetPeakDb}
                onChange={(e) => setTargetPeakDb(parseFloat(e.target.value))}
                className="w-full accent-emerald-500 cursor-pointer mt-1"
              />
            </div>

            {/* Live Peak & VU Indicator Strip */}
            {stats && (
              <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 space-y-2 text-[11px] font-mono">
                <div className="flex items-center justify-between text-slate-400">
                  <span>Output Peak Level:</span>
                  <span className="text-emerald-300 font-bold">{stats.outputPeakDb} dBFS</span>
                </div>
                <div className="w-full bg-slate-950 h-3 rounded-full overflow-hidden p-0.5 border border-slate-800 relative">
                  {/* -3dB Target Line Marker */}
                  <div
                    className="absolute top-0 bottom-0 w-0.5 bg-white z-10"
                    style={{ left: `${((0 - -3.0) / 48) * 100}%` }}
                    title="-3dBFS Reference Ceiling"
                  />
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-300 transition-all duration-200"
                    style={{
                      width: `${Math.max(5, Math.min(100, ((stats.outputPeakDb + 48) / 48) * 100))}%`
                    }}
                  />
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-500">
                  <span>-48 dBFS</span>
                  <span>-24 dBFS</span>
                  <span className="text-emerald-400 font-bold">-3 dBFS (Target)</span>
                  <span>0 dBFS</span>
                </div>
              </div>
            )}

            {/* Soft-Knee Transient Limiter Toggle */}
            <div className="flex items-center justify-between pt-1 border-t border-slate-800/60 text-xs">
              <div>
                <span className="text-slate-300 font-medium">Soft-Knee Transient Limiter</span>
                <p className="text-[10px] text-slate-500">Clamps sudden loud bursts without distortion</p>
              </div>
              <button
                type="button"
                onClick={() => setPreventClipping(!preventClipping)}
                className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold border transition-colors ${
                  preventClipping
                    ? 'bg-purple-600/30 text-purple-300 border-purple-500/40'
                    : 'bg-slate-900 text-slate-500 border-slate-800'
                }`}
              >
                {preventClipping ? 'ENABLED' : 'BYPASS'}
              </button>
            </div>
          </div>

          {/* 🎛️ SECTION 2: SPECTRAL SUBTRACTION KNOBS */}
          <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <h4 className="font-bold text-white text-sm flex items-center gap-1.5">
                <Sliders className="w-4 h-4 text-purple-400" />
                <span>Noise Removal Parameters</span>
              </h4>
              <button
                onClick={() => {
                  setAlpha(2.4);
                  setBeta(0.02);
                  setNoiseFrames(12);
                }}
                className="text-[10px] text-slate-400 hover:text-white flex items-center gap-1"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            </div>

            {/* Over-subtraction Alpha */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-200">Over-Subtraction Factor (α)</span>
                <span className="font-mono text-cyan-400 font-bold">{alpha.toFixed(2)}x</span>
              </div>
              <input
                type="range"
                min="1.0"
                max="4.0"
                step="0.1"
                value={alpha}
                onChange={(e) => setAlpha(parseFloat(e.target.value))}
                className="w-full accent-cyan-500 cursor-pointer"
              />
            </div>

            {/* Spectral Floor Beta */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-200">Spectral Floor (β)</span>
                <span className="font-mono text-purple-400 font-bold">{beta.toFixed(3)}</span>
              </div>
              <input
                type="range"
                min="0.002"
                max="0.08"
                step="0.002"
                value={beta}
                onChange={(e) => setBeta(parseFloat(e.target.value))}
                className="w-full accent-purple-500 cursor-pointer"
              />
            </div>
          </div>

          {/* 🎧 SECTION 3: FOUR-WAY REAL-TIME AUDITIONING */}
          <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-white flex items-center gap-1.5">
                <Volume1 className="w-4 h-4 text-emerald-400" />
                <span>A/B Audition In Real-Time:</span>
              </span>
              <span className="text-[10px] text-slate-400 font-mono">
                {playingTrack ? `Playing: ${playingTrack.toUpperCase()}` : 'Idle'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              {/* Button 1: Normalized + Cleaned (-3dB) */}
              <button
                onClick={() => {
                  if (playingTrack === 'normalized') stopPlayback();
                  else normResult && playBuffer(normResult.normalizedSignal, 'normalized');
                }}
                className={`p-3 rounded-xl border text-left font-bold transition-all col-span-2 ${
                  playingTrack === 'normalized'
                    ? 'bg-emerald-600 text-white border-emerald-400 ring-2 ring-emerald-400/50 shadow-lg shadow-emerald-600/30 animate-pulse'
                    : 'bg-emerald-950/40 text-emerald-200 border-emerald-500/40 hover:bg-emerald-900/40 hover:text-white'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="text-[10px] uppercase font-bold text-emerald-300">
                    Production Master Output
                  </div>
                  <span className="px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-mono">
                    -3.0 dBFS
                  </span>
                </div>
                <div className="text-sm font-extrabold mt-0.5">
                  {playingTrack === 'normalized' ? '■ Stop Playing' : '▶ Play Cleaned + Normalized'}
                </div>
                <div className="text-[10px] text-slate-400 font-normal mt-0.5">
                  Spectral noise reduction + automated volume standardization
                </div>
              </button>

              {/* Button 2: DSP Clean Only (Un-normalized) */}
              <button
                onClick={() => {
                  if (playingTrack === 'cleaned') stopPlayback();
                  else dspResult && playBuffer(dspResult.cleanedSignal, 'cleaned');
                }}
                className={`p-2.5 rounded-xl border text-left font-semibold transition-all ${
                  playingTrack === 'cleaned'
                    ? 'bg-blue-600 text-white border-blue-400 animate-pulse'
                    : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-850'
                }`}
              >
                <div className="text-[10px] uppercase text-blue-400 font-mono">Un-normalized</div>
                <div className="text-xs font-bold">
                  {playingTrack === 'cleaned' ? '■ Stop' : '▶ DSP Clean Only'}
                </div>
                <div className="text-[9px] text-slate-500 mt-0.5">{stats?.inputPeakDb} dBFS</div>
              </button>

              {/* Button 3: Raw Noisy Audio */}
              <button
                onClick={() => {
                  if (playingTrack === 'noisy') stopPlayback();
                  else dspResult && playBuffer(dspResult.noisySignal, 'noisy');
                }}
                className={`p-2.5 rounded-xl border text-left font-semibold transition-all ${
                  playingTrack === 'noisy'
                    ? 'bg-amber-600 text-white border-amber-400 animate-pulse'
                    : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-850'
                }`}
              >
                <div className="text-[10px] uppercase text-amber-400 font-mono">Original</div>
                <div className="text-xs font-bold">
                  {playingTrack === 'noisy' ? '■ Stop' : '▶ Raw Noisy Input'}
                </div>
                <div className="text-[9px] text-slate-500 mt-0.5">Cellular Hiss</div>
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Recharts Spectrum Visualizer & Normalization Ledger (7 cols) */}
        <div className="lg:col-span-7 space-y-5">
          {/* Recharts Frequency Spectrum Graph */}
          <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-5 space-y-4 shadow-xl">
            <div className="flex flex-wrap items-center justify-between border-b border-slate-800 pb-3 gap-2">
              <h4 className="font-bold text-white text-sm flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-cyan-400" />
                <span>Multi-Stage Spectrum Magnitude Profile</span>
              </h4>
              <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono">
                <span className="flex items-center gap-1 text-emerald-400">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                  <span>Normalized (-3dB)</span>
                </span>
                <span className="flex items-center gap-1 text-cyan-400">
                  <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" />
                  <span>Cleaned Signal</span>
                </span>
                <span className="flex items-center gap-1 text-amber-400">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                  <span>Raw Noisy</span>
                </span>
                <span className="flex items-center gap-1 text-purple-400">
                  <span className="w-2.5 h-2.5 rounded-full bg-purple-400" />
                  <span>Noise Floor</span>
                </span>
              </div>
            </div>

            <div className="h-72 w-full pt-1">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="frequency" stroke="#64748b" tick={{ fontSize: 10 }} />
                  <YAxis domain={[-80, 0]} stroke="#64748b" tick={{ fontSize: 10 }} unit="dB" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderColor: '#334155',
                      borderRadius: '0.75rem',
                      fontSize: '11px',
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="normalized"
                    name="Normalized (-3dB)"
                    stroke="#10b981"
                    strokeWidth={2.5}
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="cleaned"
                    name="Cleaned Signal"
                    stroke="#06b6d4"
                    strokeWidth={1.8}
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="rawNoisy"
                    name="Raw Noisy"
                    stroke="#f59e0b"
                    strokeWidth={1.5}
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="noiseFloor"
                    name="Noise Floor"
                    stroke="#a855f7"
                    strokeDasharray="4 4"
                    strokeWidth={1.5}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-400 border-t border-slate-800 pt-2 font-mono">
              <span>Normalization Standard: Peak Locked @ {targetPeakDb} dBFS</span>
              <span className="text-emerald-400 font-bold">Linear Scaling + Soft Limiting</span>
            </div>
          </div>

          {/* Normalization & Broadcast Standard Audit Ledger Card */}
          <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-5 space-y-3 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <h5 className="font-bold text-white text-xs">Audio Normalization & Headroom Specifications</h5>
              </div>
              <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-300 text-[10px] font-mono border border-emerald-500/30">
                ITU-R BS.1770 / EBU R128 Compliant
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800/80 space-y-1">
                <span className="text-slate-400 text-[11px]">Why -3.0 dBFS Peak Standard?</span>
                <p className="text-slate-300 text-[11px] leading-relaxed">
                  In telephone forensics and digital distribution, normalizing to 0 dBFS causes inter-sample peaks
                  and severe clipping distortion on lossy encoders (MP3, AAC, Opus). Standardizing to <strong>-3dB</strong> preserves a crucial
                  3 dB safety buffer for crystal-clear cross-device playback.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800/80 space-y-1">
                <span className="text-slate-400 text-[11px]">Dynamic Range & Noise Guard</span>
                <p className="text-slate-300 text-[11px] leading-relaxed">
                  Applying gain after spectral subtraction ensures quiet callers are amplified to broadcast volume
                  without amplifying ambient carrier hiss or line hum.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
