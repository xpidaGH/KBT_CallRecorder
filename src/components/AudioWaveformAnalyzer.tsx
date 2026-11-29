import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  BarChart2,
  Download,
  Loader2,
  Play,
  Radio,
  RotateCcw,
  Save,
  Scissors,
  Volume2
} from 'lucide-react';
import { CallRecordItem } from './LiveCallSimulator';
import { audioEngine } from '../utils/audioEngine';

interface AudioWaveformAnalyzerProps {
  record: CallRecordItem;
  isPlaying: boolean;
  playbackProgress: number;
  channelMode: 'stereo' | 'local-only' | 'remote-only';
  onSeek: (seconds: number) => void;
  isTrimMode?: boolean;
  onToggleTrimMode?: () => void;
  trimStart?: number;
  trimEnd?: number;
  onTrimRangeChange?: (start: number, end: number) => void;
  onPreviewTrimClip?: () => void;
  onSaveTrimmedClip?: (start: number, end: number, customName?: string) => Promise<void> | void;
  onDownloadTrimmedWav?: (start: number, end: number) => void;
  isSavingClip?: boolean;
}

type AnalyzerDisplayMode = 'oscilloscope' | 'amplitude-bars';

const formatTime = (secs: number) => {
  const safe = Math.max(0, Math.floor(secs));
  const mins = Math.floor(safe / 60);
  const rem = safe % 60;
  return `${mins.toString().padStart(2, '0')}:${rem.toString().padStart(2, '0')}`;
};

export const AudioWaveformAnalyzer: React.FC<AudioWaveformAnalyzerProps> = ({
  record,
  isPlaying,
  playbackProgress,
  channelMode,
  onSeek,
  isTrimMode = false,
  onToggleTrimMode,
  trimStart = 0,
  trimEnd = Math.max(1, record.durationSeconds),
  onTrimRangeChange,
  onPreviewTrimClip,
  onSaveTrimmedClip,
  onDownloadTrimmedWav,
  isSavingClip = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const scrubberRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const peakHoldRef = useRef<{ local: number; remote: number; caps: number[] }>({
    local: 0,
    remote: 0,
    caps: new Array(36).fill(0),
  });

  const [displayMode, setDisplayMode] = useState<AnalyzerDisplayMode>('oscilloscope');
  const [draggingHandle, setDraggingHandle] = useState<'start' | 'end' | null>(null);
  const [customClipName, setCustomClipName] = useState<string>('');
  const [liveLevels, setLiveLevels] = useState<{
    localPct: number;
    remotePct: number;
    localDb: string;
    remoteDb: string;
    peakDb: string;
  }>({
    localPct: 0,
    remotePct: 0,
    localDb: '-∞ dB',
    remoteDb: '-∞ dB',
    peakDb: '-∞ dBFS',
  });

  // Deterministic recording overview envelope seeded by record ID & duration
  const timelineEnvelope = useMemo(() => {
    const barCount = 56;
    let seed = 0;
    for (let i = 0; i < record.id.length; i++) {
      seed = (seed * 31 + record.id.charCodeAt(i)) % 100000;
    }

    return Array.from({ length: barCount }, (_, i) => {
      const progressSec = (i / barCount) * Math.max(1, record.durationSeconds);
      const waveA = Math.abs(Math.sin((i + (seed % 17)) * 0.42));
      const waveB = Math.abs(Math.cos((i + (seed % 11)) * 0.23));
      const speechPause = Math.sin(i * 0.19 + (seed % 7)) > -0.55 ? 1 : 0.25;
      const isBeepMarker =
        record.complianceMode === '1400hz' &&
        (i === 1 || Math.floor(progressSec) % 15 === 0) &&
        record.beepsInjected > 0;

      const rawAmplitude = Math.min(96, Math.max(14, Math.round((waveA * 48 + waveB * 34) * speechPause + 14)));
      return {
        index: i,
        amplitude: isBeepMarker ? Math.max(rawAmplitude, 88) : rawAmplitude,
        isBeepMarker,
      };
    });
  }, [record.id, record.durationSeconds, record.complianceMode, record.beepsInjected]);

  // Real-time Web Audio AnalyserNode render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let frameCounter = 0;

    const toDbfsString = (norm: number): string => {
      if (norm <= 0.004) return '-∞ dB';
      const db = Math.max(-48, Math.min(0, 20 * Math.log10(norm)));
      return `${db.toFixed(1)} dB`;
    };

    const drawFrame = () => {
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(300, Math.floor(rect.width));
      const height = Math.max(120, Math.floor(rect.height));

      if (canvas.width !== Math.floor(width * dpr) || canvas.height !== Math.floor(height * dpr)) {
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      // Background clear
      ctx.fillStyle = '#050814';
      ctx.fillRect(0, 0, width, height);

      // Grid lines & dB reference markers
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
      ctx.lineWidth = 1;
      [0.2, 0.5, 0.8].forEach((ratio) => {
        const y = height * ratio;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      });

      const { local: localWave, remote: remoteWave } = audioEngine.getWaveformData();
      const { local: localFreq, remote: remoteFreq } = audioEngine.getFrequencyData();

      let localSumSq = 0;
      let remoteSumSq = 0;
      let localPeakSample = 0;
      let remotePeakSample = 0;

      for (let i = 0; i < localWave.length; i++) {
        const normL = channelMode === 'remote-only' ? 0 : (localWave[i] - 128) / 128;
        const normR = channelMode === 'local-only' ? 0 : (remoteWave[i] - 128) / 128;
        localSumSq += normL * normL;
        remoteSumSq += normR * normR;
        if (Math.abs(normL) > localPeakSample) localPeakSample = Math.abs(normL);
        if (Math.abs(normR) > remotePeakSample) remotePeakSample = Math.abs(normR);
      }

      const rawLocalRms = Math.sqrt(localSumSq / localWave.length);
      const rawRemoteRms = Math.sqrt(remoteSumSq / remoteWave.length);

      // Scale gentle telephony oscillator RMS for crisp visual feedback while remaining accurate to audioEngine channels
      const scaledLocal = isPlaying && channelMode !== 'remote-only' ? Math.min(1, rawLocalRms * 6.5) : 0;
      const scaledRemote = isPlaying && channelMode !== 'local-only' ? Math.min(1, rawRemoteRms * 6.5) : 0;

      peakHoldRef.current.local = Math.max(scaledLocal, peakHoldRef.current.local * 0.96);
      peakHoldRef.current.remote = Math.max(scaledRemote, peakHoldRef.current.remote * 0.96);

      if (displayMode === 'oscilloscope') {
        const midY = height / 2;
        const visualGain = isPlaying ? 3.8 : 1.0;

        // Draw Left (Local) waveform
        if (channelMode !== 'remote-only') {
          ctx.beginPath();
          ctx.strokeStyle = isPlaying ? '#22d3ee' : 'rgba(34, 211, 238, 0.25)';
          ctx.lineWidth = 2;
          const sliceW = width / (localWave.length - 1);
          for (let i = 0; i < localWave.length; i++) {
            const dev = ((localWave[i] - 128) / 128) * visualGain;
            const y = midY + Math.max(-0.92, Math.min(0.92, dev)) * (height * 0.42);
            const x = i * sliceW;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }

        // Draw Right (Remote) waveform
        if (channelMode !== 'local-only') {
          ctx.beginPath();
          ctx.strokeStyle = isPlaying ? '#f472b6' : 'rgba(244, 114, 182, 0.25)';
          ctx.lineWidth = 2;
          const sliceW = width / (remoteWave.length - 1);
          for (let i = 0; i < remoteWave.length; i++) {
            const dev = ((remoteWave[i] - 128) / 128) * visualGain;
            const y = midY + Math.max(-0.92, Math.min(0.92, dev)) * (height * 0.42);
            const x = i * sliceW;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }

        // Draw composite amplitude envelope overlay in stereo mode
        if (isPlaying && channelMode === 'stereo') {
          ctx.beginPath();
          ctx.strokeStyle = 'rgba(168, 85, 247, 0.55)';
          ctx.lineWidth = 1.25;
          const sliceW = width / (localWave.length - 1);
          for (let i = 0; i < localWave.length; i++) {
            const avgDev = (((localWave[i] - 128) + (remoteWave[i] - 128)) / 256) * visualGain;
            const y = midY + Math.max(-0.92, Math.min(0.92, avgDev)) * (height * 0.42);
            const x = i * sliceW;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
      } else {
        // Live Amplitude & FFT Spectrum Bars Mode
        const barCount = 36;
        const gap = 4;
        const barWidth = Math.max(3, (width - gap * (barCount + 1)) / barCount);

        for (let b = 0; b < barCount; b++) {
          const binIdx = Math.min(localFreq.length - 1, Math.floor((b / barCount) * (localFreq.length * 0.55)));
          const fLocal = channelMode === 'remote-only' ? 0 : (localFreq[binIdx] || 0) / 255;
          const fRemote = channelMode === 'local-only' ? 0 : (remoteFreq[binIdx] || 0) / 255;
          const combined = isPlaying ? Math.min(1, Math.max(fLocal, fRemote) * 1.35 + (scaledLocal + scaledRemote) * 0.18) : 0.04;

          peakHoldRef.current.caps[b] = Math.max(combined, peakHoldRef.current.caps[b] * 0.94);

          const barH = Math.max(4, combined * (height - 20));
          const x = gap + b * (barWidth + gap);
          const y = height - 8 - barH;

          const grad = ctx.createLinearGradient(x, height - 8, x, y);
          if (channelMode === 'local-only') {
            grad.addColorStop(0, '#0891b2');
            grad.addColorStop(1, '#22d3ee');
          } else if (channelMode === 'remote-only') {
            grad.addColorStop(0, '#db2777');
            grad.addColorStop(1, '#f472b6');
          } else {
            grad.addColorStop(0, '#7c3aed');
            grad.addColorStop(0.6, '#a855f7');
            grad.addColorStop(1, '#10b981');
          }

          ctx.fillStyle = isPlaying ? grad : 'rgba(51, 65, 85, 0.5)';
          ctx.beginPath();
          ctx.roundRect(x, y, barWidth, barH, 3);
          ctx.fill();

          // Peak hold cap
          if (isPlaying) {
            const capY = height - 8 - Math.max(4, peakHoldRef.current.caps[b] * (height - 20)) - 3;
            ctx.fillStyle = '#e2e8f0';
            ctx.fillRect(x, Math.max(4, capY), barWidth, 2);
          }
        }
      }

      // Subtle standby status label inside canvas when paused
      if (!isPlaying) {
        ctx.fillStyle = 'rgba(148, 163, 184, 0.75)';
        ctx.font = '600 11px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('PRESS PLAY TO ENGAGE REAL-TIME WAVEFORM & AMPLITUDE ANALYZER', width / 2, height / 2 - 10);
      }

      ctx.restore();

      // Throttle React state updates (~15Hz) for smooth UI meter text
      frameCounter++;
      if (frameCounter % 4 === 0 || !isPlaying) {
        const localPct = Math.round(scaledLocal * 100);
        const remotePct = Math.round(scaledRemote * 100);
        const maxPeak = Math.max(
          peakHoldRef.current.local,
          peakHoldRef.current.remote,
          Math.min(1, Math.max(localPeakSample, remotePeakSample) * 3.5)
        );
        setLiveLevels({
          localPct,
          remotePct,
          localDb: isPlaying && channelMode !== 'remote-only' ? toDbfsString(scaledLocal) : '-∞ dB',
          remoteDb: isPlaying && channelMode !== 'local-only' ? toDbfsString(scaledRemote) : '-∞ dB',
          peakDb: isPlaying ? toDbfsString(maxPeak) : '-∞ dBFS',
        });
      }

      if (isPlaying) {
        rafRef.current = requestAnimationFrame(drawFrame);
      }
    };

    drawFrame();

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [isPlaying, channelMode, displayMode, record.id]);

  // Reset custom clip label when switching active recording
  useEffect(() => {
    setCustomClipName('');
  }, [record.id]);

  // Global mouse/touch drag listeners for Trim Start/End handles on the waveform timeline
  useEffect(() => {
    if (!draggingHandle || !onTrimRangeChange) return;

    const minClipLen = Math.min(1, Math.max(0.5, record.durationSeconds * 0.1));

    const updateFromClientX = (clientX: number) => {
      if (!scrubberRef.current) return;
      const rect = scrubberRef.current.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const targetSec = Math.round(ratio * record.durationSeconds * 10) / 10;

      if (draggingHandle === 'start') {
        const nextStart = Math.max(0, Math.min(targetSec, trimEnd - minClipLen));
        onTrimRangeChange(nextStart, trimEnd);
      } else {
        const nextEnd = Math.min(record.durationSeconds, Math.max(targetSec, trimStart + minClipLen));
        onTrimRangeChange(trimStart, nextEnd);
      }
    };

    const handleMouseMove = (e: MouseEvent) => updateFromClientX(e.clientX);
    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches[0]) updateFromClientX(e.touches[0].clientX);
    };
    const handleStopDrag = () => setDraggingHandle(null);

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleStopDrag);
    window.addEventListener('touchmove', handleTouchMove);
    window.addEventListener('touchend', handleStopDrag);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleStopDrag);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleStopDrag);
    };
  }, [draggingHandle, trimStart, trimEnd, record.durationSeconds, onTrimRangeChange]);

  const handleTimelineClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (draggingHandle || !scrubberRef.current) return;
    const rect = scrubberRef.current.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    onSeek(ratio * record.durationSeconds);
  };

  const progressPct = Math.min(
    100,
    Math.max(0, (playbackProgress / Math.max(1, record.durationSeconds)) * 100)
  );
  const trimStartPct = Math.min(
    100,
    Math.max(0, (trimStart / Math.max(1, record.durationSeconds)) * 100)
  );
  const trimEndPct = Math.min(
    100,
    Math.max(trimStartPct, (trimEnd / Math.max(1, record.durationSeconds)) * 100)
  );
  const trimmedDuration = Math.max(0, trimEnd - trimStart);

  return (
    <div className="p-4 rounded-2xl bg-slate-950/90 border border-slate-800 space-y-3.5 shadow-inner">
      {/* Header & Analyzer Mode Switch */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Activity className={`w-4 h-4 ${isPlaying ? 'text-emerald-400 animate-pulse' : 'text-purple-400'}`} />
          <span className="text-xs font-bold text-white">Live Audio Waveform & Amplitude Analyzer</span>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border ${
              isPlaying
                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                : 'bg-slate-900 text-slate-400 border-slate-700'
            }`}
          >
            {isPlaying ? 'LIVE SIGNAL' : 'STANDBY'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[10px] font-mono text-purple-300 bg-purple-500/10 px-2 py-0.5 rounded-md border border-purple-500/30">
            Peak: {liveLevels.peakDb}
          </span>

          {onToggleTrimMode && (
            <button
              type="button"
              onClick={onToggleTrimMode}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1.5 border transition-all active:scale-95 ${
                isTrimMode
                  ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-md shadow-amber-500/30'
                  : 'bg-slate-900 hover:bg-slate-800 text-amber-300 border-amber-500/30'
              }`}
              title="Toggle Trim Audio mode to mark start/end timestamps and save a sub-clip"
            >
              <Scissors className="w-3.5 h-3.5" />
              <span>Trim Audio</span>
            </button>
          )}

          <div className="flex items-center bg-slate-900 p-0.5 rounded-lg border border-slate-800 text-[11px]">
            <button
              type="button"
              onClick={() => setDisplayMode('oscilloscope')}
              className={`px-2 py-1 rounded-md flex items-center gap-1 transition-all ${
                displayMode === 'oscilloscope'
                  ? 'bg-purple-600 text-white font-bold'
                  : 'text-slate-400 hover:text-white'
              }`}
              title="Real-time Dual-Channel Oscilloscope Waveform"
            >
              <Radio className="w-3 h-3" />
              <span>Waveform</span>
            </button>
            <button
              type="button"
              onClick={() => setDisplayMode('amplitude-bars')}
              className={`px-2 py-1 rounded-md flex items-center gap-1 transition-all ${
                displayMode === 'amplitude-bars'
                  ? 'bg-purple-600 text-white font-bold'
                  : 'text-slate-400 hover:text-white'
              }`}
              title="Real-time FFT Amplitude Spectrum Bars"
            >
              <BarChart2 className="w-3 h-3" />
              <span>Spectrum</span>
            </button>
          </div>
        </div>
      </div>

      {/* Live Web Audio Analyser Canvas */}
      <div className="relative rounded-xl overflow-hidden border border-slate-800/90 bg-[#050814]">
        <canvas
          ref={canvasRef}
          className="w-full h-32 block"
        />

        {/* Legend overlay */}
        <div className="absolute top-2 left-2.5 flex items-center gap-3 text-[10px] font-mono pointer-events-none">
          <span className={`flex items-center gap-1 ${channelMode === 'remote-only' ? 'opacity-30' : 'text-cyan-300'}`}>
            <span className="w-2 h-2 rounded-full bg-cyan-400" />
            <span>CH-L Local</span>
          </span>
          <span className={`flex items-center gap-1 ${channelMode === 'local-only' ? 'opacity-30' : 'text-pink-300'}`}>
            <span className="w-2 h-2 rounded-full bg-pink-400" />
            <span>CH-R Remote</span>
          </span>
        </div>

        {record.complianceMode === '1400hz' && (
          <div className="absolute top-2 right-2.5 text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-950/80 text-emerald-300 border border-emerald-500/30 pointer-events-none">
            1400Hz Tone Active
          </div>
        )}
      </div>

      {/* Live Channel RMS Amplitude Meters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px] font-mono">
        <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-cyan-300 font-bold flex items-center gap-1">
              <Volume2 className="w-3 h-3" />
              <span>Left (Local) Amplitude</span>
            </span>
            <span className="text-slate-300">{liveLevels.localDb}</span>
          </div>
          <div className="h-2 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
            <div
              className="h-full bg-gradient-to-r from-cyan-500 to-emerald-400 transition-all duration-75 rounded-full"
              style={{ width: `${liveLevels.localPct}%` }}
            />
          </div>
        </div>

        <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-pink-300 font-bold flex items-center gap-1">
              <Volume2 className="w-3 h-3" />
              <span>Right (Remote) Amplitude</span>
            </span>
            <span className="text-slate-300">{liveLevels.remoteDb}</span>
          </div>
          <div className="h-2 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
            <div
              className="h-full bg-gradient-to-r from-pink-500 to-purple-400 transition-all duration-75 rounded-full"
              style={{ width: `${liveLevels.remotePct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Interactive Timeline Waveform Scrubber (with Dual-Handle Trim Selection) */}
      <div className="space-y-2 pt-1">
        <div
          ref={scrubberRef}
          onClick={handleTimelineClick}
          className={`h-14 bg-slate-900/90 rounded-xl border flex items-center px-3 gap-1 relative overflow-hidden cursor-pointer group select-none ${
            isTrimMode ? 'border-amber-500/50 ring-1 ring-amber-500/20' : 'border-slate-800'
          }`}
          title={
            isTrimMode
              ? 'Drag the amber Start/End handles to define sub-clip boundaries, or click to seek'
              : 'Click anywhere on the waveform timeline to seek playback'
          }
        >
          {/* Dimmed excluded areas outside trim bounds */}
          {isTrimMode && (
            <>
              <div
                className="absolute inset-y-0 left-0 bg-black/60 pointer-events-none z-10"
                style={{ width: `${trimStartPct}%` }}
              />
              <div
                className="absolute inset-y-0 right-0 bg-black/60 pointer-events-none z-10"
                style={{ width: `${Math.max(0, 100 - trimEndPct)}%` }}
              />
              <div
                className="absolute inset-y-0 bg-amber-500/15 border-y-2 border-amber-400/70 pointer-events-none z-10"
                style={{
                  left: `${trimStartPct}%`,
                  width: `${Math.max(0, trimEndPct - trimStartPct)}%`,
                }}
              />
            </>
          )}

          {timelineEnvelope.map((bar) => {
            const barPct = (bar.index / timelineEnvelope.length) * 100;
            const isPassed = barPct <= progressPct;
            const isInsideTrim = !isTrimMode || (barPct >= trimStartPct && barPct <= trimEndPct);
            return (
              <div key={bar.index} className="flex-1 flex flex-col items-center justify-center h-full">
                <span
                  className={`w-full rounded-full transition-colors ${
                    bar.isBeepMarker
                      ? isPassed
                        ? 'bg-emerald-400 shadow-sm shadow-emerald-400/50'
                        : 'bg-emerald-900/70'
                      : isTrimMode && isInsideTrim
                      ? isPassed
                        ? 'bg-amber-400'
                        : 'bg-amber-500/60'
                      : isPassed
                      ? channelMode === 'local-only'
                        ? 'bg-cyan-400'
                        : channelMode === 'remote-only'
                        ? 'bg-pink-400'
                        : 'bg-purple-500'
                      : 'bg-slate-800 group-hover:bg-slate-700'
                  }`}
                  style={{ height: `${bar.amplitude}%` }}
                />
              </div>
            );
          })}

          {/* Draggable Trim Start & End Handles */}
          {isTrimMode && onTrimRangeChange && (
            <>
              <div
                role="slider"
                aria-label="Trim start timestamp handle"
                aria-valuemin={0}
                aria-valuemax={trimEnd}
                aria-valuenow={trimStart}
                onMouseDown={(e) => {
                  e.stopPropagation();
                  setDraggingHandle('start');
                }}
                onTouchStart={(e) => {
                  e.stopPropagation();
                  setDraggingHandle('start');
                }}
                onClick={(e) => e.stopPropagation()}
                className="absolute top-0 bottom-0 w-3 -ml-1.5 bg-amber-400 hover:bg-amber-300 cursor-ew-resize z-20 flex items-center justify-center shadow-lg shadow-amber-500/40 rounded-sm"
                style={{ left: `${trimStartPct}%` }}
                title={`Trim Start: ${formatTime(trimStart)} (${trimStart.toFixed(1)}s)`}
              >
                <span className="w-0.5 h-5 bg-slate-950 rounded-full" />
              </div>

              <div
                role="slider"
                aria-label="Trim end timestamp handle"
                aria-valuemin={trimStart}
                aria-valuemax={record.durationSeconds}
                aria-valuenow={trimEnd}
                onMouseDown={(e) => {
                  e.stopPropagation();
                  setDraggingHandle('end');
                }}
                onTouchStart={(e) => {
                  e.stopPropagation();
                  setDraggingHandle('end');
                }}
                onClick={(e) => e.stopPropagation()}
                className="absolute top-0 bottom-0 w-3 -ml-1.5 bg-emerald-400 hover:bg-emerald-300 cursor-ew-resize z-20 flex items-center justify-center shadow-lg shadow-emerald-500/40 rounded-sm"
                style={{ left: `${trimEndPct}%` }}
                title={`Trim End: ${formatTime(trimEnd)} (${trimEnd.toFixed(1)}s)`}
              >
                <span className="w-0.5 h-5 bg-slate-950 rounded-full" />
              </div>
            </>
          )}

          {/* Playhead vertical cursor */}
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-white shadow-[0_0_8px_rgba(255,255,255,0.8)] pointer-events-none transition-all duration-100 z-20"
            style={{ left: `${progressPct}%` }}
          />
        </div>

        <div className="flex items-center justify-between text-xs text-slate-400 font-mono">
          <span>{formatTime(playbackProgress)}</span>
          <span className="text-[10px] text-slate-500">
            {isTrimMode
              ? `Trim Window: ${formatTime(trimStart)} → ${formatTime(trimEnd)} (${trimmedDuration.toFixed(1)}s)`
              : `Click waveform to seek • ${record.audioFormat?.toUpperCase() || 'PCM'}`}
          </span>
          <span>{formatTime(record.durationSeconds)}</span>
        </div>

        {/* ✂️ Trim Audio Control Panel */}
        {isTrimMode && onTrimRangeChange && (
          <div className="p-3.5 rounded-xl bg-slate-900/95 border border-amber-500/40 space-y-3 animate-fadeIn">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
              <div className="flex items-center gap-2">
                <Scissors className="w-4 h-4 text-amber-400" />
                <span className="text-xs font-bold text-white">Trim Audio Sub-Clip Extractor</span>
              </div>
              <span className="px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-300 border border-amber-500/30 font-mono text-[10px] font-bold">
                Sub-Clip Length: {trimmedDuration.toFixed(1)}s
              </span>
            </div>

            {/* Start / End Timestamp Steppers & Playhead Markers */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="trim-start-sec" className="text-[11px] font-mono text-amber-300 font-bold">
                    Start Time ({formatTime(trimStart)})
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const nextStart = Math.max(0, Math.min(Math.round(playbackProgress * 10) / 10, trimEnd - 1));
                      onTrimRangeChange(nextStart, trimEnd);
                    }}
                    className="px-2 py-0.5 rounded bg-amber-500/15 hover:bg-amber-500/30 text-amber-300 text-[10px] font-mono border border-amber-500/30 transition-colors"
                    title="Set Start timestamp to current playhead position"
                  >
                    Set = Playhead
                  </button>
                </div>
                <input
                  id="trim-start-sec"
                  type="number"
                  min={0}
                  max={Math.max(0, trimEnd - 1)}
                  step={0.5}
                  value={trimStart}
                  onChange={(e) => {
                    const val = Math.max(0, Math.min(Number(e.target.value) || 0, trimEnd - 1));
                    onTrimRangeChange(val, trimEnd);
                  }}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="trim-end-sec" className="text-[11px] font-mono text-emerald-300 font-bold">
                    End Time ({formatTime(trimEnd)})
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const nextEnd = Math.min(
                        record.durationSeconds,
                        Math.max(Math.round(playbackProgress * 10) / 10, trimStart + 1)
                      );
                      onTrimRangeChange(trimStart, nextEnd);
                    }}
                    className="px-2 py-0.5 rounded bg-emerald-500/15 hover:bg-emerald-500/30 text-emerald-300 text-[10px] font-mono border border-emerald-500/30 transition-colors"
                    title="Set End timestamp to current playhead position"
                  >
                    Set = Playhead
                  </button>
                </div>
                <input
                  id="trim-end-sec"
                  type="number"
                  min={Math.min(record.durationSeconds, trimStart + 1)}
                  max={record.durationSeconds}
                  step={0.5}
                  value={trimEnd}
                  onChange={(e) => {
                    const val = Math.min(
                      record.durationSeconds,
                      Math.max(Number(e.target.value) || trimStart + 1, trimStart + 1)
                    );
                    onTrimRangeChange(trimStart, val);
                  }}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            {/* Optional Sub-Clip Label + Action Buttons */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <input
                type="text"
                value={customClipName}
                onChange={(e) => setCustomClipName(e.target.value)}
                placeholder={`${record.callerName} (Clip ${formatTime(trimStart)}–${formatTime(trimEnd)})`}
                className="flex-1 min-w-[200px] px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                aria-label="Sub-clip name"
              />

              <button
                type="button"
                onClick={() => onTrimRangeChange(0, record.durationSeconds)}
                className="px-2.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors flex items-center gap-1"
                title="Reset trim markers to full recording"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Reset</span>
              </button>

              {onPreviewTrimClip && (
                <button
                  type="button"
                  onClick={onPreviewTrimClip}
                  className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-all active:scale-95 flex items-center gap-1.5 shadow-sm shadow-indigo-600/30"
                  title="Preview playback strictly between Start and End markers"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Preview Clip</span>
                </button>
              )}

              {onDownloadTrimmedWav && (
                <button
                  type="button"
                  onClick={() => onDownloadTrimmedWav(trimStart, trimEnd)}
                  className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-purple-300 border border-purple-500/30 text-xs font-bold transition-all active:scale-95 flex items-center gap-1.5"
                  title="Download trimmed sub-clip immediately as a 16-bit WAV file"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>.WAV</span>
                </button>
              )}

              {onSaveTrimmedClip && (
                <button
                  type="button"
                  disabled={isSavingClip || trimmedDuration < 0.5}
                  onClick={() => onSaveTrimmedClip(trimStart, trimEnd, customClipName.trim() || undefined)}
                  className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-emerald-500 hover:from-amber-400 hover:to-emerald-400 disabled:opacity-50 text-slate-950 text-xs font-extrabold transition-all active:scale-95 flex items-center gap-1.5 shadow-md shadow-emerald-600/20"
                  title="Save trimmed sub-clip as a new recording in Audio Matrix & Vault and Cloud Firestore"
                >
                  {isSavingClip ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Save className="w-3.5 h-3.5" />
                  )}
                  <span>Save Sub-Clip</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
