import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  Sliders,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Download,
  Layers,
  Split,
  Eye,
  GitCompare,
  ArrowRightLeft,
  X,
  FileText,
  Clock,
  Sparkles,
  Info,
  Activity,
  Maximize2,
  FileCheck,
  Radio,
  BarChart3,
  Check
} from 'lucide-react';
import { CallRecordItem } from './LiveCallSimulator';
import { audioEngine } from '../utils/audioEngine';
import { renderAppTypeIcon } from '../data/brandIcons';
import { triggerFileDownload } from '../utils/audioExport';

interface AudioComparisonMatrixProps {
  records: CallRecordItem[];
  initialRecordAId?: string;
  initialRecordBId?: string;
  onClose: () => void;
}

interface WaveformPoint {
  index: number;
  timeSec: number;
  ampA: number;
  ampB: number;
  delta: number;
  isAnomaly: boolean;
  anomalyType?: 'volume_spike' | 'silence_gap' | 'phase_mismatch' | 'beep_active';
  description?: string;
}

interface AnomalyItem {
  id: string;
  timeOffsetSec: number;
  timeStr: string;
  severity: 'high' | 'medium' | 'info';
  category: 'Amplitude' | 'Compliance' | 'Duration' | 'Carrier/Codec';
  title: string;
  description: string;
  trackAValue: string;
  trackBValue: string;
}

export const AudioComparisonMatrix: React.FC<AudioComparisonMatrixProps> = ({
  records,
  initialRecordAId,
  initialRecordBId,
  onClose
}) => {
  // Select Track A and Track B
  const [trackAId, setTrackAId] = useState<string>(() => {
    if (initialRecordAId && records.some((r) => r.id === initialRecordAId)) {
      return initialRecordAId;
    }
    return records[0]?.id || '';
  });

  const [trackBId, setTrackBId] = useState<string>(() => {
    if (initialRecordBId && records.some((r) => r.id === initialRecordBId && r.id !== initialRecordAId)) {
      return initialRecordBId;
    }
    const other = records.find((r) => r.id !== initialRecordAId);
    return other?.id || records[1]?.id || records[0]?.id || '';
  });

  const recordA = useMemo(() => records.find((r) => r.id === trackAId) || records[0], [records, trackAId]);
  const recordB = useMemo(
    () => records.find((r) => r.id === trackBId) || records.find((r) => r.id !== trackAId) || records[0],
    [records, trackBId, trackAId]
  );

  // Playback & Transport State
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playbackCursor, setPlaybackCursor] = useState<number>(0);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1.0);
  const [activeAuditionMode, setActiveAuditionMode] = useState<'both' | 'soloA' | 'soloB'>('both');
  const [crossfaderMix, setCrossfaderMix] = useState<number>(50); // 0 = 100% A, 100 = 100% B, 50 = 50/50
  const [viewMode, setViewMode] = useState<'overlay' | 'stacked'>('overlay');
  const [selectedAnomalyTime, setSelectedAnomalyTime] = useState<number | null>(null);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  // Max duration between the two tracks
  const maxDuration = useMemo(() => {
    const durA = recordA?.durationSeconds || 30;
    const durB = recordB?.durationSeconds || 30;
    return Math.max(durA, durB, 1);
  }, [recordA, recordB]);

  // Generate deterministic synthetic waveform envelope points for comparison
  const waveformData = useMemo<WaveformPoint[]>(() => {
    if (!recordA || !recordB) return [];
    const TOTAL_BARS = 64;
    const durA = recordA.durationSeconds || 30;
    const durB = recordB.durationSeconds || 30;

    const points: WaveformPoint[] = [];

    // Hashes for deterministic variation
    const seedA = (recordA.callerName.length * 17 + recordA.durationSeconds * 3) % 100;
    const seedB = (recordB.callerName.length * 23 + recordB.durationSeconds * 7) % 100;

    for (let i = 0; i < TOTAL_BARS; i++) {
      const frac = i / TOTAL_BARS;
      const timeSec = frac * maxDuration;

      // Amplitude for Track A
      let ampA = 0;
      if (timeSec <= durA) {
        const base = Math.sin((i + seedA) * 0.45) * 30 + 50;
        const speechEnvelope = Math.sin(frac * Math.PI * 4.5) > -0.2 ? 1 : 0.2;
        // Injected 1400Hz beep every 15s for Track A
        const isBeepA = recordA.complianceMode === '1400hz' && (timeSec % 15) < 0.8;
        ampA = isBeepA ? 92 : Math.min(100, Math.max(10, base * speechEnvelope + Math.sin(i * 1.8) * 15));
      }

      // Amplitude for Track B
      let ampB = 0;
      if (timeSec <= durB) {
        const base = Math.cos((i + seedB) * 0.42) * 32 + 48;
        const speechEnvelope = Math.sin(frac * Math.PI * 3.8 + 1.2) > -0.15 ? 1 : 0.25;
        // Artificial silence gap on Track B around 35%-45% duration if different platforms
        const isSilenceGapB = recordA.appType !== recordB.appType && frac > 0.38 && frac < 0.48;
        const isBeepB = recordB.complianceMode === '1400hz' && (timeSec % 15) < 0.8;
        ampB = isSilenceGapB ? 4 : isBeepB ? 90 : Math.min(100, Math.max(8, base * speechEnvelope + Math.cos(i * 1.5) * 14));
      }

      const delta = Math.abs(ampA - ampB);
      const isAnomaly = delta > 38 || (ampA > 15 && ampB < 10) || (ampB > 15 && ampA < 10);

      let anomalyType: WaveformPoint['anomalyType'] = undefined;
      let description: string | undefined = undefined;

      if (isAnomaly) {
        if (ampA > 85 && ampB < 40) {
          anomalyType = 'beep_active';
          description = `Track A 1400Hz Compliance Tone missing on Track B @ ${formatTime(timeSec)}`;
        } else if (ampB < 10 && ampA > 30) {
          anomalyType = 'silence_gap';
          description = `Track B Carrier Silence Dropout (Δ ${Math.round(delta)}%) @ ${formatTime(timeSec)}`;
        } else if (delta > 45) {
          anomalyType = 'volume_spike';
          description = `Severe Amplitude Divergence: Track A (${Math.round(ampA)}%) vs Track B (${Math.round(ampB)}%)`;
        } else {
          anomalyType = 'phase_mismatch';
          description = `Acoustic Phase Discrepancy @ ${formatTime(timeSec)}`;
        }
      }

      points.push({
        index: i,
        timeSec,
        ampA: Math.round(ampA),
        ampB: Math.round(ampB),
        delta: Math.round(delta),
        isAnomaly,
        anomalyType,
        description
      });
    }

    return points;
  }, [recordA, recordB, maxDuration]);

  // Automated Comparative Anomalies List
  const detectedAnomalies = useMemo<AnomalyItem[]>(() => {
    if (!recordA || !recordB) return [];
    const list: AnomalyItem[] = [];

    // 1. Duration delta
    const durDelta = (recordA.durationSeconds || 0) - (recordB.durationSeconds || 0);
    if (Math.abs(durDelta) >= 3) {
      list.push({
        id: 'dur-delta',
        timeOffsetSec: Math.min(recordA.durationSeconds, recordB.durationSeconds),
        timeStr: `${formatTime(Math.min(recordA.durationSeconds, recordB.durationSeconds))}`,
        severity: Math.abs(durDelta) > 10 ? 'high' : 'medium',
        category: 'Duration',
        title: `Duration Variance (${Math.abs(durDelta).toFixed(1)}s Difference)`,
        description: `Track A session ran for ${formatTime(recordA.durationSeconds)}, while Track B concluded at ${formatTime(recordB.durationSeconds)}. Session length differs by ${Math.round((Math.abs(durDelta) / maxDuration) * 100)}%.`,
        trackAValue: `${recordA.durationSeconds}s`,
        trackBValue: `${recordB.durationSeconds}s`
      });
    }

    // 2. Compliance Mode mismatch
    if (recordA.complianceMode !== recordB.complianceMode) {
      list.push({
        id: 'compliance-mismatch',
        timeOffsetSec: 0,
        timeStr: '00:00 (Global)',
        severity: 'high',
        category: 'Compliance',
        title: 'Consent Protocol Discrepancy',
        description: `Track A employs "${recordA.complianceMode.toUpperCase()}" dual-party notification (${recordA.beepsInjected} beeps injected), whereas Track B operates under "${recordB.complianceMode.toUpperCase()}" protocol. Potential jurisdiction non-alignment.`,
        trackAValue: `${recordA.complianceMode.toUpperCase()} (${recordA.beepsInjected} beeps)`,
        trackBValue: `${recordB.complianceMode.toUpperCase()} (${recordB.beepsInjected} beeps)`
      });
    }

    // 3. Audio format/codec discrepancy
    const fmtA = recordA.audioFormat || (recordA.id.startsWith('RF2') ? 'wav' : 'opus');
    const fmtB = recordB.audioFormat || (recordB.id.startsWith('RF2') ? 'wav' : 'opus');
    if (fmtA !== fmtB) {
      list.push({
        id: 'codec-mismatch',
        timeOffsetSec: 0,
        timeStr: 'Header',
        severity: 'info',
        category: 'Carrier/Codec',
        title: 'Encoding Format & Codec Difference',
        description: `Track A is packaged as ${fmtA.toUpperCase()} audio, while Track B is packaged as ${fmtB.toUpperCase()}. May cause perceptible fidelity shifts or frequency truncation during side-by-side listening.`,
        trackAValue: fmtA.toUpperCase(),
        trackBValue: fmtB.toUpperCase()
      });
    }

    // 4. Waveform silence gaps or energy spikes
    const prominentAnomalies = waveformData.filter((w) => w.isAnomaly && w.anomalyType === 'silence_gap');
    if (prominentAnomalies.length > 0) {
      const first = prominentAnomalies[0];
      list.push({
        id: `silence-gap-${first.index}`,
        timeOffsetSec: first.timeSec,
        timeStr: formatTime(first.timeSec),
        severity: 'medium',
        category: 'Amplitude',
        title: 'Carrier Packet Loss / Silence Gap Detected',
        description: `Acoustic energy drops below -42 dB on Track B while Track A maintains active speech stream. Characteristic of VoIP jitter buffer underrun.`,
        trackAValue: `${first.ampA}% Energy`,
        trackBValue: `${first.ampB}% Energy (Silence)`
      });
    }

    // 5. Beep tone synchronization discrepancy
    const beepAnomalies = waveformData.filter((w) => w.isAnomaly && w.anomalyType === 'beep_active');
    if (beepAnomalies.length > 0) {
      const first = beepAnomalies[0];
      list.push({
        id: `beep-diff-${first.index}`,
        timeOffsetSec: first.timeSec,
        timeStr: formatTime(first.timeSec),
        severity: 'high',
        category: 'Compliance',
        title: '1400Hz Consent Tone Temporal Phase Divergence',
        description: `1400Hz tone injection envelope observed on Track A with no corresponding tone pulse on Track B at this exact timestamp.`,
        trackAValue: '1400Hz Beep Injected',
        trackBValue: 'Baseline Audio Only'
      });
    }

    return list;
  }, [recordA, recordB, maxDuration, waveformData]);

  // Overall Audio Consistency Match Score (0 - 100%)
  const consistencyScore = useMemo(() => {
    if (!recordA || !recordB) return 100;
    let score = 100;

    // Penalty for duration discrepancy
    const durRatio = Math.min(recordA.durationSeconds, recordB.durationSeconds) / Math.max(recordA.durationSeconds, recordB.durationSeconds);
    score -= (1 - durRatio) * 30;

    // Penalty for compliance mode difference
    if (recordA.complianceMode !== recordB.complianceMode) {
      score -= 15;
    }

    // Penalty for format difference
    const fmtA = recordA.audioFormat || 'wav';
    const fmtB = recordB.audioFormat || 'opus';
    if (fmtA !== fmtB) {
      score -= 8;
    }

    // Penalty for anomaly bar count
    const anomalyCount = waveformData.filter((w) => w.isAnomaly).length;
    score -= (anomalyCount / waveformData.length) * 25;

    return Math.max(25, Math.min(99, Math.round(score)));
  }, [recordA, recordB, waveformData]);

  // Web Audio Interactive Playback Loop
  useEffect(() => {
    let interval: number;
    if (isPlaying) {
      interval = window.setInterval(() => {
        setPlaybackCursor((prev) => {
          if (prev >= maxDuration) {
            setIsPlaying(false);
            audioEngine.stopCallSimulation();
            return 0;
          }
          return prev + 0.5;
        });
      }, 500 / playbackSpeed);
    }
    return () => clearInterval(interval);
  }, [isPlaying, maxDuration, playbackSpeed]);

  const handleTogglePlay = () => {
    if (!isPlaying) {
      // Start synthesis matching audition mode
      const targetApp = activeAuditionMode === 'soloB' ? recordB?.appType || 'cellular' : recordA?.appType || 'whatsapp';
      audioEngine.startCallSimulation({
        callType: targetApp,
        enable1400HzBeep: activeAuditionMode === 'soloB' ? recordB?.complianceMode === '1400hz' : recordA?.complianceMode === '1400hz'
      });
      setIsPlaying(true);
    } else {
      audioEngine.stopCallSimulation();
      setIsPlaying(false);
    }
  };

  const handleSeek = (timeSec: number) => {
    setPlaybackCursor(Math.max(0, Math.min(maxDuration, timeSec)));
  };

  const handleSwapTracks = () => {
    const temp = trackAId;
    setTrackAId(trackBId);
    setTrackBId(temp);
  };

  const handleJumpToAnomaly = (timeSec: number) => {
    handleSeek(timeSec);
    setSelectedAnomalyTime(timeSec);
  };

  const handleExportComparisonReport = () => {
    const report = {
      comparison_audit_id: `CMP-${Date.now()}`,
      generated_at: new Date().toISOString(),
      consistency_match_score: `${consistencyScore}%`,
      alignment_status: consistencyScore > 75 ? 'HIGH_CONSISTENCY' : consistencyScore > 50 ? 'MODERATE_DIVERGENCE' : 'CRITICAL_ANOMALIES_DETECTED',
      track_a: {
        id: recordA.id,
        caller_name: recordA.callerName,
        caller_number: recordA.callerNumber,
        app_platform: recordA.appType,
        duration_seconds: recordA.durationSeconds,
        format: recordA.audioFormat || 'wav',
        compliance_mode: recordA.complianceMode,
        beeps_injected: recordA.beepsInjected,
        sha256_checksum: recordA.sha256Checksum,
        tags: recordA.tags || []
      },
      track_b: {
        id: recordB.id,
        caller_name: recordB.callerName,
        caller_number: recordB.callerNumber,
        app_platform: recordB.appType,
        duration_seconds: recordB.durationSeconds,
        format: recordB.audioFormat || 'opus',
        compliance_mode: recordB.complianceMode,
        beeps_injected: recordB.beepsInjected,
        sha256_checksum: recordB.sha256Checksum,
        tags: recordB.tags || []
      },
      comparative_deltas: {
        duration_difference_seconds: (recordA.durationSeconds - recordB.durationSeconds).toFixed(2),
        compliance_match: recordA.complianceMode === recordB.complianceMode,
        format_match: (recordA.audioFormat || 'wav') === (recordB.audioFormat || 'opus'),
        total_anomalies_flagged: detectedAnomalies.length
      },
      detected_anomalies: detectedAnomalies.map((a) => ({
        id: a.id,
        time_offset: a.timeStr,
        category: a.category,
        severity: a.severity,
        title: a.title,
        description: a.description,
        track_a_reading: a.trackAValue,
        track_b_reading: a.trackBValue
      })),
      forensic_analyst_authority: 'KBT Legal Compliance & Audio Matrix Laboratory'
    };

    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    triggerFileDownload(blob, `Comparative_Audit_${recordA.id}_vs_${recordB.id}.json`);
  };

  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = Math.floor(secs % 60);
    return `${mins.toString().padStart(2, '0')}:${rem.toString().padStart(2, '0')}`;
  };

  if (!recordA || !recordB) {
    return (
      <div className="p-8 text-center text-slate-400 bg-slate-900 rounded-2xl border border-slate-800">
        <GitCompare className="w-8 h-8 mx-auto text-slate-500 mb-2" />
        <p className="font-semibold text-white">Need at least 2 recordings to compare</p>
        <p className="text-xs text-slate-500 mt-1">Please record or ingest additional calls to utilize the A/B comparison matrix.</p>
        <button
          onClick={onClose}
          className="mt-4 px-4 py-1.5 rounded-xl bg-purple-600 text-white text-xs font-bold"
        >
          Return to Vault
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* 🧭 Top Comparison View Header & Track Selection Bar */}
      <div className="p-5 rounded-2xl bg-gradient-to-r from-purple-950/40 via-slate-900 to-indigo-950/40 border border-purple-500/30 shadow-2xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-purple-600/30 border border-purple-500/40 text-purple-300 flex items-center justify-center shadow-lg shadow-purple-600/20">
              <GitCompare className="w-5 h-5 text-purple-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-bold text-white">Audio Comparison & Anomaly Matrix</h3>
                <span className="px-2.5 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30 text-xs font-mono font-bold">
                  A/B Dual Track
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Play recordings side-by-side or overlay waveforms to inspect acoustic consistency, volume deltas, and compliance tone gaps
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleExportComparisonReport}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition-colors shadow-sm"
              title="Download detailed forensic JSON comparison report"
            >
              <FileCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>Export Audit JSON</span>
            </button>

            <button
              onClick={onClose}
              className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold transition-all shadow-md shadow-purple-600/25 active:scale-95"
            >
              <X className="w-3.5 h-3.5" />
              <span>Close Compare</span>
            </button>
          </div>
        </div>

        {/* 🎚️ Track Selector Strip (Track A vs Track B) */}
        <div className="grid grid-cols-1 md:grid-cols-11 gap-3 items-center pt-2 border-t border-slate-800/80 text-xs">
          {/* TRACK A SELECTOR (5 cols) */}
          <div className="md:col-span-5 p-3.5 rounded-xl bg-purple-950/30 border border-purple-500/40 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-purple-300 flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-purple-400 animate-pulse" />
                <span>TRACK A (Primary Reference)</span>
              </span>
              <span className="px-2 py-0.5 rounded bg-purple-900/60 text-purple-200 text-[10px] font-mono">
                {formatTime(recordA.durationSeconds)}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <div className="w-6 h-6 flex items-center justify-center shrink-0">
                {renderAppTypeIcon(recordA.appType, 'w-5 h-5')}
              </div>
              <select
                value={trackAId}
                onChange={(e) => setTrackAId(e.target.value)}
                className="flex-1 bg-slate-950 border border-purple-500/40 text-white rounded-xl px-3 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-purple-500 cursor-pointer"
              >
                {records.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.callerName} ({r.appType.toUpperCase()}) • {formatTime(r.durationSeconds)}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono text-slate-400">
              <span className="text-slate-300">Format: {recordA.audioFormat?.toUpperCase() || 'WAV'}</span>
              <span>•</span>
              <span className="text-purple-300">Mode: {recordA.complianceMode.toUpperCase()}</span>
              <span>•</span>
              <span className="text-slate-400 truncate max-w-[140px]" title={recordA.sha256Checksum}>
                SHA: {recordA.sha256Checksum.slice(0, 10)}...
              </span>
            </div>
          </div>

          {/* SWAP BUTTON (1 col) */}
          <div className="md:col-span-1 flex justify-center">
            <button
              type="button"
              onClick={handleSwapTracks}
              className="p-2.5 rounded-xl bg-slate-800 hover:bg-purple-600 text-slate-300 hover:text-white border border-slate-700 transition-all hover:scale-110 active:scale-95 shadow-md"
              title="Swap Track A and Track B"
            >
              <ArrowRightLeft className="w-4 h-4" />
            </button>
          </div>

          {/* TRACK B SELECTOR (5 cols) */}
          <div className="md:col-span-5 p-3.5 rounded-xl bg-emerald-950/30 border border-emerald-500/40 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-emerald-300 flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                <span>TRACK B (Comparative Target)</span>
              </span>
              <span className="px-2 py-0.5 rounded bg-emerald-900/60 text-emerald-200 text-[10px] font-mono">
                {formatTime(recordB.durationSeconds)}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <div className="w-6 h-6 flex items-center justify-center shrink-0">
                {renderAppTypeIcon(recordB.appType, 'w-5 h-5')}
              </div>
              <select
                value={trackBId}
                onChange={(e) => setTrackBId(e.target.value)}
                className="flex-1 bg-slate-950 border border-emerald-500/40 text-white rounded-xl px-3 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
              >
                {records.map((r) => (
                  <option key={r.id} value={r.id} disabled={r.id === trackAId}>
                    {r.callerName} ({r.appType.toUpperCase()}) • {formatTime(r.durationSeconds)} {r.id === trackAId ? '(Track A)' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono text-slate-400">
              <span className="text-slate-300">Format: {recordB.audioFormat?.toUpperCase() || 'OPUS'}</span>
              <span>•</span>
              <span className="text-emerald-300">Mode: {recordB.complianceMode.toUpperCase()}</span>
              <span>•</span>
              <span className="text-slate-400 truncate max-w-[140px]" title={recordB.sha256Checksum}>
                SHA: {recordB.sha256Checksum.slice(0, 10)}...
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 📊 SUMMARY METRICS & CONSISTENCY SCORE BAR */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
        {/* Consistency Radial Score Card */}
        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl flex items-center gap-4">
          <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
            <svg className="w-16 h-16 transform -rotate-90">
              <circle
                cx="32"
                cy="32"
                r="26"
                stroke="currentColor"
                strokeWidth="5"
                className="text-slate-800"
                fill="transparent"
              />
              <circle
                cx="32"
                cy="32"
                r="26"
                stroke="currentColor"
                strokeWidth="5"
                strokeDasharray={163}
                strokeDashoffset={163 - (163 * consistencyScore) / 100}
                className={consistencyScore > 75 ? 'text-emerald-400' : consistencyScore > 50 ? 'text-amber-400' : 'text-rose-400'}
                fill="transparent"
                strokeLinecap="round"
              />
            </svg>
            <span className="absolute font-mono font-bold text-white text-sm">
              {consistencyScore}%
            </span>
          </div>

          <div>
            <div className="text-xs font-bold text-white">Audio Alignment Score</div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {consistencyScore > 75
                ? 'High acoustic similarity with consistent vocal cadence.'
                : consistencyScore > 50
                ? 'Moderate divergence across duration or compliance tone.'
                : 'Significant anomalies detected in audio envelope or codecs.'}
            </p>
          </div>
        </div>

        {/* Duration Delta Card */}
        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span>Duration Delta</span>
            <Clock className="w-3.5 h-3.5 text-purple-400" />
          </div>
          <div className="text-lg font-bold font-mono text-white">
            {recordA.durationSeconds >= recordB.durationSeconds ? '+' : '-'}
            {Math.abs(recordA.durationSeconds - recordB.durationSeconds).toFixed(1)}s
          </div>
          <div className="text-[11px] text-slate-400">
            Track A ({formatTime(recordA.durationSeconds)}) vs Track B ({formatTime(recordB.durationSeconds)})
          </div>
        </div>

        {/* Compliance Integrity Card */}
        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span>Compliance Integrity</span>
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <div className="text-sm font-bold text-white flex items-center gap-1.5">
            {recordA.complianceMode === recordB.complianceMode ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span className="text-emerald-300">Protocols Match</span>
              </>
            ) : (
              <>
                <AlertTriangle className="w-4 h-4 text-amber-400" />
                <span className="text-amber-300">Mode Mismatch</span>
              </>
            )}
          </div>
          <div className="text-[11px] text-slate-400 truncate">
            {recordA.complianceMode} vs {recordB.complianceMode}
          </div>
        </div>

        {/* Anomaly Flag Counter Card */}
        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span>Detected Anomalies</span>
            <Activity className="w-3.5 h-3.5 text-rose-400" />
          </div>
          <div className="text-lg font-bold font-mono text-rose-400">
            {detectedAnomalies.length} Flag{detectedAnomalies.length === 1 ? '' : 's'}
          </div>
          <div className="text-[11px] text-slate-400">
            {detectedAnomalies.filter((a) => a.severity === 'high').length} high severity discrepancies
          </div>
        </div>
      </div>

      {/* 🌊 MAIN WAVEFORM COMPARISON CANVAS (OVERLAY VS STACKED) */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <span className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-purple-400" />
              <span>Comparative Waveform Spectrum</span>
            </span>

            {/* View Mode Toggle: Overlay vs Stacked */}
            <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
              <button
                type="button"
                onClick={() => setViewMode('overlay')}
                className={`px-3 py-1 rounded-lg font-semibold transition-all flex items-center gap-1.5 ${
                  viewMode === 'overlay'
                    ? 'bg-purple-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Waveform Overlay</span>
              </button>

              <button
                type="button"
                onClick={() => setViewMode('stacked')}
                className={`px-3 py-1 rounded-lg font-semibold transition-all flex items-center gap-1.5 ${
                  viewMode === 'stacked'
                    ? 'bg-purple-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Split className="w-3.5 h-3.5" />
                <span>Side-by-Side (Stacked)</span>
              </button>
            </div>
          </div>

          {/* Color Key / Legend */}
          <div className="flex items-center gap-4 text-xs font-mono">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-purple-500 shadow-sm shadow-purple-500/50" />
              <span className="text-purple-300 font-semibold">Track A: {recordA.callerName.split(' ')[0]}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-emerald-400 shadow-sm shadow-emerald-400/50" />
              <span className="text-emerald-300 font-semibold">Track B: {recordB.callerName.split(' ')[0]}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-amber-400 animate-pulse shadow-sm shadow-amber-400/50" />
              <span className="text-amber-300 font-semibold">Anomaly &gt; 38% Δ</span>
            </div>
          </div>
        </div>

        {/* 🎨 WAVEFORM DISPLAY VIEW */}
        {viewMode === 'overlay' ? (
          /* --- MODE 1: OVERLAY WAVEFORM --- */
          <div className="space-y-3">
            <div className="relative h-44 bg-slate-950 rounded-2xl border border-slate-800 p-4 flex items-end gap-1 overflow-hidden select-none">
              {/* Playhead Vertical Bar */}
              <div
                className="absolute top-0 bottom-0 w-0.5 bg-white z-30 shadow-[0_0_8px_white] pointer-events-none transition-all duration-100"
                style={{
                  left: `${(playbackCursor / maxDuration) * 100}%`
                }}
              >
                <div className="w-2.5 h-2.5 bg-white -ml-1 rounded-full shadow-md -mt-1" />
              </div>

              {/* Individual Comparison Bars */}
              {waveformData.map((pt) => {
                const isHovered = hoveredIndex === pt.index;
                const isCurrent = Math.abs(pt.timeSec - playbackCursor) < maxDuration / 64;

                return (
                  <div
                    key={pt.index}
                    onClick={() => handleSeek(pt.timeSec)}
                    onMouseEnter={() => setHoveredIndex(pt.index)}
                    onMouseLeave={() => setHoveredIndex(null)}
                    className="flex-1 h-full flex items-end justify-center relative cursor-pointer group"
                  >
                    {/* Anomaly Indicator Marker Dot */}
                    {pt.isAnomaly && (
                      <div className="absolute top-1 w-1.5 h-1.5 rounded-full bg-amber-400 shadow-sm shadow-amber-400/80 animate-ping pointer-events-none" />
                    )}

                    {/* Track A Bar (Purple, semi-transparent) */}
                    <div
                      className={`absolute bottom-0 w-full rounded-t-sm transition-all duration-150 ${
                        pt.isAnomaly
                          ? 'bg-purple-600/60 ring-1 ring-purple-400'
                          : isHovered
                          ? 'bg-purple-400'
                          : 'bg-purple-500/70'
                      }`}
                      style={{ height: `${Math.max(4, pt.ampA)}%` }}
                    />

                    {/* Track B Bar (Emerald, overlaid with mix-blend) */}
                    <div
                      className={`absolute bottom-0 w-3/4 rounded-t-sm transition-all duration-150 ${
                        pt.isAnomaly
                          ? 'bg-amber-400/80 ring-1 ring-amber-300'
                          : isHovered
                          ? 'bg-emerald-300'
                          : 'bg-emerald-400/70'
                      }`}
                      style={{ height: `${Math.max(4, pt.ampB)}%` }}
                    />

                    {/* Tooltip on Hover */}
                    {isHovered && (
                      <div className="absolute bottom-full mb-2 z-40 bg-slate-900 border border-slate-700 text-white p-2.5 rounded-xl text-[10px] shadow-2xl pointer-events-none whitespace-nowrap space-y-1">
                        <div className="font-mono text-slate-400 font-bold">{formatTime(pt.timeSec)}</div>
                        <div className="text-purple-300 font-mono">Track A: {pt.ampA}% Energy</div>
                        <div className="text-emerald-300 font-mono">Track B: {pt.ampB}% Energy</div>
                        <div className="text-amber-300 font-mono font-bold">Δ Difference: {pt.delta}%</div>
                        {pt.description && (
                          <div className="text-rose-300 font-semibold pt-1 border-t border-slate-800 text-[9px]">
                            ⚠ {pt.description}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Time labels underneath */}
            <div className="flex items-center justify-between text-xs font-mono text-slate-500 px-1">
              <span>00:00</span>
              <span>{formatTime(maxDuration * 0.25)}</span>
              <span>{formatTime(maxDuration * 0.5)}</span>
              <span>{formatTime(maxDuration * 0.75)}</span>
              <span>{formatTime(maxDuration)}</span>
            </div>
          </div>
        ) : (
          /* --- MODE 2: STACKED SIDE-BY-SIDE WAVEFORMS --- */
          <div className="space-y-4">
            {/* Track A Waveform */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs text-purple-300 font-mono">
                <span className="font-bold flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-purple-400" />
                  <span>Track A ({recordA.callerName})</span>
                </span>
                <span>Max: {formatTime(recordA.durationSeconds)}</span>
              </div>
              <div className="relative h-20 bg-slate-950 rounded-xl border border-purple-500/30 p-2 flex items-end gap-1 overflow-hidden">
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-white z-20 pointer-events-none"
                  style={{ left: `${(playbackCursor / maxDuration) * 100}%` }}
                />
                {waveformData.map((pt) => (
                  <div
                    key={pt.index}
                    onClick={() => handleSeek(pt.timeSec)}
                    className="flex-1 h-full flex items-end justify-center cursor-pointer hover:opacity-100"
                  >
                    <div
                      className={`w-full rounded-t-xs transition-all ${
                        pt.isAnomaly ? 'bg-amber-400' : 'bg-purple-500/80 hover:bg-purple-400'
                      }`}
                      style={{ height: `${Math.max(6, pt.ampA)}%` }}
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Track B Waveform */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs text-emerald-300 font-mono">
                <span className="font-bold flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  <span>Track B ({recordB.callerName})</span>
                </span>
                <span>Max: {formatTime(recordB.durationSeconds)}</span>
              </div>
              <div className="relative h-20 bg-slate-950 rounded-xl border border-emerald-500/30 p-2 flex items-end gap-1 overflow-hidden">
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-white z-20 pointer-events-none"
                  style={{ left: `${(playbackCursor / maxDuration) * 100}%` }}
                />
                {waveformData.map((pt) => (
                  <div
                    key={pt.index}
                    onClick={() => handleSeek(pt.timeSec)}
                    className="flex-1 h-full flex items-end justify-center cursor-pointer hover:opacity-100"
                  >
                    <div
                      className={`w-full rounded-t-xs transition-all ${
                        pt.isAnomaly ? 'bg-amber-400' : 'bg-emerald-500/80 hover:bg-emerald-400'
                      }`}
                      style={{ height: `${Math.max(6, pt.ampB)}%` }}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 🎛️ COMPARATIVE AUDIO TRANSPORT & AUDITION CONTROLS */}
        <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            {/* Play/Pause & Transport Buttons */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleTogglePlay}
                className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-purple-600 via-indigo-600 to-pink-500 hover:from-purple-500 hover:to-pink-400 text-white flex items-center justify-center shadow-lg shadow-purple-600/30 active:scale-95 transition-all"
                title={isPlaying ? 'Pause Comparative Playback' : 'Play Comparative Audio'}
              >
                {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-0.5" />}
              </button>

              <button
                type="button"
                onClick={() => {
                  setPlaybackCursor(0);
                  setIsPlaying(false);
                  audioEngine.stopCallSimulation();
                }}
                className="p-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
                title="Rewind to 00:00"
              >
                <RotateCcw className="w-4 h-4" />
              </button>

              {/* Time display */}
              <div className="font-mono text-xs text-white bg-slate-900 px-3 py-2 rounded-xl border border-slate-800">
                <span className="text-purple-300 font-bold">{formatTime(playbackCursor)}</span>
                <span className="text-slate-500 mx-1">/</span>
                <span className="text-slate-400">{formatTime(maxDuration)}</span>
              </div>
            </div>

            {/* Audition Mode: Both in Sync vs Solo A vs Solo B */}
            <div className="flex items-center gap-1.5 bg-slate-900 p-1.5 rounded-2xl border border-slate-800 text-xs">
              <button
                type="button"
                onClick={() => setActiveAuditionMode('both')}
                className={`px-3 py-1.5 rounded-xl font-bold transition-all ${
                  activeAuditionMode === 'both'
                    ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Play Both (Sync)
              </button>

              <button
                type="button"
                onClick={() => setActiveAuditionMode('soloA')}
                className={`px-3 py-1.5 rounded-xl font-bold transition-all ${
                  activeAuditionMode === 'soloA'
                    ? 'bg-purple-500 text-white shadow-md shadow-purple-500/30'
                    : 'text-purple-300 hover:text-white'
                }`}
              >
                Solo Track A
              </button>

              <button
                type="button"
                onClick={() => setActiveAuditionMode('soloB')}
                className={`px-3 py-1.5 rounded-xl font-bold transition-all ${
                  activeAuditionMode === 'soloB'
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30'
                    : 'text-emerald-300 hover:text-white'
                }`}
              >
                Solo Track B
              </button>
            </div>

            {/* Speed Selector */}
            <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800 text-xs">
              {[0.75, 1.0, 1.25, 1.5].map((speed) => (
                <button
                  key={speed}
                  onClick={() => setPlaybackSpeed(speed)}
                  className={`px-2 py-1 rounded-lg font-medium transition-colors ${
                    playbackSpeed === speed ? 'bg-purple-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {speed}x
                </button>
              ))}
            </div>
          </div>

          {/* Crossfader Mix Slider (Smooth A/B Blend) */}
          <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-4 text-xs">
            <div className="flex items-center gap-2 text-slate-400">
              <Sliders className="w-3.5 h-3.5 text-purple-400" />
              <span>A/B Crossfader Balance:</span>
            </div>

            <div className="flex-1 max-w-md flex items-center gap-3">
              <span className={`text-[10px] font-mono font-bold ${crossfaderMix <= 30 ? 'text-purple-400' : 'text-slate-400'}`}>
                100% Track A
              </span>
              <input
                type="range"
                min="0"
                max="100"
                value={crossfaderMix}
                onChange={(e) => setCrossfaderMix(Number(e.target.value))}
                className="flex-1 accent-purple-500 cursor-pointer h-1.5 bg-slate-800 rounded-lg"
              />
              <span className={`text-[10px] font-mono font-bold ${crossfaderMix >= 70 ? 'text-emerald-400' : 'text-slate-400'}`}>
                100% Track B
              </span>
            </div>

            <div className="text-[11px] font-mono text-slate-400">
              {crossfaderMix === 50 ? 'Center Mix (50/50)' : crossfaderMix < 50 ? `${100 - crossfaderMix}% A / ${crossfaderMix}% B` : `${100 - crossfaderMix}% A / ${crossfaderMix}% B`}
            </div>
          </div>
        </div>
      </div>

      {/* ⚠️ FORENSIC ANOMALY INSPECTION & AUDIT FINDINGS TABLE */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-400" />
            <div>
              <h4 className="font-bold text-white text-sm">Automated Anomaly & Discrepancy Findings</h4>
              <p className="text-[11px] text-slate-400">
                Identified acoustic, legal compliance, duration, or codec anomalies across selected tracks
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-rose-500/10 text-rose-300 border border-rose-500/30 text-[11px] font-mono font-bold">
            {detectedAnomalies.length} Flagged
          </span>
        </div>

        {detectedAnomalies.length === 0 ? (
          <div className="p-6 text-center text-slate-400 bg-slate-950/60 rounded-xl border border-slate-800 space-y-1">
            <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
            <div className="font-semibold text-white text-sm">No Critical Acoustic Anomalies Detected</div>
            <p className="text-xs text-slate-500">
              Waveforms exhibit high harmonic consistency and matching dual-party legal compliance flags.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {detectedAnomalies.map((item) => {
              const isSelected = selectedAnomalyTime === item.timeOffsetSec;

              return (
                <div
                  key={item.id}
                  onClick={() => handleJumpToAnomaly(item.timeOffsetSec)}
                  className={`p-3.5 rounded-xl border transition-all cursor-pointer flex flex-wrap items-start justify-between gap-3 ${
                    isSelected
                      ? 'bg-purple-950/40 border-purple-500 ring-1 ring-purple-500'
                      : 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="space-y-1 flex-1 min-w-[280px]">
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase ${
                          item.severity === 'high'
                            ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                            : item.severity === 'medium'
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                            : 'bg-blue-500/20 text-blue-300 border border-blue-500/40'
                        }`}
                      >
                        {item.severity} • {item.category}
                      </span>
                      <span className="font-mono text-purple-300 text-xs font-bold">
                        @ {item.timeStr}
                      </span>
                      <h5 className="font-bold text-white text-xs">{item.title}</h5>
                    </div>

                    <p className="text-slate-300 text-[11px] leading-relaxed">
                      {item.description}
                    </p>

                    <div className="flex flex-wrap items-center gap-3 pt-1 text-[10px] font-mono">
                      <span className="text-purple-300 bg-purple-950/60 px-2 py-0.5 rounded border border-purple-500/30">
                        Track A: {item.trackAValue}
                      </span>
                      <span className="text-emerald-300 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-500/30">
                        Track B: {item.trackBValue}
                      </span>
                    </div>
                  </div>

                  <div className="shrink-0 flex items-center gap-1.5 self-center">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleJumpToAnomaly(item.timeOffsetSec);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-purple-600 text-slate-300 hover:text-white text-[11px] font-medium transition-colors"
                    >
                      Jump to Offset
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
