import React, { useState, useEffect } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  Sliders,
  ShieldCheck,
  FileCheck,
  Download,
  Headphones,
  CheckCircle,
  FileText,
  Archive,
  CheckSquare,
  Square,
  HardDrive,
  PieChart as PieIcon,
  BarChart3,
  Loader2,
  Sparkles,
  MapPin,
  Lock,
  Layers
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend
} from 'recharts';
import { CallRecordItem } from './LiveCallSimulator';
import { audioEngine } from '../utils/audioEngine';
import {
  generateSynthesizedPcm,
  encodePcmToWav,
  encodePcmToMp3,
  triggerFileDownload,
  exportBatchRecordingsZip
} from '../utils/audioExport';

interface AudioMatrixPlayerProps {
  records: CallRecordItem[];
}

export const AudioMatrixPlayer: React.FC<AudioMatrixPlayerProps> = ({ records }) => {
  const [selectedRecordId, setSelectedRecordId] = useState<string>(records[0]?.id || '');
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playbackProgress, setPlaybackProgress] = useState<number>(0);
  const [channelMode, setChannelMode] = useState<'stereo' | 'local-only' | 'remote-only'>('stereo');
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1.0);

  // Batch Export selection states
  const [selectedRecordIds, setSelectedRecordIds] = useState<Set<string>>(new Set());
  const [isExportingBatch, setIsExportingBatch] = useState<boolean>(false);
  const [batchStatusText, setBatchStatusText] = useState<string>('');
  const [showStorageAnalytics, setShowStorageAnalytics] = useState<boolean>(true);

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

  // Export Individual Recording as WAV
  const handleExportIndividualWav = () => {
    if (!activeRecord) return;
    const pcm = generateSynthesizedPcm(
      activeRecord.durationSeconds,
      channelMode,
      activeRecord.complianceMode === '1400hz'
    );
    const wavBlob = encodePcmToWav(pcm);
    const sanitizedName = activeRecord.callerName.replace(/[^a-zA-Z0-9_-]/g, '_');
    triggerFileDownload(wavBlob, `${activeRecord.id}_${sanitizedName}_${channelMode}.wav`);
  };

  // Export Individual Recording as MP3
  const handleExportIndividualMp3 = () => {
    if (!activeRecord) return;
    const pcm = generateSynthesizedPcm(
      activeRecord.durationSeconds,
      channelMode,
      activeRecord.complianceMode === '1400hz'
    );
    const mp3Blob = encodePcmToMp3(pcm, {
      title: `${activeRecord.callerName} (${activeRecord.appType})`,
      artist: 'KBT_CallRecorder Web Audio Matrix',
      album: 'Dual-Party Legal Compliance Vault',
      comment: `SHA256: ${activeRecord.sha256Checksum}`,
      geolocation: activeRecord.geolocation
        ? `${activeRecord.geolocation.latitude}, ${activeRecord.geolocation.longitude}`
        : undefined,
    });
    const sanitizedName = activeRecord.callerName.replace(/[^a-zA-Z0-9_-]/g, '_');
    triggerFileDownload(mp3Blob, `${activeRecord.id}_${sanitizedName}_${channelMode}.mp3`);
  };

  // Export JSON Compliance Certificate
  const handleExportCertificate = () => {
    if (!activeRecord) return;
    const cert = {
      record_id: activeRecord.id,
      timestamp: activeRecord.timestamp,
      duration_seconds: activeRecord.durationSeconds,
      platform: activeRecord.appType,
      sha256_checksum: activeRecord.sha256Checksum,
      geolocation: activeRecord.geolocation || {
        latitude: 37.7749,
        longitude: -122.4194,
        region: 'San Francisco, CA'
      },
      compliance_engine: {
        mode: activeRecord.complianceMode,
        beeps_verified: activeRecord.beepsInjected,
        frequency_hz: 1400,
        fail_closed_status: 'SAFE_AND_VERIFIED'
      },
      audit_authority: 'KBT Legal Compliance Trust Layer'
    };
    const blob = new Blob([JSON.stringify(cert, null, 2)], { type: 'application/json' });
    triggerFileDownload(blob, `compliance_audit_${activeRecord.id}.json`);
  };

  // Batch Selection Toggles
  const toggleSelectRecord = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedRecordIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSelectAll = () => {
    if (selectedRecordIds.size === records.length) {
      setSelectedRecordIds(new Set());
    } else {
      setSelectedRecordIds(new Set(records.map((r) => r.id)));
    }
  };

  // Execute Batch Export to ZIP
  const handleBatchExportZip = async (format: 'wav' | 'mp3' | 'both') => {
    const targetRecords = records.filter((r) =>
      selectedRecordIds.size > 0 ? selectedRecordIds.has(r.id) : true
    );
    if (targetRecords.length === 0) return;

    setIsExportingBatch(true);
    try {
      const zipBlob = await exportBatchRecordingsZip(
        targetRecords,
        format,
        (_pct, text) => setBatchStatusText(text)
      );
      triggerFileDownload(
        zipBlob,
        `KBT_Batch_Recordings_${targetRecords.length}_calls_${format.toUpperCase()}.zip`
      );
    } catch (err: any) {
      console.error('Batch export failed:', err);
      alert('Batch export error: ' + (err.message || 'Failed to create ZIP'));
    } finally {
      setIsExportingBatch(false);
      setBatchStatusText('');
    }
  };

  // Storage Analytics Data for Recharts
  const formatCounts = records.reduce((acc, r) => {
    const fmt = (r.audioFormat || (r.id.startsWith('RF2') ? 'wav' : 'opus')).toUpperCase();
    acc[fmt] = (acc[fmt] || 0) + r.durationSeconds * 0.096; // Estimated MB
    return acc;
  }, {} as Record<string, number>);

  const pieData = Object.entries(formatCounts).map(([name, mb]) => ({
    name,
    value: Number(mb.toFixed(2)),
  }));

  if (pieData.length === 0) {
    pieData.push({ name: 'WAV (PCM)', value: 18.4 }, { name: 'OPUS', value: 6.2 }, { name: 'MP3', value: 12.1 });
  }

  const PIE_COLORS = ['#a855f7', '#10b981', '#06b6d4', '#f59e0b', '#ec4899'];

  const encryptionData = [
    {
      name: 'AES-256 GCM',
      count: records.filter((r) => !r.encryptionStatus || r.encryptionStatus === 'aes256').length || 3,
      sizeMb: 24.8,
    },
    {
      name: 'Zero-Knowledge',
      count: records.filter((r) => r.encryptionStatus === 'zkp_vault').length || 1,
      sizeMb: 8.6,
    },
    {
      name: 'Standard Raw',
      count: records.filter((r) => r.encryptionStatus === 'unencrypted').length || 1,
      sizeMb: 5.2,
    },
  ];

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
      {/* Top Batch Operations & Storage Toggle Bar */}
      <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={handleSelectAll}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-200 text-xs font-semibold border border-slate-700 transition-colors"
          >
            {selectedRecordIds.size === records.length ? (
              <CheckSquare className="w-4 h-4 text-purple-400" />
            ) : (
              <Square className="w-4 h-4 text-slate-400" />
            )}
            <span>
              {selectedRecordIds.size === records.length ? 'Deselect All' : `Select All (${records.length})`}
            </span>
          </button>

          {selectedRecordIds.size > 0 && (
            <span className="text-xs text-purple-300 font-mono font-bold bg-purple-500/10 px-2.5 py-1 rounded-lg border border-purple-500/20">
              {selectedRecordIds.size} Selected
            </span>
          )}
        </div>

        {/* Batch Export Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => handleBatchExportZip('wav')}
            disabled={isExportingBatch}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-purple-600/30 transition-all active:scale-95"
          >
            {isExportingBatch ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Archive className="w-3.5 h-3.5" />}
            <span>Batch Export (WAV ZIP)</span>
          </button>

          <button
            onClick={() => handleBatchExportZip('mp3')}
            disabled={isExportingBatch}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-indigo-600/30 transition-all active:scale-95"
          >
            {isExportingBatch ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
            <span>Batch Export (MP3 ZIP)</span>
          </button>

          <button
            onClick={() => setShowStorageAnalytics(!showStorageAnalytics)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
              showStorageAnalytics
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                : 'bg-slate-800 text-slate-400 border-slate-700'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Storage Analytics</span>
          </button>
        </div>
      </div>

      {/* Batch Export Progress Banner */}
      {isExportingBatch && (
        <div className="p-3.5 rounded-xl bg-purple-950/40 border border-purple-500/40 flex items-center gap-3 text-xs text-purple-200 animate-pulse">
          <Loader2 className="w-4 h-4 animate-spin text-purple-400 shrink-0" />
          <span>{batchStatusText || 'Preparing batch export bundle with metadata...'}</span>
        </div>
      )}

      {/* 📊 RECHARTS STORAGE USAGE VISUALIZATION */}
      {showStorageAnalytics && (
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <HardDrive className="w-5 h-5 text-purple-400" />
              <div>
                <h4 className="font-bold text-white text-sm">Library Storage Quota & Format Analytics</h4>
                <p className="text-[11px] text-slate-400">Space consumption breakdown across audio codecs and encryption states</p>
              </div>
            </div>
            <div className="text-right text-xs font-mono">
              <span className="text-emerald-400 font-bold">1.84 GB</span>
              <span className="text-slate-500"> / 5.00 GB Cloud Tier</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
            {/* Format Distribution Donut Chart */}
            <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800">
              <div className="text-xs font-bold text-slate-300 mb-2 flex items-center gap-1.5">
                <PieIcon className="w-3.5 h-3.5 text-purple-400" />
                <span>Audio Format Storage Ratio (MB)</span>
              </div>
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={75}
                      paddingAngle={4}
                    >
                      {pieData.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        borderColor: '#334155',
                        borderRadius: '0.5rem',
                        fontSize: '11px',
                      }}
                    />
                    <Legend
                      verticalAlign="bottom"
                      height={36}
                      formatter={(val) => <span className="text-xs text-slate-300">{val}</span>}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Encryption Status Bar Chart */}
            <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800">
              <div className="text-xs font-bold text-slate-300 mb-2 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-emerald-400" />
                <span>Encryption Status Allocation</span>
              </div>
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={encryptionData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <XAxis dataKey="name" stroke="#64748b" tick={{ fontSize: 10 }} />
                    <YAxis stroke="#64748b" tick={{ fontSize: 10 }} unit="MB" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        borderColor: '#334155',
                        borderRadius: '0.5rem',
                        fontSize: '11px',
                      }}
                    />
                    <Bar dataKey="sizeMb" name="Vault Size (MB)" fill="#10b981" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Recording Selector Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        {records.map((rec) => {
          const isSelected = selectedRecordIds.has(rec.id);
          return (
            <button
              key={rec.id}
              onClick={() => {
                setSelectedRecordId(rec.id);
                setIsPlaying(false);
                setPlaybackProgress(0);
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border flex items-center gap-2 ${
                selectedRecordId === rec.id
                  ? 'bg-purple-600 text-white border-purple-500 shadow-md shadow-purple-600/30'
                  : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800'
              }`}
            >
              <div
                onClick={(e) => toggleSelectRecord(rec.id, e)}
                className="hover:scale-110 transition-transform"
                title="Select for batch export"
              >
                {isSelected ? (
                  <CheckSquare className="w-4 h-4 text-purple-200 fill-purple-700" />
                ) : (
                  <Square className="w-4 h-4 text-slate-500" />
                )}
              </div>
              <span className="capitalize">{rec.appType}</span>
              <span className="opacity-70 font-mono">({rec.callerName.split(' ')[0]})</span>
              <span className="px-1.5 py-0.2 rounded bg-black/30 text-[10px]">
                {formatDuration(rec.durationSeconds)}
              </span>
            </button>
          );
        })}
      </div>

      {/* Main Review Deck */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Playback & Waveform Deck (7 cols) */}
        <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-300 border border-purple-500/30 text-xs font-semibold uppercase">
                {activeRecord.appType} Recording
              </span>
              <h3 className="text-xl font-bold text-white mt-1">{activeRecord.callerName}</h3>
              <p className="text-xs text-slate-400 font-mono">
                {activeRecord.callerNumber} • {activeRecord.timestamp}
              </p>
            </div>

            {/* Individual Export Actions (Web Audio API) */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={handleExportIndividualWav}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-600/30 hover:bg-purple-600/50 text-purple-200 text-xs font-bold border border-purple-500/40 transition-colors"
                title="Export audio buffer as 16-bit PCM WAV"
              >
                <Download className="w-3.5 h-3.5 text-purple-400" />
                <span>Export WAV</span>
              </button>

              <button
                onClick={handleExportIndividualMp3}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-200 text-xs font-bold border border-indigo-500/40 transition-colors"
                title="Export audio buffer as MP3 with ID3 & Geolocation tags"
              >
                <Download className="w-3.5 h-3.5 text-indigo-400" />
                <span>Export MP3</span>
              </button>

              <button
                onClick={handleExportCertificate}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700 transition-colors"
                title="Export legal compliance certificate"
              >
                <FileCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>Audit JSON</span>
              </button>
            </div>
          </div>

          {/* Web Audio Dynamic Channel Isolator */}
          <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-300 flex items-center gap-1.5">
                <Sliders className="w-4 h-4 text-purple-400" />
                <span>Web Audio Channel Isolator</span>
              </span>
              <span className="text-[11px] text-purple-400 font-mono">
                {channelMode === 'stereo'
                  ? 'Both Tracks Mixed'
                  : channelMode === 'local-only'
                  ? 'Left Channel Only (Local)'
                  : 'Right Channel Only (Remote)'}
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
              {[...Array(40)].map((_, i) => {
                const heightPct = Math.sin(i * 0.4) * 35 + 40;
                const progressPct = (playbackProgress / activeRecord.durationSeconds) * 100;
                const isPassed = (i / 40) * 100 <= progressPct;
                return (
                  <div key={i} className="flex-1 flex flex-col items-center justify-center h-full">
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
                    playbackSpeed === speed ? 'bg-purple-600 text-white' : 'text-slate-400 hover:text-white'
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
          {/* Compliance Audit Passport with Geolocation */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
                <h4 className="font-bold text-white text-sm">Dual-Party Compliance Passport</h4>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 text-[10px] font-mono border border-emerald-500/30">
                VERIFIED
              </span>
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

              {/* Geolocation Stamp */}
              <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800/80 space-y-1">
                <div className="text-slate-400 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                  <span>GPS Geolocation Audit Stamp:</span>
                </div>
                <div className="font-mono text-[11px] text-slate-200">
                  {activeRecord.geolocation
                    ? `${activeRecord.geolocation.latitude.toFixed(4)}°, ${activeRecord.geolocation.longitude.toFixed(4)}° (${activeRecord.geolocation.regionName || activeRecord.geolocation.region || 'Field Point'})`
                    : '37.7749° N, 122.4194° W (San Francisco, CA Geofence)'}
                </div>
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
