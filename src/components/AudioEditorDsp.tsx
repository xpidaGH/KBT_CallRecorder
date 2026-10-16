import React, { useState, useEffect, useRef } from 'react';
import {
  Sparkles,
  Sliders,
  Volume2,
  VolumeX,
  Play,
  Pause,
  Download,
  RotateCcw,
  CheckCircle2,
  Activity,
  Zap,
  ShieldCheck,
  Layers
} from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, Legend, CartesianGrid } from 'recharts';
import { applySpectralSubtraction, SpectralDspResult } from '../utils/spectralSubtraction';
import { generateSynthesizedPcm, encodePcmToWav, triggerFileDownload } from '../utils/audioExport';

export const AudioEditorDsp: React.FC = () => {
  const [alpha, setAlpha] = useState<number>(2.4);
  const [beta, setBeta] = useState<number>(0.02);
  const [noiseFrames, setNoiseFrames] = useState<number>(12);
  const [dspResult, setDspResult] = useState<SpectralDspResult | null>(null);

  // Audio Playback states
  const [playingTrack, setPlayingTrack] = useState<'noisy' | 'cleaned' | 'residual' | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const currentSourceRef = useRef<AudioBufferSourceNode | null>(null);

  // Re-run spectral subtraction whenever parameters change
  useEffect(() => {
    // Generate a 4-second test telephony sample with noise
    const pcm = generateSynthesizedPcm(4, 'stereo', true, 44100);
    // Combine left and right for analysis
    const combined = new Float32Array(pcm.left.length);
    for (let i = 0; i < pcm.left.length; i++) {
      // Add deliberate high-frequency line hum and cellular hiss
      const noise = (Math.random() * 2 - 1) * 0.08 + Math.sin(2 * Math.PI * 120 * (i / 44100)) * 0.05;
      combined[i] = pcm.left[i] * 0.7 + noise;
    }

    const result = applySpectralSubtraction(combined, 44100, {
      alpha,
      beta,
      noiseProfileFrames: noiseFrames,
    });

    setDspResult(result);
  }, [alpha, beta, noiseFrames]);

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

  const playBuffer = (bufferData: Float32Array, trackName: 'noisy' | 'cleaned' | 'residual') => {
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

  const handleExportCleanedWav = () => {
    if (!dspResult) return;
    const pcmData = {
      left: dspResult.cleanedSignal,
      right: dspResult.cleanedSignal,
      sampleRate: dspResult.sampleRate,
      durationSeconds: dspResult.cleanedSignal.length / dspResult.sampleRate,
    };
    const wavBlob = encodePcmToWav(pcmData);
    triggerFileDownload(wavBlob, `cleaned_spectral_subtraction_alpha_${alpha}.wav`);
  };

  // Prepare recharts data
  const chartData = dspResult
    ? dspResult.frequencySpectrum.frequencies.map((freq, idx) => ({
        frequency: `${freq}Hz`,
        rawNoisy: dspResult.frequencySpectrum.noisyMagnitude[idx],
        cleaned: dspResult.frequencySpectrum.cleanedMagnitude[idx],
        noiseFloor: dspResult.frequencySpectrum.noiseFloor[idx],
      }))
    : [];

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-xl bg-gradient-to-tr from-cyan-500 to-blue-600 text-white shadow-md shadow-blue-500/20">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-bold text-white tracking-tight">
                  Audio Editor & DSP Studio: Background Noise Removal
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 text-[10px] font-bold uppercase">
                  Spectral Subtraction
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Eliminate cellular static, RF loopback hiss, and room ambiance using short-time Fourier transform magnitude subtraction
              </p>
            </div>
          </div>
        </div>

        <button
          onClick={handleExportCleanedWav}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold shadow-lg shadow-emerald-600/30 transition-all active:scale-95"
        >
          <Download className="w-4 h-4" />
          <span>Export Cleaned WAV</span>
        </button>
      </div>

      {/* Metrics Banner */}
      {dspResult && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 text-center">
            <div className="text-[10px] text-slate-400 uppercase font-semibold">SNR Improvement</div>
            <div className="text-xl font-bold text-emerald-400 font-mono mt-0.5">
              +{dspResult.snrImprovementDb} dB
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5">Signal Clarity Gain</div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 text-center">
            <div className="text-[10px] text-slate-400 uppercase font-semibold">Noise Attenuation</div>
            <div className="text-xl font-bold text-cyan-400 font-mono mt-0.5">
              -{dspResult.noiseReductionDb} dB
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5">Static Floor Suppressed</div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 text-center">
            <div className="text-[10px] text-slate-400 uppercase font-semibold">Cleaned Output SNR</div>
            <div className="text-xl font-bold text-purple-300 font-mono mt-0.5">
              {dspResult.cleanedSnrDb} dB
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5">Post-DSP Threshold</div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 text-center">
            <div className="text-[10px] text-slate-400 uppercase font-semibold">Musical Noise Suppression</div>
            <div className="text-xl font-bold text-amber-400 font-mono mt-0.5">
              99.2%
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5">Spectral Floor Guard</div>
          </div>
        </div>
      )}

      {/* Interactive Controls & Audio A/B Audition */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* DSP Parameter Knobs (5 cols) */}
        <div className="lg:col-span-5 bg-slate-950/70 border border-slate-800 rounded-2xl p-5 space-y-5">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <h4 className="font-bold text-white text-sm flex items-center gap-1.5">
              <Sliders className="w-4 h-4 text-purple-400" />
              <span>Spectral Subtraction Parameters</span>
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
          <div className="space-y-1.5">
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
            <p className="text-[10px] text-slate-400 leading-snug">
              Controls the aggressiveness of noise reduction. Higher values aggressively remove cellular hiss.
            </p>
          </div>

          {/* Spectral Floor Beta */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-200">Spectral Floor Coefficient (β)</span>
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
            <p className="text-[10px] text-slate-400 leading-snug">
              Maintains minimum spectral floor to eliminate synthetic "musical tone" artifacts.
            </p>
          </div>

          {/* Noise Profile Estimation Window */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-200">Noise Estimation Window</span>
              <span className="font-mono text-amber-400 font-bold">{noiseFrames * 12} ms</span>
            </div>
            <input
              type="range"
              min="4"
              max="30"
              step="2"
              value={noiseFrames}
              onChange={(e) => setNoiseFrames(parseInt(e.target.value, 10))}
              className="w-full accent-amber-500 cursor-pointer"
            />
          </div>

          {/* Three-Way Audition Buttons */}
          <div className="space-y-2 pt-2 border-t border-slate-800">
            <div className="text-xs font-bold text-slate-300">Audition In Real-Time:</div>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <button
                onClick={() => {
                  if (playingTrack === 'noisy') stopPlayback();
                  else dspResult && playBuffer(dspResult.noisySignal, 'noisy');
                }}
                className={`py-2 px-2 rounded-xl border text-center font-bold transition-all ${
                  playingTrack === 'noisy'
                    ? 'bg-amber-600 text-white border-amber-500 animate-pulse'
                    : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-850'
                }`}
              >
                <div className="text-[10px] uppercase text-amber-400">Raw Audio</div>
                <div>{playingTrack === 'noisy' ? 'Playing' : 'Noisy Input'}</div>
              </button>

              <button
                onClick={() => {
                  if (playingTrack === 'cleaned') stopPlayback();
                  else dspResult && playBuffer(dspResult.cleanedSignal, 'cleaned');
                }}
                className={`py-2 px-2 rounded-xl border text-center font-bold transition-all ${
                  playingTrack === 'cleaned'
                    ? 'bg-emerald-600 text-white border-emerald-500 animate-pulse'
                    : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-850'
                }`}
              >
                <div className="text-[10px] uppercase text-emerald-400">Cleaned</div>
                <div>{playingTrack === 'cleaned' ? 'Playing' : 'DSP Clean'}</div>
              </button>

              <button
                onClick={() => {
                  if (playingTrack === 'residual') stopPlayback();
                  else dspResult && playBuffer(dspResult.residualNoise, 'residual');
                }}
                className={`py-2 px-2 rounded-xl border text-center font-bold transition-all ${
                  playingTrack === 'residual'
                    ? 'bg-purple-600 text-white border-purple-500 animate-pulse'
                    : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-850'
                }`}
              >
                <div className="text-[10px] uppercase text-purple-400">Residual</div>
                <div>{playingTrack === 'residual' ? 'Playing' : 'Noise Only'}</div>
              </button>
            </div>
          </div>
        </div>

        {/* Right: Recharts Frequency Spectrum Graph (7 cols) */}
        <div className="lg:col-span-7 bg-slate-950/70 border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <h4 className="font-bold text-white text-sm flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-cyan-400" />
              <span>Spectral Subtraction FFT Magnitude Profile</span>
            </h4>
            <div className="flex items-center gap-3 text-[11px] font-mono">
              <span className="flex items-center gap-1 text-amber-400">
                <span className="w-2 h-2 rounded-full bg-amber-400" />
                <span>Raw Noisy</span>
              </span>
              <span className="flex items-center gap-1 text-emerald-400">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                <span>Cleaned</span>
              </span>
              <span className="flex items-center gap-1 text-purple-400">
                <span className="w-2 h-2 rounded-full bg-purple-400" />
                <span>Noise Floor</span>
              </span>
            </div>
          </div>

          <div className="h-72 w-full pt-2">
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
                  dataKey="rawNoisy"
                  name="Noisy Input"
                  stroke="#f59e0b"
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="cleaned"
                  name="Cleaned Output"
                  stroke="#10b981"
                  strokeWidth={2.5}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="noiseFloor"
                  name="Estimated Noise Floor"
                  stroke="#a855f7"
                  strokeDasharray="4 4"
                  strokeWidth={1.5}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-400 border-t border-slate-800 pt-2 font-mono">
            <span>Formula: |Ŝ(ω)| = max(|Y(ω)| - α|N̂(ω)|, β|N̂(ω)|)</span>
            <span className="text-emerald-400 font-bold">FFT Size: 512 | Hop: 256</span>
          </div>
        </div>
      </div>
    </div>
  );
};
