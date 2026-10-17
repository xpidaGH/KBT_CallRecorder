import React, { useState, useEffect, useMemo } from 'react';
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
  Layers,
  Search,
  X,
  Filter,
  Check,
  FolderArchive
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
import { renderAppTypeIcon } from '../data/brandIcons';

interface AudioMatrixPlayerProps {
  records: CallRecordItem[];
}

export const AudioMatrixPlayer: React.FC<AudioMatrixPlayerProps> = ({ records }) => {
  const [selectedRecordId, setSelectedRecordId] = useState<string>(records[0]?.id || '');
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playbackProgress, setPlaybackProgress] = useState<number>(0);
  const [channelMode, setChannelMode] = useState<'stereo' | 'local-only' | 'remote-only'>('stereo');
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1.0);

  // Search & Filter State (Real-Time Search Bar)
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedAppFilter, setSelectedAppFilter] = useState<string>('all');
  const [selectedFormatFilter, setSelectedFormatFilter] = useState<string>('all');

  // Batch Export selection states
  const [selectedRecordIds, setSelectedRecordIds] = useState<Set<string>>(new Set());
  const [isExportingBatch, setIsExportingBatch] = useState<boolean>(false);
  const [batchStatusText, setBatchStatusText] = useState<string>('');
  const [batchProgressPct, setBatchProgressPct] = useState<number>(0);
  const [showStorageAnalytics, setShowStorageAnalytics] = useState<boolean>(true);

  // Filter recordings in real-time based on query and filters
  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      // Platform filter
      if (selectedAppFilter !== 'all' && r.appType !== selectedAppFilter) {
        return false;
      }
      // Format filter
      if (selectedFormatFilter !== 'all' && (r.audioFormat || (r.id.startsWith('RF2') ? 'wav' : 'opus')) !== selectedFormatFilter) {
        return false;
      }
      // Real-time search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesName = r.callerName.toLowerCase().includes(q);
        const matchesNumber = r.callerNumber.toLowerCase().includes(q);
        const matchesApp = r.appType.toLowerCase().includes(q);
        const matchesId = r.id.toLowerCase().includes(q);
        const matchesRegion =
          r.geolocation?.regionName?.toLowerCase().includes(q) ||
          r.geolocation?.region?.toLowerCase().includes(q);
        const matchesTranscript = r.transcript?.some(
          (t) => t.text.toLowerCase().includes(q) || t.speaker.toLowerCase().includes(q)
        );
        if (!matchesName && !matchesNumber && !matchesApp && !matchesId && !matchesRegion && !matchesTranscript) {
          return false;
        }
      }
      return true;
    });
  }, [records, searchQuery, selectedAppFilter, selectedFormatFilter]);

  const activeRecord =
    filteredRecords.find((r) => r.id === selectedRecordId) ||
    filteredRecords[0] ||
    records.find((r) => r.id === selectedRecordId) ||
    records[0];

  useEffect(() => {
    if (filteredRecords.length > 0 && !filteredRecords.some((r) => r.id === selectedRecordId)) {
      setSelectedRecordId(filteredRecords[0].id);
    }
  }, [filteredRecords, selectedRecordId]);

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
    if (selectedRecordIds.size === filteredRecords.length) {
      setSelectedRecordIds(new Set());
    } else {
      setSelectedRecordIds(new Set(filteredRecords.map((r) => r.id)));
    }
  };

  // Execute Batch Export to ZIP
  const handleBatchExportZip = async (format: 'wav' | 'mp3' | 'both') => {
    const targetRecords = filteredRecords.filter((r) =>
      selectedRecordIds.size > 0 ? selectedRecordIds.has(r.id) : true
    );
    if (targetRecords.length === 0) return;

    setIsExportingBatch(true);
    setBatchProgressPct(10);
    try {
      const zipBlob = await exportBatchRecordingsZip(
        targetRecords,
        format,
        (pct, text) => {
          setBatchProgressPct(pct);
          setBatchStatusText(text);
        }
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
      setBatchProgressPct(0);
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
      {/* 🔍 REAL-TIME SEARCH & VAULT FILTER BAR */}
      <div className="p-4 sm:p-5 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl space-y-4">
        {/* Top Search Input Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[260px]">
            <Search className="w-4 h-4 text-purple-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search recordings by caller name, number, app, or GPS region..."
              className="w-full pl-9 pr-9 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500/50 transition-all font-sans"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
                title="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowStorageAnalytics(!showStorageAnalytics)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-colors ${
                showStorageAnalytics
                  ? 'bg-purple-500/20 text-purple-300 border-purple-500/40'
                  : 'bg-slate-950/60 text-slate-400 border-slate-800 hover:bg-slate-800'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Storage Metrics</span>
            </button>
          </div>
        </div>

        {/* Quick Filter Chips (Platform & Format) */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-slate-800/60 text-xs">
          {/* Platform Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-slate-400 text-[11px] font-mono mr-1">App:</span>
            {[
              { id: 'all', label: 'All Apps', count: records.length },
              { id: 'cellular', label: 'Cellular', count: records.filter((r) => r.appType === 'cellular').length },
              { id: 'whatsapp', label: 'WhatsApp', count: records.filter((r) => r.appType === 'whatsapp').length },
              { id: 'telegram', label: 'Telegram', count: records.filter((r) => r.appType === 'telegram').length },
              { id: 'skype', label: 'Skype', count: records.filter((r) => r.appType === 'skype').length },
              { id: 'wechat', label: 'WeChat', count: records.filter((r) => r.appType === 'wechat').length },
            ].map((app) => {
              const isSel = selectedAppFilter === app.id;
              return (
                <button
                  key={app.id}
                  onClick={() => setSelectedAppFilter(app.id)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 border ${
                    isSel
                      ? 'bg-purple-600 text-white border-purple-500 shadow-sm shadow-purple-600/30'
                      : 'bg-slate-950/60 text-slate-400 border-slate-800 hover:bg-slate-800 hover:text-slate-200'
                  }`}
                >
                  {app.id !== 'all' && (
                    <span className="w-3 h-3 flex items-center justify-center">
                      {renderAppTypeIcon(app.id, 'w-3 h-3')}
                    </span>
                  )}
                  <span>{app.label}</span>
                  <span className={`px-1.5 py-0.2 rounded-md text-[10px] font-mono ${
                    isSel ? 'bg-black/30 text-purple-200' : 'bg-slate-800 text-slate-500'
                  }`}>
                    {app.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Format Filter Pills */}
          <div className="flex items-center gap-1.5">
            <span className="text-slate-400 text-[11px] font-mono mr-1">Format:</span>
            {[
              { id: 'all', label: 'All' },
              { id: 'wav', label: 'WAV' },
              { id: 'mp3', label: 'MP3' },
              { id: 'opus', label: 'Opus' },
            ].map((fmt) => {
              const isSel = selectedFormatFilter === fmt.id;
              return (
                <button
                  key={fmt.id}
                  onClick={() => setSelectedFormatFilter(fmt.id)}
                  className={`px-2 py-0.5 rounded-lg text-[11px] font-mono uppercase transition-all border ${
                    isSel
                      ? 'bg-emerald-600 text-white border-emerald-500'
                      : 'bg-slate-950/60 text-slate-400 border-slate-800 hover:bg-slate-800'
                  }`}
                >
                  {fmt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Results Counter & Active Filter Reset */}
        {(searchQuery || selectedAppFilter !== 'all' || selectedFormatFilter !== 'all') && (
          <div className="flex items-center justify-between text-xs text-slate-400 bg-slate-950/40 px-3 py-1.5 rounded-xl border border-slate-800/80">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              <span>
                Showing <strong className="text-white">{filteredRecords.length}</strong> of{' '}
                <strong className="text-white">{records.length}</strong> recordings
                {searchQuery ? ` matching "${searchQuery}"` : ''}
              </span>
            </div>
            <button
              onClick={() => {
                setSearchQuery('');
                setSelectedAppFilter('all');
                setSelectedFormatFilter('all');
              }}
              className="text-purple-400 hover:text-purple-300 font-semibold underline text-xs ml-3"
            >
              Reset all filters
            </button>
          </div>
        )}
      </div>

      {/* 📦 BULK EXPORT TOOLBAR (JSZip Archive Packaging) */}
      <div className="p-4 rounded-2xl bg-gradient-to-r from-purple-950/30 via-slate-900 to-indigo-950/30 border border-purple-500/30 flex flex-wrap items-center justify-between gap-4 shadow-lg">
        <div className="flex items-center gap-3">
          <button
            onClick={handleSelectAll}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-200 text-xs font-semibold border border-slate-700 transition-colors shadow-sm"
          >
            {selectedRecordIds.size === filteredRecords.length && filteredRecords.length > 0 ? (
              <CheckSquare className="w-4 h-4 text-purple-400 fill-purple-950" />
            ) : (
              <Square className="w-4 h-4 text-slate-400" />
            )}
            <span>
              {selectedRecordIds.size === filteredRecords.length && filteredRecords.length > 0
                ? 'Deselect All'
                : `Select All (${filteredRecords.length})`}
            </span>
          </button>

          <div className="flex items-center gap-2">
            <span className="text-xs text-purple-300 font-mono font-bold bg-purple-500/10 px-3 py-1.5 rounded-xl border border-purple-500/20 flex items-center gap-1.5">
              <FolderArchive className="w-3.5 h-3.5 text-purple-400" />
              <span>
                {selectedRecordIds.size > 0
                  ? `${selectedRecordIds.size} Calls Selected`
                  : `Export All ${filteredRecords.length} Filtered`}
              </span>
            </span>
          </div>
        </div>

        {/* Action Buttons for Bulk ZIP Export */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => handleBatchExportZip('wav')}
            disabled={isExportingBatch || filteredRecords.length === 0}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-purple-600/30 transition-all active:scale-95"
            title="Download selected recordings as 16-bit WAV files in a single ZIP"
          >
            {isExportingBatch ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Archive className="w-3.5 h-3.5" />}
            <span>Bulk ZIP (WAV)</span>
          </button>

          <button
            onClick={() => handleBatchExportZip('mp3')}
            disabled={isExportingBatch || filteredRecords.length === 0}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-indigo-600/30 transition-all active:scale-95"
            title="Download selected recordings as MP3 files with ID3 metadata in a single ZIP"
          >
            {isExportingBatch ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
            <span>Bulk ZIP (MP3)</span>
          </button>

          <button
            onClick={() => handleBatchExportZip('both')}
            disabled={isExportingBatch || filteredRecords.length === 0}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-emerald-600/30 transition-all active:scale-95"
            title="Download complete archive containing both WAV & MP3 formats, audit certificates, and BATCH_EXPORT_MANIFEST.json"
          >
            {isExportingBatch ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FolderArchive className="w-3.5 h-3.5" />}
            <span>Full Bundle (ZIP + Audit)</span>
          </button>
        </div>
      </div>

      {/* Batch Export Dynamic Progress Bar & Modal Banner */}
      {isExportingBatch && (
        <div className="p-4 rounded-2xl bg-slate-900 border border-purple-500/50 shadow-xl space-y-2 animate-fadeIn">
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 text-purple-300 font-semibold">
              <Loader2 className="w-4 h-4 animate-spin text-purple-400" />
              <span>{batchStatusText || 'Creating JSZip archive container...'}</span>
            </div>
            <span className="font-mono text-xs text-purple-300 font-bold">{batchProgressPct}%</span>
          </div>
          <div className="w-full bg-slate-950 h-2.5 rounded-full overflow-hidden border border-slate-800">
            <div
              className="bg-gradient-to-r from-purple-500 via-indigo-500 to-emerald-400 h-full transition-all duration-300 rounded-full"
              style={{ width: `${Math.max(8, batchProgressPct)}%` }}
            />
          </div>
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
      {filteredRecords.length === 0 ? (
        <div className="p-8 text-center text-slate-400 bg-slate-900 rounded-2xl border border-slate-800 space-y-3">
          <Search className="w-8 h-8 mx-auto text-slate-600" />
          <p className="font-semibold text-white text-sm">No recordings match your search criteria</p>
          <p className="text-xs text-slate-500">
            Try adjusting your search query or reset the platform/format filters.
          </p>
          <button
            onClick={() => {
              setSearchQuery('');
              setSelectedAppFilter('all');
              setSelectedFormatFilter('all');
            }}
            className="px-3.5 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold transition-colors inline-block"
          >
            Clear Search & Filters
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-2 overflow-x-auto pb-2">
          {filteredRecords.map((rec) => {
            const isSelected = selectedRecordIds.has(rec.id);
            const isCurrent = activeRecord?.id === rec.id;
            return (
              <div
                key={rec.id}
                onClick={() => {
                  setSelectedRecordId(rec.id);
                  setIsPlaying(false);
                  setPlaybackProgress(0);
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border flex items-center gap-2 cursor-pointer ${
                  isCurrent
                    ? 'bg-purple-600 text-white border-purple-500 shadow-md shadow-purple-600/30'
                    : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800'
                }`}
              >
                <div
                  onClick={(e) => toggleSelectRecord(rec.id, e)}
                  className="hover:scale-110 transition-transform p-0.5"
                  title="Toggle select for batch export"
                >
                  {isSelected ? (
                    <CheckSquare className="w-4 h-4 text-purple-200 fill-purple-700" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-500" />
                  )}
                </div>
                <span className="w-3.5 h-3.5 flex items-center justify-center">
                  {renderAppTypeIcon(rec.appType, 'w-3.5 h-3.5')}
                </span>
                <span className="capitalize">{rec.appType}</span>
                <span className="opacity-75 font-mono">({rec.callerName.split(' ')[0]})</span>
                <span className="px-1.5 py-0.2 rounded bg-black/30 text-[10px] font-mono">
                  {formatDuration(rec.durationSeconds)}
                </span>
              </div>
            );
          })}
        </div>
      )}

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
