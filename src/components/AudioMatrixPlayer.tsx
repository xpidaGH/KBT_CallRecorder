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
  FolderArchive,
  Tag,
  Plus,
  Calendar,
  FileAudio,
  CheckCircle2,
  Cloud,
  CloudOff,
  GitCompare,
  Split,
  Trash2,
  AlertTriangle,
  Table,
  LayoutList,
  Gauge,
  Edit3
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
import { AudioComparisonMatrix } from './AudioComparisonMatrix';
import { AudioWaveformAnalyzer } from './AudioWaveformAnalyzer';
import { BatchRenameModal } from './BatchRenameModal';
import {
  generateSynthesizedPcm,
  encodePcmToWav,
  encodePcmToMp3,
  triggerFileDownload,
  exportBatchRecordingsZip
} from '../utils/audioExport';
import { renderAppTypeIcon } from '../data/brandIcons';
import { PRESET_CALL_TAGS, getTagBadgeStyle } from '../data/simulatorData';
import { deleteDoc, doc } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';

interface AudioMatrixPlayerProps {
  records: CallRecordItem[];
  onUpdateRecordTags?: (recordId: string, tags: string[]) => void;
  onDeleteRecords?: (recordIds: string[]) => Promise<void> | void;
  onBatchRenameRecords?: (updates: { id: string; callerName: string }[]) => Promise<void> | void;
  onSaveTrimmedClip?: (newClip: CallRecordItem) => Promise<void> | void;
  cloudSyncEnabled?: boolean;
  onOpenSettings?: () => void;
}

export const AudioMatrixPlayer: React.FC<AudioMatrixPlayerProps> = ({
  records,
  onUpdateRecordTags,
  onDeleteRecords,
  onBatchRenameRecords,
  onSaveTrimmedClip,
  cloudSyncEnabled,
  onOpenSettings
}) => {
  const [selectedRecordId, setSelectedRecordId] = useState<string>(records[0]?.id || '');
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playbackProgress, setPlaybackProgress] = useState<number>(0);
  const [channelMode, setChannelMode] = useState<'stereo' | 'local-only' | 'remote-only'>('stereo');
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1.0);

  // Search & Filter State (Real-Time Search Bar & Contact/Date/Tag Filters)
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchScope, setSearchScope] = useState<'all' | 'name' | 'date' | 'tags'>('all');
  const [selectedAppFilter, setSelectedAppFilter] = useState<string>('all');
  const [selectedFormatFilter, setSelectedFormatFilter] = useState<string>('all');
  const [selectedTagFilters, setSelectedTagFilters] = useState<string[]>([]);
  const [selectedDateFilter, setSelectedDateFilter] = useState<'all' | 'today' | 'yesterday' | 'older'>('all');
  const [selectedExactDate, setSelectedExactDate] = useState<string>('');

  // Local tag mapping for real-time reactivity
  const [localTagsMap, setLocalTagsMap] = useState<Record<string, string[]>>({});
  const [customTagInput, setCustomTagInput] = useState<string>('');

  // Helper to retrieve live tags for any record
  const getRecordTags = (rec: CallRecordItem): string[] => {
    if (localTagsMap[rec.id]) return localTagsMap[rec.id];
    return rec.tags || [];
  };

  // Dynamically aggregate all available tags from presets and actual recordings
  const allAvailableTags = useMemo(() => {
    const tagSet = new Set<string>(PRESET_CALL_TAGS);
    records.forEach((r) => {
      const rTags = localTagsMap[r.id] || r.tags || [];
      rTags.forEach((t) => tagSet.add(t));
    });
    return Array.from(tagSet);
  }, [records, localTagsMap]);

  // Batch Export selection states
  const [selectedRecordIds, setSelectedRecordIds] = useState<Set<string>>(new Set());
  const [isExportingBatch, setIsExportingBatch] = useState<boolean>(false);
  const [batchStatusText, setBatchStatusText] = useState<string>('');
  const [batchProgressPct, setBatchProgressPct] = useState<number>(0);
  const [showStorageAnalytics, setShowStorageAnalytics] = useState<boolean>(true);

  // Bulk and single deletion states & feedback
  const [isDeletingBatch, setIsDeletingBatch] = useState<boolean>(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<boolean>(false);
  const [recordsToDelete, setRecordsToDelete] = useState<CallRecordItem[]>([]);
  const [deleteSuccessToast, setDeleteSuccessToast] = useState<{
    count: number;
    names: string[];
    timestamp: number;
  } | null>(null);
  const [showRenameModal, setShowRenameModal] = useState<boolean>(false);
  const [isRenamingBatch, setIsRenamingBatch] = useState<boolean>(false);
  const [renameSuccessToast, setRenameSuccessToast] = useState<{
    count: number;
    sampleName: string;
  } | null>(null);
  const [vaultViewMode, setVaultViewMode] = useState<'table' | 'chips'>('table');

  // Trim Audio Sub-Clip State
  const [isTrimMode, setIsTrimMode] = useState<boolean>(false);
  const [trimStart, setTrimStart] = useState<number>(0);
  const [trimEnd, setTrimEnd] = useState<number>(Math.max(1, records[0]?.durationSeconds || 30));
  const [isPreviewingTrimClip, setIsPreviewingTrimClip] = useState<boolean>(false);
  const [isSavingClip, setIsSavingClip] = useState<boolean>(false);
  const [trimSuccessToast, setTrimSuccessToast] = useState<{
    id: string;
    name: string;
    durationSeconds: number;
  } | null>(null);

  // Individual & Batch Export state & toast feedback
  const [downloadingTarget, setDownloadingTarget] = useState<string | null>(null);
  const [downloadToast, setDownloadToast] = useState<{
    id: string;
    filename: string;
    format: 'WAV' | 'MP3' | 'ZIP';
    callerName: string;
    sizeEstimate: string;
    subtitle?: string;
  } | null>(null);

  // Comparative A/B Playback & Waveform Overlay State
  const [isComparing, setIsComparing] = useState<boolean>(false);
  const [compareTrackBId, setCompareTrackBId] = useState<string | undefined>(undefined);

  const handleStartCompareWith = (targetRecordId: string) => {
    setCompareTrackBId(targetRecordId);
    setIsComparing(true);
    if (isPlaying) {
      setIsPlaying(false);
      audioEngine.stopCallSimulation();
    }
  };

  // Classify record timestamp into Today / Yesterday / Older buckets accurately
  const getRecordDateBucket = (timestamp?: string): 'today' | 'yesterday' | 'older' => {
    const ts = (timestamp || '').trim();
    const lowerTs = ts.toLowerCase();
    if (!lowerTs) return 'older';
    if (lowerTs.includes('yesterday')) return 'yesterday';
    if (lowerTs.includes('today')) return 'today';

    const now = new Date();
    const todayLocaleDate = now.toLocaleDateString();
    const todayShortMonthDay = now.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }).toLowerCase();
    // Matches today's locale date or time-only strings emitted by RecForgeRecorder (e.g. "05:27 PM")
    if (
      ts.includes(todayLocaleDate) ||
      lowerTs.includes(todayShortMonthDay) ||
      /^\d{1,2}:\d{2}(\s?(am|pm))?$/i.test(ts)
    ) {
      return 'today';
    }

    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    const yesterdayLocaleDate = yesterday.toLocaleDateString();
    const yesterdayShortMonthDay = yesterday.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }).toLowerCase();
    if (ts.includes(yesterdayLocaleDate) || lowerTs.includes(yesterdayShortMonthDay)) {
      return 'yesterday';
    }

    return 'older';
  };

  // Match YYYY-MM-DD exact date against relative/formatted record timestamps (e.g. "Today", "Oct 14, 11:10 AM", "11/28/2026")
  const matchesExactCalendarDate = (timestamp: string | undefined, isoDate: string): boolean => {
    if (!isoDate) return true;
    const [yearStr, monthStr, dayStr] = isoDate.split('-');
    if (!yearStr || !monthStr || !dayStr) return true;
    const year = Number(yearStr);
    const monthIdx = Number(monthStr) - 1;
    const day = Number(dayStr);
    const targetDate = new Date(year, monthIdx, day);
    const ts = (timestamp || '').trim();
    const lowerTs = ts.toLowerCase();

    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const targetStart = targetDate.getTime();
    const dayDiff = Math.round((todayStart - targetStart) / (1000 * 60 * 60 * 24));

    if (dayDiff === 0 && getRecordDateBucket(ts) === 'today') return true;
    if (dayDiff === 1 && getRecordDateBucket(ts) === 'yesterday') return true;

    const monthShort = targetDate.toLocaleDateString('en-US', { month: 'short' }).toLowerCase();
    const monthLong = targetDate.toLocaleDateString('en-US', { month: 'long' }).toLowerCase();
    const localeStr = targetDate.toLocaleDateString().toLowerCase();
    const paddedMonthDay = `${monthStr}/${dayStr}`;
    const unpaddedMonthDay = `${Number(monthStr)}/${day}`;

    return (
      lowerTs.includes(isoDate) ||
      lowerTs.includes(localeStr) ||
      lowerTs.includes(`${monthShort} ${day}`) ||
      lowerTs.includes(`${monthShort} ${dayStr}`) ||
      lowerTs.includes(`${monthLong} ${day}`) ||
      lowerTs.includes(`${monthLong} ${dayStr}`) ||
      lowerTs.includes(paddedMonthDay) ||
      lowerTs.includes(unpaddedMonthDay)
    );
  };

  // Filter recordings in real-time based on query, scope, date, tags, app, and format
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
      // Date bucket filter
      if (selectedDateFilter !== 'all') {
        if (getRecordDateBucket(r.timestamp) !== selectedDateFilter) {
          return false;
        }
      }
      // Specific calendar date filter
      if (selectedExactDate && !matchesExactCalendarDate(r.timestamp, selectedExactDate)) {
        return false;
      }
      // Multi-select Tag filter
      const rTags = localTagsMap[r.id] || r.tags || [];
      if (selectedTagFilters.length > 0) {
        const hasMatchingTag = selectedTagFilters.some((selTag) =>
          rTags.some((t) => t.toLowerCase() === selTag.toLowerCase())
        );
        if (!hasMatchingTag) {
          return false;
        }
      }
      // Real-time search query matching Contact Name, Date, Tags (and extended fields in 'all' scope)
      if (searchQuery.trim()) {
        const tokens = searchQuery.toLowerCase().trim().split(/\s+/).filter(Boolean);
        const matchesToken = (rawToken: string): boolean => {
          let tokenScope = searchScope;
          let term = rawToken;

          if (rawToken.startsWith('name:') || rawToken.startsWith('contact:')) {
            tokenScope = 'name';
            term = rawToken.split(':').slice(1).join(':');
          } else if (rawToken.startsWith('date:')) {
            tokenScope = 'date';
            term = rawToken.split(':').slice(1).join(':');
          } else if (rawToken.startsWith('tag:') || rawToken.startsWith('#')) {
            tokenScope = 'tags';
            term = rawToken.startsWith('#') ? rawToken.slice(1) : rawToken.split(':').slice(1).join(':');
          }

          if (!term) return true;

          const matchesName =
            r.callerName.toLowerCase().includes(term) ||
            r.callerNumber.toLowerCase().includes(term);
          const matchesDate = (r.timestamp || '').toLowerCase().includes(term);
          const matchesTags = rTags.some((t) => t.toLowerCase().includes(term));

          if (tokenScope === 'name') return matchesName;
          if (tokenScope === 'date') return matchesDate;
          if (tokenScope === 'tags') return matchesTags;

          const matchesApp = r.appType.toLowerCase().includes(term);
          const matchesId = r.id.toLowerCase().includes(term);
          const matchesRegion =
            r.geolocation?.regionName?.toLowerCase().includes(term) ||
            r.geolocation?.region?.toLowerCase().includes(term);
          const matchesTranscript = r.transcript?.some(
            (t) => t.text.toLowerCase().includes(term) || t.speaker.toLowerCase().includes(term)
          );
          return Boolean(
            matchesName ||
            matchesDate ||
            matchesTags ||
            matchesApp ||
            matchesId ||
            matchesRegion ||
            matchesTranscript
          );
        };

        if (!tokens.every(matchesToken)) {
          return false;
        }
      }
      return true;
    });
  }, [records, searchQuery, searchScope, selectedAppFilter, selectedFormatFilter, selectedTagFilters, selectedDateFilter, selectedExactDate, localTagsMap]);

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

  // Reset trim boundaries whenever active recording changes
  useEffect(() => {
    if (activeRecord) {
      setTrimStart(0);
      setTrimEnd(Math.max(1, activeRecord.durationSeconds));
      setIsPreviewingTrimClip(false);
    }
  }, [activeRecord?.id, activeRecord?.durationSeconds]);

  useEffect(() => {
    let interval: number;
    if (isPlaying && activeRecord) {
      interval = window.setInterval(() => {
        setPlaybackProgress((prev) => {
          const next = prev + 0.1 * playbackSpeed;
          if (isPreviewingTrimClip && next >= trimEnd) {
            setIsPlaying(false);
            setIsPreviewingTrimClip(false);
            audioEngine.stopCallSimulation();
            return trimStart;
          }
          if (next >= activeRecord.durationSeconds) {
            setIsPlaying(false);
            setIsPreviewingTrimClip(false);
            audioEngine.stopCallSimulation();
            return 0;
          }
          return next;
        });
      }, 100);
    }
    return () => clearInterval(interval);
  }, [isPlaying, activeRecord, playbackSpeed, isPreviewingTrimClip, trimStart, trimEnd]);

  useEffect(() => {
    return () => {
      audioEngine.stopCallSimulation();
    };
  }, []);

  const handleTogglePlay = () => {
    if (!isPlaying) {
      setIsPreviewingTrimClip(false);
      audioEngine.startCallSimulation({
        callType: activeRecord?.appType || 'whatsapp',
        enable1400HzBeep: activeRecord?.complianceMode === '1400hz'
      });
      audioEngine.setChannelMode(channelMode);
      audioEngine.setPlaybackSpeed(playbackSpeed);
      setIsPlaying(true);
    } else {
      audioEngine.stopCallSimulation();
      setIsPlaying(false);
      setIsPreviewingTrimClip(false);
    }
  };

  const handlePreviewTrimClip = () => {
    if (!activeRecord) return;
    setPlaybackProgress(trimStart);
    setIsPreviewingTrimClip(true);
    audioEngine.startCallSimulation({
      callType: activeRecord.appType || 'whatsapp',
      enable1400HzBeep: activeRecord.complianceMode === '1400hz'
    });
    audioEngine.setChannelMode(channelMode);
    audioEngine.setPlaybackSpeed(playbackSpeed);
    setIsPlaying(true);
  };

  const handleDownloadTrimmedWav = (start: number, end: number) => {
    if (!activeRecord) return;
    const clipDuration = Math.max(1, Math.round(end - start));
    const pcm = generateSynthesizedPcm(
      clipDuration,
      channelMode,
      activeRecord.complianceMode === '1400hz'
    );
    const wavBlob = encodePcmToWav(pcm);
    const sanitizedName = (activeRecord.callerName || 'Call').replace(/[^a-zA-Z0-9_-]/g, '_');
    const filename = `${activeRecord.id}_${sanitizedName}_trim_${Math.round(start)}s-${Math.round(end)}s.wav`;
    triggerFileDownload(wavBlob, filename);

    const sizeMb = (wavBlob.size / (1024 * 1024)).toFixed(2);
    setDownloadToast({
      id: `${activeRecord.id}-trim`,
      filename,
      format: 'WAV',
      callerName: activeRecord.callerName,
      sizeEstimate: `${sizeMb} MB`,
      subtitle: `Trimmed segment ${formatDuration(start)} → ${formatDuration(end)} (${clipDuration}s)`,
    });
    setTimeout(() => setDownloadToast(null), 5000);
  };

  const handleSaveTrimmedClip = async (start: number, end: number, customName?: string) => {
    if (!activeRecord) return;
    const clipDuration = Math.max(1, Math.round(end - start));
    setIsSavingClip(true);

    try {
      const startLabel = formatDuration(start);
      const endLabel = formatDuration(end);
      const clipId = `CLIP-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
      const baseTitle = activeRecord.callerName.replace(/\s*\(Clip [^)]+\)$/i, '').trim();
      const clipName = (customName || `${baseTitle} (Clip ${startLabel}–${endLabel})`).slice(0, 120);

      // Compute deterministic SHA-256 style hex digest representing trimmed range
      const seedStr = `${activeRecord.sha256Checksum}:${start}:${end}:${clipId}`;
      let hashHex = '';
      for (let i = 0; i < 64; i++) {
        const ch = seedStr.charCodeAt(i % seedStr.length);
        hashHex += ((ch * (i + 7) + Math.round(start * 13) + Math.round(end * 17)) % 16).toString(16);
      }

      // Parse MM:SS transcript offsets to keep lines overlapping the trimmed interval
      const toSecs = (mmss: string) => {
        const parts = mmss.split(':').map(Number);
        if (parts.length === 2 && !Number.isNaN(parts[0]) && !Number.isNaN(parts[1])) {
          return parts[0] * 60 + parts[1];
        }
        return 0;
      };
      const overlappingLines = (activeRecord.transcript || []).filter((line) => {
        const sec = toSecs(line.time);
        return sec >= Math.max(0, start - 2) && sec <= end + 2;
      });
      const clipTranscript =
        overlappingLines.length > 0
          ? overlappingLines.map((l) => ({
              ...l,
              time: formatDuration(Math.max(0, toSecs(l.time) - start)),
            }))
          : [
              {
                speaker: 'Vault Trim Engine',
                text: `Extracted sub-clip (${startLabel} → ${endLabel}) from ${activeRecord.id}.`,
                time: '00:00',
              },
            ];

      const sourceTags = getRecordTags(activeRecord);
      const nextTags = sourceTags.includes('Clip') ? sourceTags : [...sourceTags, 'Clip'];

      const newClip: CallRecordItem = {
        id: clipId,
        callerName: clipName,
        callerNumber: activeRecord.callerNumber,
        appType: activeRecord.appType,
        durationSeconds: clipDuration,
        timestamp: `Today, ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
        complianceMode: activeRecord.complianceMode,
        beepsInjected:
          activeRecord.complianceMode === '1400hz'
            ? Math.max(1, Math.round((clipDuration / Math.max(1, activeRecord.durationSeconds)) * Math.max(1, activeRecord.beepsInjected)))
            : 0,
        sha256Checksum: hashHex,
        audioFormat: activeRecord.audioFormat || 'wav',
        encryptionStatus: activeRecord.encryptionStatus || 'aes256',
        callDirection: activeRecord.callDirection,
        tags: nextTags,
        geolocation: activeRecord.geolocation,
        transcript: clipTranscript,
      };

      if (onSaveTrimmedClip) {
        await onSaveTrimmedClip(newClip);
      }

      setTrimSuccessToast({
        id: clipId,
        name: clipName,
        durationSeconds: clipDuration,
      });
      setTimeout(() => setTrimSuccessToast(null), 5000);
      setIsTrimMode(false);
    } catch (err: any) {
      console.error('Failed to save trimmed clip:', err);
      alert('Failed to save sub-clip: ' + (err.message || 'Unknown error'));
    } finally {
      setIsSavingClip(false);
    }
  };

  const handlePlaybackSpeedChange = (speed: number) => {
    const clamped = Math.max(0.5, Math.min(2.0, speed));
    setPlaybackSpeed(clamped);
    audioEngine.setPlaybackSpeed(clamped);
  };

  const handleChannelModeChange = (mode: 'stereo' | 'local-only' | 'remote-only') => {
    setChannelMode(mode);
    audioEngine.setChannelMode(mode);
  };

  // Tagging Operations for Active Record
  const handleToggleTagOnActive = (tag: string) => {
    if (!activeRecord) return;
    const currentTags = getRecordTags(activeRecord);
    const newTags = currentTags.includes(tag)
      ? currentTags.filter((t) => t !== tag)
      : [...currentTags, tag];

    setLocalTagsMap((prev) => ({ ...prev, [activeRecord.id]: newTags }));
    onUpdateRecordTags?.(activeRecord.id, newTags);
  };

  const handleAddCustomTagOnActive = () => {
    if (!activeRecord) return;
    const trimmed = customTagInput.trim();
    if (!trimmed) return;
    const currentTags = getRecordTags(activeRecord);
    if (currentTags.some((t) => t.toLowerCase() === trimmed.toLowerCase())) {
      setCustomTagInput('');
      return;
    }
    const newTags = [...currentTags, trimmed];
    setLocalTagsMap((prev) => ({ ...prev, [activeRecord.id]: newTags }));
    onUpdateRecordTags?.(activeRecord.id, newTags);
    setCustomTagInput('');
  };

  const handleRemoveTagOnActive = (tagToRemove: string) => {
    if (!activeRecord) return;
    const currentTags = getRecordTags(activeRecord);
    const newTags = currentTags.filter((t) => t !== tagToRemove);
    setLocalTagsMap((prev) => ({ ...prev, [activeRecord.id]: newTags }));
    onUpdateRecordTags?.(activeRecord.id, newTags);
  };

  // Generalized Individual Export Handler (Supports WAV & MP3)
  const handleExportRecord = (targetRecord: CallRecordItem, format: 'wav' | 'mp3') => {
    if (!targetRecord) return;
    const targetKey = `${targetRecord.id}-${format}`;
    setDownloadingTarget(targetKey);

    try {
      const pcm = generateSynthesizedPcm(
        targetRecord.durationSeconds,
        channelMode,
        targetRecord.complianceMode === '1400hz'
      );
      const sanitizedName = (targetRecord.callerName || 'Call').replace(/[^a-zA-Z0-9_-]/g, '_');
      const filename = `${targetRecord.id}_${sanitizedName}_${channelMode}.${format}`;

      if (format === 'wav') {
        const wavBlob = encodePcmToWav(pcm);
        triggerFileDownload(wavBlob, filename);
        const sizeMb = (wavBlob.size / (1024 * 1024)).toFixed(2);
        setDownloadToast({
          id: targetRecord.id,
          filename,
          format: 'WAV',
          callerName: targetRecord.callerName,
          sizeEstimate: `${sizeMb} MB`,
        });
      } else {
        const mp3Blob = encodePcmToMp3(pcm, {
          title: `${targetRecord.callerName} (${targetRecord.appType})`,
          artist: 'KBT_CallRecorder Web Audio Matrix',
          album: 'Dual-Party Legal Compliance Vault',
          comment: `SHA256: ${targetRecord.sha256Checksum}`,
          geolocation: targetRecord.geolocation
            ? `${targetRecord.geolocation.latitude}, ${targetRecord.geolocation.longitude}`
            : undefined,
        });
        triggerFileDownload(mp3Blob, filename);
        const sizeKb = Math.round(mp3Blob.size / 1024);
        setDownloadToast({
          id: targetRecord.id,
          filename,
          format: 'MP3',
          callerName: targetRecord.callerName,
          sizeEstimate: `${sizeKb} KB`,
        });
      }
    } catch (err: any) {
      console.error('Failed to export recording:', err);
    } finally {
      setTimeout(() => setDownloadingTarget(null), 500);
      setTimeout(() => setDownloadToast(null), 5000);
    }
  };

  // Backwards-compatible convenience wrappers for active record
  const handleExportIndividualWav = () => {
    if (activeRecord) handleExportRecord(activeRecord, 'wav');
  };

  const handleExportIndividualMp3 = () => {
    if (activeRecord) handleExportRecord(activeRecord, 'mp3');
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

  // Bulk and Single Deletion Initiators
  const handleInitiateBulkDelete = () => {
    const selected = filteredRecords.filter((r) => selectedRecordIds.has(r.id));
    if (selected.length === 0) return;
    setRecordsToDelete(selected);
    setShowDeleteConfirm(true);
  };

  const handleInitiateSingleDelete = (rec: CallRecordItem, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setRecordsToDelete([rec]);
    setShowDeleteConfirm(true);
  };

  // Concurrently execute deletion from local state and Cloud Firestore
  const handleExecuteDelete = async () => {
    if (recordsToDelete.length === 0) return;
    const idsToDelete = recordsToDelete.map((r) => r.id);
    const count = idsToDelete.length;
    const callerNames = recordsToDelete.map((r) => r.callerName);

    setIsDeletingBatch(true);
    try {
      // 1. Invoke onDeleteRecords callback (which handles local React state, offline cache, and Firestore)
      if (onDeleteRecords) {
        await onDeleteRecords(idsToDelete);
      } else {
        // Direct fallback: concurrently remove from Firestore if authenticated
        const currentUser = auth.currentUser;
        if (currentUser) {
          const deletePromises = idsToDelete.map(async (id) => {
            const recordPath = `users/${currentUser.uid}/records/${id}`;
            try {
              await deleteDoc(doc(db, 'users', currentUser.uid, 'records', id));
              return { id, success: true };
            } catch (err) {
              handleFirestoreError(err, OperationType.DELETE, recordPath);
              return { id, success: false, err };
            }
          });
          await Promise.allSettled(deletePromises);
        }
      }

      // 2. Clear deleted IDs from the selection set
      setSelectedRecordIds((prev) => {
        const next = new Set(prev);
        idsToDelete.forEach((id) => next.delete(id));
        return next;
      });

      // 3. Advance active record if current selected was deleted
      const remaining = records.filter((r) => !idsToDelete.includes(r.id));
      if (idsToDelete.includes(selectedRecordId)) {
        if (remaining.length > 0) {
          setSelectedRecordId(remaining[0].id);
        } else {
          setSelectedRecordId('');
        }
        setIsPlaying(false);
        audioEngine.stopCallSimulation();
      }

      // 4. Show success toast notification
      setDeleteSuccessToast({
        count,
        names: callerNames.slice(0, 3),
        timestamp: Date.now()
      });
      setTimeout(() => setDeleteSuccessToast(null), 5000);
    } catch (err: any) {
      console.error('Failed to delete recordings:', err);
      alert('Failed to delete recordings: ' + (err.message || 'Unknown error'));
    } finally {
      setIsDeletingBatch(false);
      setShowDeleteConfirm(false);
      setRecordsToDelete([]);
    }
  };

  // Concurrently execute template-based batch rename across local state and Firestore
  const handleExecuteBatchRename = async (updates: { id: string; callerName: string }[]) => {
    if (updates.length === 0) return;
    setIsRenamingBatch(true);
    try {
      if (onBatchRenameRecords) {
        await onBatchRenameRecords(updates);
      }
      setShowRenameModal(false);
      setRenameSuccessToast({
        count: updates.length,
        sampleName: updates[0]?.callerName || '',
      });
      setTimeout(() => setRenameSuccessToast(null), 5000);
    } catch (err: any) {
      console.error('Batch rename failed:', err);
      alert('Failed to rename recordings: ' + (err.message || 'Unknown error'));
    } finally {
      setIsRenamingBatch(false);
    }
  };

  // Execute Batch Export to ZIP (audio files + JSON/CSV metadata)
  const handleBatchExportZip = async (format: 'wav' | 'mp3' | 'both', selectedOnly: boolean = false) => {
    const baseRecords = selectedOnly
      ? records.filter((r) => selectedRecordIds.has(r.id))
      : filteredRecords.filter((r) => (selectedRecordIds.size > 0 ? selectedRecordIds.has(r.id) : true));

    if (baseRecords.length === 0) return;

    // Ensure latest live tags from localTagsMap are reflected in exported metadata
    const targetRecords = baseRecords.map((r) => ({
      ...r,
      tags: getRecordTags(r),
    }));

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
      const zipFilename = selectedOnly
        ? `KBT_Selected_Recordings_${targetRecords.length}_calls_${format.toUpperCase()}.zip`
        : `KBT_Batch_Recordings_${targetRecords.length}_calls_${format.toUpperCase()}.zip`;
      triggerFileDownload(zipBlob, zipFilename);

      const sizeMb = (zipBlob.size / (1024 * 1024)).toFixed(2);
      setDownloadToast({
        id: `zip-${Date.now()}`,
        filename: zipFilename,
        format: 'ZIP',
        callerName: `${targetRecords.length} Recording${targetRecords.length === 1 ? '' : 's'}`,
        sizeEstimate: `${sizeMb} MB`,
        subtitle: `Includes ${format === 'both' ? 'WAV + MP3 audio' : `${format.toUpperCase()} audio`}, JSON certificates & CSV metadata`,
      });
      setTimeout(() => setDownloadToast(null), 6000);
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
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[280px]">
              <Search className="w-4 h-4 text-purple-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                aria-label="Search vault recordings by contact name, date, or tags"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape' && searchQuery) {
                    setSearchQuery('');
                  }
                }}
                placeholder={
                  searchScope === 'name'
                    ? 'Search by contact name or phone number (e.g. Elena Rostova, Marcus, +44)...'
                    : searchScope === 'date'
                    ? 'Search by date or time (e.g. Today, Yesterday, Oct 14, 09:24 AM)...'
                    : searchScope === 'tags'
                    ? 'Search by tag (e.g. Work, Urgent, Legal, Client, Follow-up)...'
                    : 'Search recordings by contact name, date, or tags (e.g. Elena, Oct 14, #Work, Urgent)...'
                }
                className="w-full pl-9 pr-9 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500/50 transition-all font-sans"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
                  title="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Search Scope Switcher (All / Contact Name / Date / Tags) */}
            <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800 text-[11px] font-medium">
              {[
                { id: 'all', label: 'All Fields' },
                { id: 'name', label: 'Contact Name' },
                { id: 'date', label: 'Date' },
                { id: 'tags', label: 'Tags' },
              ].map((sc) => {
                const isActive = searchScope === sc.id;
                return (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => setSearchScope(sc.id as any)}
                    className={`px-2.5 py-1.5 rounded-lg transition-all whitespace-nowrap ${
                      isActive
                        ? 'bg-purple-600 text-white font-bold shadow-sm shadow-purple-600/30'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                    }`}
                    title={`Restrict search bar matching to ${sc.label}`}
                  >
                    {sc.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              {cloudSyncEnabled !== undefined && (
                <button
                  type="button"
                  onClick={onOpenSettings}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-all active:scale-95 ${
                    cloudSyncEnabled
                      ? 'bg-purple-950/40 text-purple-200 border-purple-500/30 hover:bg-purple-900/40'
                      : 'bg-amber-950/50 text-amber-300 border-amber-500/40 hover:bg-amber-900/50 shadow-sm shadow-amber-950/20'
                  }`}
                  title="Configure Cloud Sync & Data Saver settings in system settings"
                >
                  {cloudSyncEnabled ? (
                    <>
                      <Cloud className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="hidden sm:inline">Cloud Sync: Real-Time</span>
                      <span className="sm:hidden">Sync On</span>
                    </>
                  ) : (
                    <>
                      <CloudOff className="w-3.5 h-3.5 text-amber-400" />
                      <span className="hidden sm:inline">Data Saver (Offline)</span>
                      <span className="sm:hidden">Sync Paused</span>
                    </>
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setIsComparing(!isComparing);
                  if (isPlaying) {
                    setIsPlaying(false);
                    audioEngine.stopCallSimulation();
                  }
                }}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-all active:scale-95 ${
                  isComparing
                    ? 'bg-purple-600 text-white border-purple-500 shadow-md shadow-purple-600/30 ring-1 ring-purple-400'
                    : 'bg-slate-950/60 text-slate-300 border-slate-800 hover:bg-slate-800 hover:text-white'
                }`}
                title="Select two recordings to play side-by-side or overlay their waveforms"
              >
                <GitCompare className="w-3.5 h-3.5 text-purple-400" />
                <span>Compare A/B</span>
                {isComparing ? (
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                ) : (
                  <span className="px-1.5 py-0.2 rounded bg-purple-500/20 text-purple-300 text-[10px] font-mono">
                    Overlay
                  </span>
                )}
              </button>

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

          {/* Quick Search Suggestion Pills */}
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
            <span className="font-mono text-slate-500">Quick search:</span>
            {[
              { label: 'Elena Rostova', query: 'Elena Rostova', scope: 'name' as const },
              { label: 'Dr. Marcus Vance', query: 'Dr. Marcus Vance', scope: 'name' as const },
              { label: 'Oct 14', query: 'Oct 14', scope: 'date' as const },
              { label: 'Today', query: 'Today', scope: 'date' as const },
              { label: '#Work', query: 'Work', scope: 'tags' as const },
              { label: '#Urgent', query: 'Urgent', scope: 'tags' as const },
              { label: '#Legal', query: 'Legal', scope: 'tags' as const }
            ].map((s) => (
              <button
                key={s.label}
                type="button"
                onClick={() => {
                  setSearchScope(s.scope);
                  setSearchQuery(s.query);
                }}
                className="px-2 py-0.5 rounded-md bg-slate-950 hover:bg-slate-800 border border-slate-800/80 text-slate-400 hover:text-purple-300 transition-colors font-mono text-[10px]"
              >
                {s.label}
              </button>
            ))}
            <span className="text-[10px] text-slate-500 ml-1 hidden md:inline">
              Tip: Combine terms (e.g. &quot;Elena Urgent&quot;) or use prefixes like <code className="text-purple-300">name:</code> <code className="text-emerald-300">date:</code> <code className="text-cyan-300">#tag</code>
            </span>
          </div>
        </div>

        {/* 📅 Date-Based Filter Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/60 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-slate-400 text-[11px] font-mono mr-1 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-emerald-400" />
              <span>Date:</span>
            </span>
            {[
              { id: 'all', label: 'All Dates', count: records.length },
              { id: 'today', label: 'Today', count: records.filter((r) => getRecordDateBucket(r.timestamp) === 'today').length },
              { id: 'yesterday', label: 'Yesterday', count: records.filter((r) => getRecordDateBucket(r.timestamp) === 'yesterday').length },
              { id: 'older', label: 'Older / Archived', count: records.filter((r) => getRecordDateBucket(r.timestamp) === 'older').length },
            ].map((d) => {
              const isSel = selectedDateFilter === d.id && !selectedExactDate;
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => {
                    setSelectedDateFilter(d.id as any);
                    setSelectedExactDate('');
                  }}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 border ${
                    isSel
                      ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm shadow-emerald-600/30 font-bold'
                      : 'bg-slate-950/60 text-slate-400 border-slate-800 hover:bg-slate-800 hover:text-slate-200'
                  }`}
                >
                  <span>{d.label}</span>
                  <span className={`px-1.5 py-0.2 rounded-md text-[10px] font-mono ${
                    isSel ? 'bg-black/30 text-emerald-200' : 'bg-slate-800 text-slate-500'
                  }`}>
                    {d.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Exact Calendar Date Filter Input */}
          <div className="flex items-center gap-1.5">
            <label htmlFor="vault-exact-date" className="text-[11px] font-mono text-slate-400">
              Exact Date:
            </label>
            <input
              id="vault-exact-date"
              type="date"
              value={selectedExactDate}
              onChange={(e) => {
                setSelectedExactDate(e.target.value);
                if (e.target.value) setSelectedDateFilter('all');
              }}
              className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-[11px] font-mono text-slate-200 focus:outline-none focus:border-emerald-500 [color-scheme:dark]"
              title="Filter recordings by a specific calendar date"
            />
            {selectedExactDate && (
              <button
                type="button"
                onClick={() => setSelectedExactDate('')}
                className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
                title="Clear exact date filter"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>

        {/* 🏷️ Tag-Based Filter Strip (Multi-Select) */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-800/60 text-xs">
          <div className="flex items-center gap-1 text-slate-400 text-[11px] font-mono mr-1">
            <Tag className="w-3.5 h-3.5 text-purple-400" />
            <span>Tags:</span>
          </div>

          {/* All Tags Reset button */}
          <button
            onClick={() => setSelectedTagFilters([])}
            className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all flex items-center gap-1 border ${
              selectedTagFilters.length === 0
                ? 'bg-purple-600 text-white border-purple-500 shadow-sm shadow-purple-600/30 font-bold'
                : 'bg-slate-950/60 text-slate-400 border-slate-800 hover:bg-slate-800 hover:text-slate-200'
            }`}
          >
            <span>All Tags</span>
            <span className={`px-1.5 py-0.2 rounded-md text-[10px] font-mono ${
              selectedTagFilters.length === 0 ? 'bg-black/30' : 'bg-slate-800 text-slate-500'
            }`}>
              {records.length}
            </span>
          </button>

          {/* Individual Tag Multi-Select Buttons */}
          {allAvailableTags.map((tag) => {
            const isSel = selectedTagFilters.includes(tag);
            const tagCount = records.filter((r) => getRecordTags(r).some((t) => t.toLowerCase() === tag.toLowerCase())).length;
            const style = getTagBadgeStyle(tag);
            return (
              <button
                key={tag}
                onClick={() => {
                  setSelectedTagFilters((prev) =>
                    prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
                  );
                }}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 border active:scale-95 ${
                  isSel
                    ? `${style.bg} ${style.text} ${style.border} ring-1 ring-purple-500 shadow-sm shadow-purple-500/20 font-bold`
                    : 'bg-slate-950/60 text-slate-400 border-slate-800 hover:bg-slate-800 hover:text-slate-200'
                }`}
                title={`Toggle tag filter for ${tag}`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
                <span>{tag}</span>
                <span className={`px-1.5 py-0.2 rounded-md text-[10px] font-mono ${
                  isSel ? 'bg-black/30 text-white' : 'bg-slate-800 text-slate-500'
                }`}>
                  {tagCount}
                </span>
                {isSel && <Check className="w-3 h-3 ml-0.5 text-purple-300" />}
              </button>
            );
          })}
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

        {/* Results Counter & Active Filter Status Bar */}
        {(searchQuery || searchScope !== 'all' || selectedAppFilter !== 'all' || selectedFormatFilter !== 'all' || selectedTagFilters.length > 0 || selectedDateFilter !== 'all' || selectedExactDate) && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 bg-slate-950/60 p-2.5 rounded-xl border border-slate-800/90 animate-fadeIn">
            <div className="flex flex-wrap items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>
                Found <strong className="text-white font-mono">{filteredRecords.length}</strong> of{' '}
                <strong className="text-white font-mono">{records.length}</strong> calls
              </span>

              {/* Active Filter Chips */}
              {searchQuery && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-purple-950 text-purple-300 border border-purple-500/40 text-[11px]">
                  <span>{searchScope === 'all' ? 'query' : searchScope}: &quot;{searchQuery}&quot;</span>
                  <button type="button" onClick={() => setSearchQuery('')} className="hover:text-white">×</button>
                </span>
              )}

              {selectedDateFilter !== 'all' && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-950 text-emerald-300 border border-emerald-500/40 text-[11px]">
                  <span>date: {selectedDateFilter}</span>
                  <button type="button" onClick={() => setSelectedDateFilter('all')} className="hover:text-white">×</button>
                </span>
              )}

              {selectedExactDate && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-950 text-emerald-300 border border-emerald-500/40 text-[11px]">
                  <span>on: {selectedExactDate}</span>
                  <button type="button" onClick={() => setSelectedExactDate('')} className="hover:text-white">×</button>
                </span>
              )}

              {selectedTagFilters.map((t) => (
                <span key={t} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-purple-500/20 text-purple-200 border border-purple-500/40 text-[11px]">
                  <span>#{t}</span>
                  <button
                    type="button"
                    onClick={() => setSelectedTagFilters((prev) => prev.filter((item) => item !== t))}
                    className="hover:text-white"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSearchScope('all');
                setSelectedAppFilter('all');
                setSelectedFormatFilter('all');
                setSelectedTagFilters([]);
                setSelectedDateFilter('all');
                setSelectedExactDate('');
              }}
              className="text-purple-400 hover:text-purple-300 font-bold underline text-xs ml-auto transition-colors"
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

        {/* Action Buttons for Bulk Deletion, ZIP Export & Layout Switching */}
        <div className="flex flex-wrap items-center gap-2">
          {/* ✏️ Batch Rename Selected Button */}
          <button
            type="button"
            onClick={() => setShowRenameModal(true)}
            disabled={selectedRecordIds.size === 0 || isRenamingBatch}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-40 disabled:hover:bg-amber-600 text-white text-xs font-bold shadow-md shadow-amber-600/30 transition-all active:scale-95"
            title={
              selectedRecordIds.size > 0
                ? `Batch rename ${selectedRecordIds.size} selected recording(s) using a naming template`
                : 'Select one or more recordings with checkboxes to enable batch rename'
            }
          >
            {isRenamingBatch ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Edit3 className="w-3.5 h-3.5" />
            )}
            <span>Batch Rename</span>
            {selectedRecordIds.size > 0 && (
              <span className="px-1.5 py-0.2 rounded bg-black/30 text-amber-100 font-mono text-[10px]">
                {selectedRecordIds.size}
              </span>
            )}
          </button>

          {/* 🗑️ Delete Selected Action Button */}
          <button
            type="button"
            onClick={handleInitiateBulkDelete}
            disabled={selectedRecordIds.size === 0 || isDeletingBatch}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-40 disabled:hover:bg-rose-600 text-white text-xs font-bold shadow-md shadow-rose-600/30 transition-all active:scale-95"
            title={
              selectedRecordIds.size > 0
                ? `Delete ${selectedRecordIds.size} selected call recording(s) concurrently from local state and Cloud Firestore`
                : 'Select one or more recordings with checkboxes to enable bulk deletion'
            }
          >
            {isDeletingBatch ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Trash2 className="w-3.5 h-3.5" />
            )}
            <span>Delete Selected</span>
            {selectedRecordIds.size > 0 && (
              <span className="px-1.5 py-0.2 rounded bg-black/30 text-rose-100 font-mono text-[10px]">
                {selectedRecordIds.size}
              </span>
            )}
          </button>

          <div className="h-5 w-px bg-slate-700/60 hidden sm:block mx-0.5" />

          {/* 📦 Dedicated Export Selected Recordings as ZIP (Audio + Metadata) Button */}
          <button
            type="button"
            onClick={() => handleBatchExportZip('both', true)}
            disabled={selectedRecordIds.size === 0 || isExportingBatch}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 disabled:opacity-40 disabled:hover:from-emerald-600 disabled:hover:to-teal-600 text-white text-xs font-bold shadow-md shadow-emerald-600/30 transition-all active:scale-95"
            title={
              selectedRecordIds.size > 0
                ? `Export ${selectedRecordIds.size} selected recording(s) as a ZIP archive with WAV/MP3 audio files, JSON compliance certificates, and CSV metadata`
                : 'Select one or more recordings using the checkboxes below to export as a ZIP package'
            }
          >
            {isExportingBatch ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <FolderArchive className="w-3.5 h-3.5" />
            )}
            <span>Export Selected ZIP</span>
            {selectedRecordIds.size > 0 && (
              <span className="px-1.5 py-0.2 rounded bg-black/30 text-emerald-100 font-mono text-[10px]">
                {selectedRecordIds.size}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => handleBatchExportZip('wav')}
            disabled={isExportingBatch || filteredRecords.length === 0}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-purple-600/30 transition-all active:scale-95"
            title="Download selected or filtered recordings as 16-bit WAV audio files + metadata in a ZIP"
          >
            {isExportingBatch ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Archive className="w-3.5 h-3.5" />}
            <span>Bulk ZIP (WAV)</span>
          </button>

          <button
            type="button"
            onClick={() => handleBatchExportZip('mp3')}
            disabled={isExportingBatch || filteredRecords.length === 0}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-indigo-600/30 transition-all active:scale-95"
            title="Download selected or filtered recordings as MP3 audio files + metadata in a ZIP"
          >
            {isExportingBatch ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
            <span>Bulk ZIP (MP3)</span>
          </button>

          <button
            type="button"
            onClick={() => handleBatchExportZip('both')}
            disabled={isExportingBatch || filteredRecords.length === 0}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-emerald-300 text-xs font-bold border border-emerald-500/40 transition-all active:scale-95"
            title="Download complete archive containing both WAV & MP3 formats, metadata JSON/CSV, and BATCH_EXPORT_MANIFEST.json"
          >
            {isExportingBatch ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FolderArchive className="w-3.5 h-3.5" />}
            <span>Full Bundle</span>
          </button>

          <div className="h-5 w-px bg-slate-700/60 hidden sm:block mx-0.5" />

          {/* View Mode Toggle: Table View vs Chips Strip */}
          <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
            <button
              type="button"
              onClick={() => setVaultViewMode('table')}
              className={`p-1.5 rounded-lg flex items-center gap-1 transition-all ${
                vaultViewMode === 'table'
                  ? 'bg-purple-600 text-white font-bold'
                  : 'text-slate-400 hover:text-white'
              }`}
              title="Vault Table View (Full list with selection checkboxes & metadata)"
            >
              <Table className="w-3.5 h-3.5" />
              <span className="hidden md:inline text-[11px]">Table</span>
            </button>
            <button
              type="button"
              onClick={() => setVaultViewMode('chips')}
              className={`p-1.5 rounded-lg flex items-center gap-1 transition-all ${
                vaultViewMode === 'chips'
                  ? 'bg-purple-600 text-white font-bold'
                  : 'text-slate-400 hover:text-white'
              }`}
              title="Chips Strip View (Compact horizontal selector)"
            >
              <LayoutList className="w-3.5 h-3.5" />
              <span className="hidden md:inline text-[11px]">Chips</span>
            </button>
          </div>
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
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSearchScope('all');
              setSelectedAppFilter('all');
              setSelectedFormatFilter('all');
              setSelectedTagFilters([]);
              setSelectedDateFilter('all');
              setSelectedExactDate('');
            }}
            className="px-3.5 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold transition-colors inline-block"
          >
            Clear Search & Filters
          </button>
        </div>
      ) : vaultViewMode === 'table' ? (
        /* 📋 Vault Records Table View with explicit bulk selection checkboxes */
        <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl animate-fadeIn">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950/90 border-b border-slate-800 text-slate-400 font-mono text-[11px] uppercase tracking-wider">
                <tr>
                  <th className="p-3.5 w-12 text-center">
                    <button
                      type="button"
                      onClick={handleSelectAll}
                      className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
                      title={selectedRecordIds.size === filteredRecords.length ? 'Deselect all' : 'Select all filtered'}
                    >
                      {selectedRecordIds.size === filteredRecords.length && filteredRecords.length > 0 ? (
                        <CheckSquare className="w-4 h-4 text-purple-400 fill-purple-950" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-500" />
                      )}
                    </button>
                  </th>
                  <th className="p-3.5">Platform & Caller</th>
                  <th className="p-3.5">Date & Time</th>
                  <th className="p-3.5">Duration</th>
                  <th className="p-3.5">Format & Security</th>
                  <th className="p-3.5">Tags</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-sans">
                {filteredRecords.map((rec) => {
                  const isSelected = selectedRecordIds.has(rec.id);
                  const isCurrent = activeRecord?.id === rec.id;
                  const tags = getRecordTags(rec);
                  return (
                    <tr
                      key={rec.id}
                      onClick={() => {
                        setSelectedRecordId(rec.id);
                        setIsPlaying(false);
                        setPlaybackProgress(0);
                        audioEngine.stopCallSimulation();
                      }}
                      className={`cursor-pointer transition-colors ${
                        isCurrent
                          ? 'bg-purple-950/40 hover:bg-purple-950/60'
                          : isSelected
                          ? 'bg-purple-950/20 hover:bg-slate-850'
                          : 'hover:bg-slate-850/60'
                      }`}
                    >
                      {/* Checkbox cell */}
                      <td className="p-3.5 text-center" onClick={(e) => toggleSelectRecord(rec.id, e)}>
                        <div
                          className="inline-flex p-1 rounded hover:bg-slate-800/80 cursor-pointer transition-all hover:scale-110"
                          title={isSelected ? `Deselect ${rec.callerName}` : `Select ${rec.callerName} for bulk actions`}
                        >
                          {isSelected ? (
                            <CheckSquare className="w-4 h-4 text-purple-400 fill-purple-950" />
                          ) : (
                            <Square className="w-4 h-4 text-slate-500" />
                          )}
                        </div>
                      </td>

                      {/* Platform & Caller */}
                      <td className="p-3.5">
                        <div className="flex items-center gap-2.5">
                          <span className="w-7 h-7 rounded-lg bg-slate-800 flex items-center justify-center shrink-0">
                            {renderAppTypeIcon(rec.appType, 'w-4 h-4')}
                          </span>
                          <div>
                            <div className="font-bold text-white flex items-center gap-2">
                              <span>{rec.callerName}</span>
                              {isCurrent && (
                                <span className="px-1.5 py-0.2 rounded bg-purple-500/20 text-purple-300 text-[10px] font-mono font-bold">
                                  ACTIVE
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-400 font-mono">
                              {rec.callerNumber} • <span className="capitalize">{rec.appType}</span>
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Date & Time */}
                      <td className="p-3.5 text-slate-300 font-mono text-[11px]">
                        {rec.timestamp}
                      </td>

                      {/* Duration */}
                      <td className="p-3.5 font-mono text-slate-300">
                        <span className="px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-[11px]">
                          {formatDuration(rec.durationSeconds)}
                        </span>
                      </td>

                      {/* Format & Encryption */}
                      <td className="p-3.5">
                        <div className="flex items-center gap-1.5 font-mono text-[10px]">
                          <span className="px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 uppercase">
                            {rec.audioFormat || (rec.id.startsWith('RF2') ? 'wav' : 'opus')}
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">
                            {rec.encryptionStatus === 'zkp_vault' ? 'ZKP Vault' : 'AES-256'}
                          </span>
                        </div>
                      </td>

                      {/* Tags */}
                      <td className="p-3.5">
                        <div className="flex flex-wrap gap-1 max-w-[200px]">
                          {tags.slice(0, 3).map((t) => {
                            const st = getTagBadgeStyle(t);
                            return (
                              <span
                                key={t}
                                className={`px-1.5 py-0.2 rounded text-[10px] font-bold border ${st.bg} ${st.text} ${st.border}`}
                              >
                                #{t}
                              </span>
                            );
                          })}
                          {tags.length > 3 && (
                            <span className="text-[10px] text-slate-500 font-mono">+{tags.length - 3}</span>
                          )}
                          {tags.length === 0 && (
                            <span className="text-slate-600 italic text-[11px]">None</span>
                          )}
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="p-3.5 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Load into Matrix Player */}
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedRecordId(rec.id);
                              setIsPlaying(false);
                              setPlaybackProgress(0);
                              audioEngine.stopCallSimulation();
                            }}
                            className={`p-1.5 rounded-lg border text-xs transition-colors ${
                              isCurrent
                                ? 'bg-purple-600 text-white border-purple-500'
                                : 'bg-slate-950 text-slate-300 border-slate-800 hover:bg-slate-800'
                            }`}
                            title="Load in waveform player"
                          >
                            <Play className="w-3.5 h-3.5 fill-current" />
                          </button>

                          {/* WAV Export */}
                          <button
                            type="button"
                            onClick={() => handleExportRecord(rec, 'wav')}
                            disabled={downloadingTarget === `${rec.id}-wav`}
                            className="p-1.5 rounded-lg bg-slate-950 hover:bg-purple-950/60 text-purple-300 border border-slate-800 hover:border-purple-500/40 transition-colors"
                            title="Download WAV file"
                          >
                            {downloadingTarget === `${rec.id}-wav` ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin text-purple-300" />
                            ) : (
                              <Download className="w-3.5 h-3.5" />
                            )}
                          </button>

                          {/* Compare Button */}
                          <button
                            type="button"
                            onClick={() => handleStartCompareWith(rec.id)}
                            className="p-1.5 rounded-lg bg-slate-950 hover:bg-purple-950/60 text-purple-300 border border-slate-800 hover:border-purple-500/40 transition-colors"
                            title="Compare in A/B matrix"
                          >
                            <GitCompare className="w-3.5 h-3.5" />
                          </button>

                          {/* Delete Item Button */}
                          <button
                            type="button"
                            onClick={(e) => handleInitiateSingleDelete(rec, e)}
                            className="p-1.5 rounded-lg bg-slate-950 hover:bg-rose-950/60 text-slate-400 hover:text-rose-300 border border-slate-800 hover:border-rose-500/40 transition-colors"
                            title={`Delete ${rec.callerName} from local state & Firestore`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* 🗂️ Chips Strip View */
        <div className="flex items-center gap-2 overflow-x-auto pb-2 animate-fadeIn">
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
                  audioEngine.stopCallSimulation();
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
                  title="Toggle select for bulk export or deletion"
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

                {/* Mini Tag Badges */}
                {getRecordTags(rec).length > 0 && (
                  <div className="flex items-center gap-1">
                    {getRecordTags(rec).slice(0, 2).map((t) => {
                      const st = getTagBadgeStyle(t);
                      return (
                        <span key={t} className={`px-1.5 py-0.2 rounded text-[9px] font-bold border ${st.bg} ${st.text} ${st.border}`}>
                          #{t}
                        </span>
                      );
                    })}
                    {getRecordTags(rec).length > 2 && (
                      <span className="text-[9px] text-slate-400 font-mono">+{getRecordTags(rec).length - 2}</span>
                    )}
                  </div>
                )}

                <span className="px-1.5 py-0.2 rounded bg-black/30 text-[10px] font-mono">
                  {formatDuration(rec.durationSeconds)}
                </span>

                {/* Direct Export & Delete Buttons per recording */}
                <div
                  className="flex items-center gap-1 ml-1.5 pl-1.5 border-l border-white/20"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleExportRecord(rec, 'wav');
                    }}
                    disabled={downloadingTarget === `${rec.id}-wav`}
                    className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold transition-all flex items-center gap-1 border active:scale-95 ${
                      downloadingTarget === `${rec.id}-wav`
                        ? 'bg-purple-900/80 text-purple-200 border-purple-400'
                        : isCurrent
                        ? 'bg-black/40 hover:bg-black/60 text-purple-100 border-purple-400/50 hover:text-white'
                        : 'bg-slate-950/80 hover:bg-slate-800 text-purple-300 border-slate-700/80 hover:text-white'
                    }`}
                    title={`Export ${rec.callerName} as 16-bit WAV file`}
                  >
                    {downloadingTarget === `${rec.id}-wav` ? (
                      <Loader2 className="w-2.5 h-2.5 animate-spin text-purple-300" />
                    ) : (
                      <Download className="w-2.5 h-2.5" />
                    )}
                    <span>.WAV</span>
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleExportRecord(rec, 'mp3');
                    }}
                    disabled={downloadingTarget === `${rec.id}-mp3`}
                    className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold transition-all flex items-center gap-1 border active:scale-95 ${
                      downloadingTarget === `${rec.id}-mp3`
                        ? 'bg-indigo-900/80 text-indigo-200 border-indigo-400'
                        : isCurrent
                        ? 'bg-black/40 hover:bg-black/60 text-indigo-100 border-indigo-400/50 hover:text-white'
                        : 'bg-slate-950/80 hover:bg-slate-800 text-indigo-300 border-slate-700/80 hover:text-white'
                    }`}
                    title={`Export ${rec.callerName} as MP3 file with ID3 tags`}
                  >
                    {downloadingTarget === `${rec.id}-mp3` ? (
                      <Loader2 className="w-2.5 h-2.5 animate-spin text-indigo-300" />
                    ) : (
                      <Download className="w-2.5 h-2.5" />
                    )}
                    <span>.MP3</span>
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleStartCompareWith(rec.id);
                    }}
                    className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold transition-all flex items-center gap-1 border active:scale-95 ${
                      isComparing && (compareTrackBId === rec.id || selectedRecordId === rec.id)
                        ? 'bg-purple-600 text-white border-purple-400'
                        : isCurrent
                        ? 'bg-black/40 hover:bg-black/60 text-purple-200 border-purple-400/50 hover:text-white'
                        : 'bg-slate-950/80 hover:bg-slate-800 text-purple-300 border-slate-700/80 hover:text-white'
                    }`}
                    title={`Compare ${rec.callerName} against active recording in A/B matrix`}
                  >
                    <GitCompare className="w-2.5 h-2.5" />
                    <span>Compare</span>
                  </button>

                  {/* Single Delete Button */}
                  <button
                    type="button"
                    onClick={(e) => handleInitiateSingleDelete(rec, e)}
                    className="p-1 rounded text-slate-400 hover:text-rose-400 hover:bg-rose-500/20 transition-colors"
                    title={`Delete ${rec.callerName} from local state and Cloud Firestore`}
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Comparative Matrix Deck OR Main Single-Record Review Deck */}
      {isComparing ? (
        <AudioComparisonMatrix
          records={filteredRecords.length >= 2 ? filteredRecords : records}
          initialRecordAId={activeRecord?.id}
          initialRecordBId={compareTrackBId}
          onClose={() => setIsComparing(false)}
        />
      ) : (
        /* Main Review Deck */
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

              {/* Active Record Tag Badges */}
              <div className="flex flex-wrap items-center gap-1.5 mt-2">
                {getRecordTags(activeRecord).map((tag) => {
                  const st = getTagBadgeStyle(tag);
                  return (
                    <span
                      key={tag}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-xs font-bold border transition-all ${st.bg} ${st.text} ${st.border}`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                      <span>{tag}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveTagOnActive(tag)}
                        className="ml-1 hover:text-white opacity-60 hover:opacity-100 font-mono"
                        title={`Remove tag ${tag}`}
                      >
                        ×
                      </button>
                    </span>
                  );
                })}
                {getRecordTags(activeRecord).length === 0 && (
                  <span className="text-xs text-slate-500 italic">No tags assigned</span>
                )}
              </div>
            </div>

            {/* Individual Export Actions (Web Audio API) */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => handleExportRecord(activeRecord, 'wav')}
                disabled={downloadingTarget === `${activeRecord.id}-wav`}
                className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-60 text-white text-xs font-bold border border-purple-500 shadow-md shadow-purple-600/30 transition-all active:scale-95"
                title="Download full recording as 16-bit uncompressed PCM .wav file"
              >
                {downloadingTarget === `${activeRecord.id}-wav` ? (
                  <Loader2 className="w-4 h-4 animate-spin text-purple-200" />
                ) : (
                  <Download className="w-4 h-4 text-purple-200" />
                )}
                <span>Download .WAV</span>
                <span className="text-[10px] bg-purple-900/60 px-1.5 py-0.5 rounded font-mono font-normal">
                  ~{((activeRecord.durationSeconds * 44100 * 2 * 2) / (1024 * 1024)).toFixed(1)}MB
                </span>
              </button>

              <button
                onClick={() => handleExportRecord(activeRecord, 'mp3')}
                disabled={downloadingTarget === `${activeRecord.id}-mp3`}
                className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white text-xs font-bold border border-indigo-500 shadow-md shadow-indigo-600/30 transition-all active:scale-95"
                title="Download full recording as compressed .mp3 with embedded ID3 metadata"
              >
                {downloadingTarget === `${activeRecord.id}-mp3` ? (
                  <Loader2 className="w-4 h-4 animate-spin text-indigo-200" />
                ) : (
                  <Download className="w-4 h-4 text-indigo-200" />
                )}
                <span>Download .MP3</span>
                <span className="text-[10px] bg-indigo-900/60 px-1.5 py-0.5 rounded font-mono font-normal">
                  ~{Math.round((activeRecord.durationSeconds * 16) / 1024 * 10) / 10}MB
                </span>
              </button>

              <button
                onClick={handleExportCertificate}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700 transition-colors"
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

          {/* Live Audio Waveform & Amplitude Analyzer + Trim Audio Controls */}
          <AudioWaveformAnalyzer
            record={activeRecord}
            isPlaying={isPlaying}
            playbackProgress={playbackProgress}
            channelMode={channelMode}
            onSeek={(seconds) => setPlaybackProgress(seconds)}
            isTrimMode={isTrimMode}
            onToggleTrimMode={() => setIsTrimMode((prev) => !prev)}
            trimStart={trimStart}
            trimEnd={trimEnd}
            onTrimRangeChange={(start, end) => {
              setTrimStart(start);
              setTrimEnd(end);
            }}
            onPreviewTrimClip={handlePreviewTrimClip}
            onSaveTrimmedClip={handleSaveTrimmedClip}
            onDownloadTrimmedWav={handleDownloadTrimmedWav}
            isSavingClip={isSavingClip}
          />

          {/* Audio Transport Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleTogglePlay}
                className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-pink-500 to-purple-600 hover:from-pink-400 hover:to-purple-500 text-white flex items-center justify-center shadow-lg shadow-purple-600/30 active:scale-95 transition-all"
                title={isPlaying ? 'Pause playback' : `Play recording at ${playbackSpeed}x speed`}
              >
                {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-0.5" />}
              </button>
              <button
                type="button"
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

            {/* Playback Speed Selector (0.5x to 2x) */}
            <div className="flex flex-wrap items-center gap-2 bg-slate-950 p-1.5 rounded-xl border border-slate-800 text-xs">
              <div className="flex items-center gap-1 px-2 text-slate-400 font-mono text-[11px]">
                <Gauge className="w-3.5 h-3.5 text-purple-400" />
                <span className="hidden sm:inline">Speed:</span>
              </div>
              <div className="flex items-center gap-1">
                {[0.5, 0.75, 1.0, 1.25, 1.5, 2.0].map((speed) => {
                  const isActive = playbackSpeed === speed;
                  return (
                    <button
                      key={speed}
                      type="button"
                      onClick={() => handlePlaybackSpeedChange(speed)}
                      className={`px-2 py-1 rounded-lg font-mono font-semibold transition-all ${
                        isActive
                          ? 'bg-purple-600 text-white shadow-sm shadow-purple-600/40'
                          : 'text-slate-400 hover:text-white hover:bg-slate-900'
                      }`}
                      title={`Set playback speed to ${speed}x`}
                    >
                      {speed}x
                    </button>
                  );
                })}
              </div>
              <span className="text-[10px] font-mono text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-md hidden md:inline">
                ~{formatDuration(Math.max(0, (activeRecord.durationSeconds - playbackProgress) / playbackSpeed))} left
              </span>
            </div>
          </div>

          {/* Individual Export Hub Panel */}
          <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileAudio className="w-4 h-4 text-purple-400" />
                <span className="font-semibold text-white text-xs">
                  Download Individual Call Recording
                </span>
              </div>
              <span className="text-[10px] text-slate-400 font-mono">
                Current Channel Mix: <strong className="text-purple-300 uppercase">{channelMode}</strong>
              </span>
            </div>

            <p className="text-[11px] text-slate-400 leading-relaxed">
              Export this specific recording directly in high-fidelity 16-bit uncompressed WAV or compressed MP3 format with embedded ID3 caller metadata & GPS verification stamp.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              {/* WAV Export Button Card */}
              <button
                type="button"
                onClick={() => handleExportRecord(activeRecord, 'wav')}
                disabled={downloadingTarget === `${activeRecord.id}-wav`}
                className="p-3.5 rounded-xl bg-slate-900/90 hover:bg-slate-850 border border-purple-500/30 hover:border-purple-500/80 transition-all text-left group flex items-start gap-3 active:scale-[0.98] shadow-sm hover:shadow-purple-500/10"
              >
                <div className="w-9 h-9 rounded-xl bg-purple-500/20 text-purple-300 flex items-center justify-center shrink-0 group-hover:bg-purple-600 group-hover:text-white transition-colors">
                  {downloadingTarget === `${activeRecord.id}-wav` ? (
                    <Loader2 className="w-4 h-4 animate-spin text-purple-300" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white group-hover:text-purple-300">
                      Download .WAV
                    </span>
                    <span className="px-1.5 py-0.2 rounded bg-purple-500/20 text-purple-300 text-[10px] font-mono font-bold">
                      PCM 16-bit
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-300 font-mono mt-0.5">
                    Linear PCM • ~{((activeRecord.durationSeconds * 44100 * 2 * 2) / (1024 * 1024)).toFixed(1)} MB
                  </div>
                  <div className="text-[10px] text-slate-500 mt-1">
                    Forensic evidence lossless audio
                  </div>
                </div>
              </button>

              {/* MP3 Export Button Card */}
              <button
                type="button"
                onClick={() => handleExportRecord(activeRecord, 'mp3')}
                disabled={downloadingTarget === `${activeRecord.id}-mp3`}
                className="p-3.5 rounded-xl bg-slate-900/90 hover:bg-slate-850 border border-indigo-500/30 hover:border-indigo-500/80 transition-all text-left group flex items-start gap-3 active:scale-[0.98] shadow-sm hover:shadow-indigo-500/10"
              >
                <div className="w-9 h-9 rounded-xl bg-indigo-500/20 text-indigo-300 flex items-center justify-center shrink-0 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                  {downloadingTarget === `${activeRecord.id}-mp3` ? (
                    <Loader2 className="w-4 h-4 animate-spin text-indigo-300" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white group-hover:text-indigo-300">
                      Download .MP3
                    </span>
                    <span className="px-1.5 py-0.2 rounded bg-indigo-500/20 text-indigo-300 text-[10px] font-mono font-bold">
                      ID3v2 Tagged
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-300 font-mono mt-0.5">
                    MPEG Layer-3 • ~{Math.round((activeRecord.durationSeconds * 16) / 1024 * 10) / 10} MB
                  </div>
                  <div className="text-[10px] text-slate-500 mt-1">
                    Tagged with GPS & SHA-256 seal
                  </div>
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* Legal Ledger & Diarized Transcript (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Interactive Multi-Select Tagging & Categorization Deck */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Tag className="w-5 h-5 text-purple-400" />
                <div>
                  <h4 className="font-bold text-white text-sm">Recording Categorization & Tags</h4>
                  <p className="text-[11px] text-slate-400">Multi-select tags to classify this recording</p>
                </div>
              </div>
              <span className="text-[10px] text-purple-300 font-mono bg-purple-500/10 px-2.5 py-1 rounded-full border border-purple-500/30 font-bold">
                {getRecordTags(activeRecord).length} Tag{getRecordTags(activeRecord).length === 1 ? '' : 's'}
              </span>
            </div>

            {/* Quick Toggle Preset Tags */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                Toggle Categories:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {PRESET_CALL_TAGS.map((tag) => {
                  const isSelected = getRecordTags(activeRecord).includes(tag);
                  const st = getTagBadgeStyle(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => handleToggleTagOnActive(tag)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border flex items-center gap-1.5 active:scale-95 ${
                        isSelected
                          ? `${st.bg} ${st.text} ${st.border} ring-1 ring-purple-500 shadow-sm shadow-purple-500/20 scale-[1.02]`
                          : 'bg-slate-950/70 text-slate-400 border-slate-800 hover:text-slate-200 hover:bg-slate-800'
                      }`}
                    >
                      {isSelected ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                      <span>{tag}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Add Custom Tag Form */}
            <div className="pt-2 border-t border-slate-800">
              <label className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-1.5">
                Create Custom Tag:
              </label>
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Tag className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-2.5 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="e.g. Contract, VIP, Fraud, Team Review..."
                    value={customTagInput}
                    onChange={(e) => setCustomTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddCustomTagOnActive();
                      }
                    }}
                    className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-500"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleAddCustomTagOnActive}
                  disabled={!customTagInput.trim()}
                  className="px-3.5 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-40 text-white text-xs font-bold transition-all active:scale-95 flex items-center gap-1 shadow-md shadow-purple-600/30"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </div>
            </div>
          </div>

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
      )}

      {/* 📥 Live Download Status & Feedback Toast */}
      {downloadToast && (
        <div className="fixed bottom-6 right-6 z-50 p-4 rounded-2xl bg-slate-900 border border-emerald-500/60 shadow-2xl shadow-emerald-950/40 flex items-center gap-3.5 animate-fadeIn backdrop-blur-md">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold shadow-inner shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold text-white flex items-center gap-2">
              <span>{downloadToast.format === 'ZIP' ? `ZIP Archive Exported (${downloadToast.callerName})` : 'Recording Downloaded'}</span>
              <span className="px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-mono font-bold">
                .{downloadToast.format}
              </span>
              <span className="text-[10px] text-slate-400 font-mono">({downloadToast.sizeEstimate})</span>
            </div>
            <p className="text-[11px] text-slate-300 font-mono truncate max-w-xs mt-0.5">
              {downloadToast.filename}
            </p>
            {downloadToast.subtitle && (
              <p className="text-[10px] text-emerald-300/90 mt-0.5">
                {downloadToast.subtitle}
              </p>
            )}
          </div>
          <button
            onClick={() => setDownloadToast(null)}
            className="ml-2 text-slate-500 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
            title="Dismiss notification"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ⚠️ Bulk / Single Deletion Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-slate-900 border border-rose-500/40 rounded-2xl p-6 max-w-lg w-full shadow-2xl space-y-4">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-rose-500/20 text-rose-400 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <h3 className="text-base font-bold text-white">
                  Confirm Deletion of {recordsToDelete.length} Recording{recordsToDelete.length > 1 ? 's' : ''}
                </h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  You are about to remove {recordsToDelete.length === 1 ? 'this recording' : `${recordsToDelete.length} call recordings`} permanently. This will purge items concurrently from both <strong className="text-white">local browser state</strong> and <strong className="text-purple-300">Cloud Firestore</strong>.
                </p>
              </div>
            </div>

            {/* Cloud Sync State Indicator */}
            <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between text-xs font-mono">
              <span className="text-slate-400 flex items-center gap-1.5">
                <HardDrive className="w-3.5 h-3.5 text-purple-400" />
                <span>Sync Target:</span>
              </span>
              {auth.currentUser ? (
                <span className="text-emerald-400 font-bold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span>Firestore ({auth.currentUser.email || 'Authenticated'})</span>
                </span>
              ) : (
                <span className="text-amber-400 font-bold">
                  Local Offline Storage
                </span>
              )}
            </div>

            {/* List of recordings to be deleted */}
            <div className="max-h-48 overflow-y-auto space-y-1.5 p-2 rounded-xl bg-slate-950/60 border border-slate-800/80 text-xs font-mono">
              {recordsToDelete.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between p-2 rounded-lg bg-slate-900/80 border border-slate-800"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-5 h-5 flex items-center justify-center shrink-0">
                      {renderAppTypeIcon(r.appType, 'w-3.5 h-3.5')}
                    </span>
                    <span className="text-white font-bold truncate max-w-[170px]">{r.callerName}</span>
                    <span className="text-slate-500 text-[10px]">({r.callerNumber})</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-400 text-[11px] shrink-0">
                    <span>{formatDuration(r.durationSeconds)}</span>
                    <span className="px-1.5 py-0.2 rounded bg-slate-800 text-slate-300 text-[10px]">
                      {r.audioFormat || (r.id.startsWith('RF2') ? 'wav' : 'opus')}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Warning banner */}
            <div className="p-3 rounded-xl bg-rose-950/30 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
              <Trash2 className="w-4 h-4 shrink-0 text-rose-400" />
              <span>This deletion is permanent and cannot be undone once executed.</span>
            </div>

            {/* Modal Action Buttons */}
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowDeleteConfirm(false);
                  setRecordsToDelete([]);
                }}
                disabled={isDeletingBatch}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-300 hover:text-white text-xs font-semibold transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleExecuteDelete}
                disabled={isDeletingBatch}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-rose-600/30 transition-all active:scale-95"
              >
                {isDeletingBatch ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-white" />
                    <span>Deleting Concurrently...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-4 h-4" />
                    <span>Delete {recordsToDelete.length} Recording{recordsToDelete.length > 1 ? 's' : ''}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ✏️ Template-Based Batch Rename Modal */}
      <BatchRenameModal
        isOpen={showRenameModal}
        selectedRecords={records.filter((r) => selectedRecordIds.has(r.id))}
        getRecordTags={getRecordTags}
        isSubmitting={isRenamingBatch}
        onClose={() => setShowRenameModal(false)}
        onConfirmRename={handleExecuteBatchRename}
      />

      {/* ✏️ Live Batch Rename Confirmation Toast */}
      {renameSuccessToast && (
        <div className="fixed bottom-6 left-6 z-50 p-4 rounded-2xl bg-slate-900 border border-amber-500/60 shadow-2xl shadow-amber-950/40 flex items-center gap-3.5 animate-fadeIn backdrop-blur-md">
          <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-300 flex items-center justify-center font-bold shadow-inner shrink-0">
            <Edit3 className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold text-white flex items-center gap-2">
              <span>Batch Rename Applied</span>
              <span className="px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 text-[10px] font-mono font-bold">
                {renameSuccessToast.count} renamed
              </span>
            </div>
            <p className="text-[11px] text-slate-300 font-mono truncate max-w-xs mt-0.5">
              e.g. {renameSuccessToast.sampleName}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setRenameSuccessToast(null)}
            className="ml-2 text-slate-500 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
            title="Dismiss notification"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ✂️ Live Trim Sub-Clip Saved Toast */}
      {trimSuccessToast && (
        <div className="fixed bottom-6 right-6 z-50 p-4 rounded-2xl bg-slate-900 border border-amber-500/60 shadow-2xl shadow-amber-950/40 flex items-center gap-3.5 animate-fadeIn backdrop-blur-md">
          <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-300 flex items-center justify-center font-bold shadow-inner shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold text-white flex items-center gap-2">
              <span>Trimmed Sub-Clip Saved</span>
              <span className="px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 text-[10px] font-mono font-bold">
                {formatDuration(trimSuccessToast.durationSeconds)}
              </span>
            </div>
            <p className="text-[11px] text-slate-300 font-mono truncate max-w-xs mt-0.5">
              {trimSuccessToast.name}
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedRecordId(trimSuccessToast.id);
                setTrimSuccessToast(null);
              }}
              className="text-[11px] font-bold text-emerald-300 hover:text-emerald-200 underline mt-1"
            >
              Load sub-clip in player →
            </button>
          </div>
          <button
            type="button"
            onClick={() => setTrimSuccessToast(null)}
            className="ml-2 text-slate-500 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
            title="Dismiss notification"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 🗑️ Live Deletion Confirmation Feedback Toast */}
      {deleteSuccessToast && (
        <div className="fixed bottom-6 left-6 z-50 p-4 rounded-2xl bg-slate-900 border border-rose-500/60 shadow-2xl shadow-rose-950/40 flex items-center gap-3.5 animate-fadeIn backdrop-blur-md">
          <div className="w-10 h-10 rounded-xl bg-rose-500/20 text-rose-400 flex items-center justify-center font-bold shadow-inner shrink-0">
            <Trash2 className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold text-white flex items-center gap-2">
              <span>Recordings Deleted</span>
              <span className="px-1.5 py-0.2 rounded bg-rose-500/20 text-rose-300 text-[10px] font-mono font-bold">
                {deleteSuccessToast.count} removed
              </span>
            </div>
            <p className="text-[11px] text-slate-300 mt-0.5 font-sans">
              Removed concurrently from local memory and Cloud Firestore database.
            </p>
          </div>
          <button
            onClick={() => setDeleteSuccessToast(null)}
            className="ml-2 text-slate-500 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
            title="Dismiss notification"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};
