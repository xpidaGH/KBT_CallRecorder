import React, { useState, useEffect, useRef } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Sliders,
  ShieldCheck,
  FileCheck,
  Download,
  Share2,
  User,
  Headphones,
  CheckCircle,
  FileText
} from 'lucide-react';
import { CallRecordItem } from './LiveCallSimulator';
import { audioEngine } from '../utils/audioEngine';

interface AudioMatrixPlayerProps {
  records: CallRecordItem[];
}

export const AudioMatrixPlayer: React.FC<AudioMatrixPlayerProps> = ({ records }) => {
  const [selectedRecordId, setSelectedRecordId] = useState<string>(records[0]?.id || '');
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playbackProgress, setPlaybackProgress] = useState<number>(0);
  const [channelMode, setChannelMode] = useState<'stereo' | 'local-only' | 'remote-only'>('stereo');
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1.0);

  const activeRecord = records.find((r) => r.id === selectedRecordId) || records[0];

  useEffect(() => {
    if (records.length > 0 && !records.some((r) => r.id === selectedRecordId)) {
      setSelectedRecordId(records[0].id);
    }
  }, [records, selectedRecordId]);

  useEffect(() => {
    let interval: number;
    if (isPlaying && activeRecord) {
      interval = window.setInterval(() => {
        setPlaybackProgress((prev) => {
          if (prev >= activeRecord.durationSeconds) {
            setIsPlaying(false);
            return 0;
          }
          return prev + 0.5;
        });
      }, 500 / playbackSpeed);
    }
    return () => clearInterval(interval);
  }, [isPlaying, activeRecord, playbackSpeed]);

  const handleTogglePlay = () => {
    if (!isPlaying) {
      audioEngine.startCallSimulation({
        callType: activeRecord?.appType || 'whatsapp',
        enable1400HzBeep: false
      });
      audioEngine.setChannelMode(channelMode);
      setIsPlaying(true);
    } else {
      audioEngine.stopCallSimulation();
      setIsPlaying(false);
    }
  };

  const handleChannelModeChange = (mode: 'stereo' | 'local-only' | 'remote-only') => {
    setChannelMode(mode);
    audioEngine.setChannelMode(mode);
  };

  const handleExportCertificate = () => {
    if (!activeRecord) return;
    const cert = {
      record_id: activeRecord.id,
      timestamp: activeRecord.timestamp,
      duration_seconds: activeRecord.durationSeconds,
      platform: activeRecord.appType,
      sha256_checksum: activeRecord.sha256Checksum,
      compliance_engine: {
        mode: activeRecord.complianceMode,
        beeps_verified: activeRecord.beepsInjected,
        fail_closed_status: 'SAFE_AND_VERIFIED'
      },
      audit_authority: 'KBT Legal Compliance Trust Layer'
    };
    const blob = new Blob([JSON.stringify(cert, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `compliance_audit_${activeRecord.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!activeRecord) {
    return (
      <div className="p-8 text-center text-slate-400 bg-slate-900 rounded-2xl border border-slate-800">
        <Headphones className="w-10 h-10 mx-auto mb-2 text-slate-500" />
        <p className="font-semibold text-white">No Call Recordings Available Yet</p>
        <p className="text-xs text-slate-500 mt-1">
          Initiate and complete a call simulation above to populate the Web Audio Matrix player.
        </p>
      </div>
    );
  }

  const formatDuration = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = Math.floor(secs % 60);
    return `${mins.toString().padStart(2, '0')}:${rem.toString().padStart(2, '0')}`;
  };

  return (
    <div className="space-y-6">
      {/* Recording Selector Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        {records.map((rec) => (
          <button
            key={rec.id}
            onClick={() => {
              setSelectedRecordId(rec.id);
              setIsPlaying(false);
              setPlaybackProgress(0);
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border ${
              selectedRecordId === rec.id
                ? 'bg-purple-600 text-white border-purple-500 shadow-md shadow-purple-600/30'
                : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800'
            }`}
          >
            <div className="flex items-center gap-2">
              <span className="capitalize">{rec.appType}</span>
              <span className="opacity-70 font-mono">({rec.callerName.split(' ')[0]})</span>
              <span className="px-1.5 py-0.2 rounded bg-black/30 text-[10px]">
                {formatDuration(rec.durationSeconds)}
              </span>
            </div>
          </button>
        ))}
      </div>

      {/* Main Review Deck */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Playback & Waveform Deck (7 cols) */}
        <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <span className="px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-300 border border-purple-500/30 text-xs font-semibold uppercase">
                {activeRecord.appType} Recording
              </span>
              <h3 className="text-xl font-bold text-white mt-1">{activeRecord.callerName}</h3>
              <p className="text-xs text-slate-400 font-mono">{activeRecord.callerNumber} • {activeRecord.timestamp}</p>
            </div>
            <button
              onClick={handleExportCertificate}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700 transition-colors"
            >
              <FileCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>Export Audit JSON</span>
            </button>
          </div>

          {/* Web Audio Dynamic Channel Isolator */}
          <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-300 flex items-center gap-1.5">
                <Sliders className="w-4 h-4 text-purple-400" />
                <span>Web Audio Channel Isolator</span>
              </span>
              <span className="text-[11px] text-purple-400 font-mono">
                {channelMode === 'stereo' ? 'Both Tracks Mixed' : channelMode === 'local-only' ? 'Left Channel Only' : 'Right Channel Only'}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={() => handleChannelModeChange('local-only')}
                className={`py-2 px-3 rounded-lg text-xs font-bold transition-all border ${
                  channelMode === 'local-only'
                    ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500 ring-1 ring-cyan-500'
                    : 'bg-slate-900 text-slate-400 border-slate-800 hover:bg-slate-850'
                }`}
              >
                <div className="text-[10px] uppercase text-cyan-400">Left Channel</div>
                <div>Local Speaker Only</div>
              </button>

              <button
                onClick={() => handleChannelModeChange('stereo')}
                className={`py-2 px-3 rounded-lg text-xs font-bold transition-all border ${
                  channelMode === 'stereo'
                    ? 'bg-purple-600 text-white border-purple-500 ring-1 ring-purple-500'
                    : 'bg-slate-900 text-slate-400 border-slate-800 hover:bg-slate-850'
                }`}
              >
                <div className="text-[10px] uppercase text-purple-200">Stereo Mix</div>
                <div>Full Conversation</div>
              </button>

              <button
                onClick={() => handleChannelModeChange('remote-only')}
                className={`py-2 px-3 rounded-lg text-xs font-bold transition-all border ${
                  channelMode === 'remote-only'
                    ? 'bg-pink-500/20 text-pink-300 border-pink-500 ring-1 ring-pink-500'
                    : 'bg-slate-900 text-slate-400 border-slate-800 hover:bg-slate-850'
                }`}
              >
                <div className="text-[10px] uppercase text-pink-400">Right Channel</div>
                <div>Remote Participant</div>
              </button>
            </div>
          </div>

          {/* Timeline Waveform Scrubber */}
          <div className="space-y-2">
            <div className="h-14 bg-slate-950 rounded-xl border border-slate-800 flex items-center px-4 gap-1 relative overflow-hidden">
              {/* Fake visual audio bars */}
              {[...Array(40)].map((_, i) => {
                const heightPct = Math.sin(i * 0.4) * 35 + 40;
                const progressPct = (playbackProgress / activeRecord.durationSeconds) * 100;
                const isPassed = (i / 40) * 100 <= progressPct;
                return (
                  <div
                    key={i}
                    className="flex-1 flex flex-col items-center justify-center h-full"
                  >
                    <span
                      className={`w-full rounded-full transition-colors ${
                        isPassed
                          ? channelMode === 'local-only'
                            ? 'bg-cyan-400'
                            : channelMode === 'remote-only'
                            ? 'bg-pink-400'
                            : 'bg-purple-500'
                          : 'bg-slate-800'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                );
              })}
            </div>

            {/* Timestamps */}
            <div className="flex items-center justify-between text-xs text-slate-400 font-mono">
              <span>{formatDuration(playbackProgress)}</span>
              <span>{formatDuration(activeRecord.durationSeconds)}</span>
            </div>
          </div>

          {/* Audio Transport Controls */}
          <div className="flex items-center justify-between pt-2">
            <div className="flex items-center gap-3">
              <button
                onClick={handleTogglePlay}
                className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-pink-500 to-purple-600 hover:from-pink-400 hover:to-purple-500 text-white flex items-center justify-center shadow-lg shadow-purple-600/30 active:scale-95 transition-all"
              >
                {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-0.5" />}
              </button>
              <button
                onClick={() => {
                  setPlaybackProgress(0);
                  setIsPlaying(false);
                  audioEngine.stopCallSimulation();
                }}
                className="p-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
                title="Rewind to start"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>

            {/* Playback Speed selector */}
            <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
              {[0.75, 1.0, 1.25, 1.5].map((speed) => (
                <button
                  key={speed}
                  onClick={() => setPlaybackSpeed(speed)}
                  className={`px-2 py-1 rounded-lg font-medium transition-colors ${
                    playbackSpeed === speed
                      ? 'bg-purple-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {speed}x
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Legal Ledger & Diarized Transcript (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Compliance Audit Passport */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
              <h4 className="font-bold text-white text-sm">Dual-Party Compliance Passport</h4>
            </div>

            <div className="space-y-2 text-xs">
              <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800/80 flex items-center justify-between">
                <span className="text-slate-400">Consent Engine Mode:</span>
                <span className="font-bold text-purple-300 uppercase font-mono">
                  {activeRecord.complianceMode}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800/80 flex items-center justify-between">
                <span className="text-slate-400">Periodic Beeps Injected:</span>
                <span className="font-bold text-emerald-400 font-mono">
                  {activeRecord.beepsInjected} Beeps (1400Hz)
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800/80">
                <div className="text-slate-400 mb-1">SHA-256 Tamper-Proof Checksum:</div>
                <div className="font-mono text-[10px] text-slate-300 break-all bg-black/40 p-1.5 rounded">
                  {activeRecord.sha256Checksum}
                </div>
              </div>
            </div>
          </div>

          {/* Diarized Speech-to-Text Transcript */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-white text-sm flex items-center gap-2">
                <FileText className="w-4 h-4 text-purple-400" />
                <span>AI Diarized Transcript</span>
              </h4>
              <span className="text-[10px] text-purple-300 font-mono bg-purple-500/10 px-2 py-0.5 rounded-full border border-purple-500/30">
                Whisper AI
              </span>
            </div>

            <div className="space-y-2.5 max-h-56 overflow-y-auto text-xs">
              {activeRecord.transcript.map((item, idx) => {
                const isLocal = item.speaker.includes('Local');
                return (
                  <div
                    key={idx}
                    className={`p-3 rounded-xl border ${
                      isLocal
                        ? 'bg-cyan-950/30 border-cyan-500/30 text-cyan-200'
                        : 'bg-pink-950/30 border-pink-500/30 text-pink-200'
                    }`}
                  >
                    <div className="flex items-center justify-between font-bold text-[11px] mb-1">
                      <span className={isLocal ? 'text-cyan-400' : 'text-pink-400'}>
                        {item.speaker}
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono">{item.time}</span>
                    </div>
                    <p className="text-slate-200 leading-relaxed">{item.text}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
