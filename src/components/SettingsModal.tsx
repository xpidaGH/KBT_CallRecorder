import React, { useState, useEffect } from 'react';
import {
  X,
  Settings,
  Cloud,
  CloudOff,
  Database,
  Wifi,
  HardDrive,
  ShieldCheck,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Clock,
  Zap,
  Info,
  Sliders,
  Check,
  Radio,
  Trash2
} from 'lucide-react';
import { User } from 'firebase/auth';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  cloudSyncEnabled: boolean;
  onToggleCloudSync: (enabled: boolean) => void;
  user: User | null;
  recordingsCount: number;
  onManualSyncNow?: () => Promise<{ success: boolean; count?: number; message?: string }>;
  databaseId?: string;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  cloudSyncEnabled,
  onToggleCloudSync,
  user,
  recordingsCount,
  onManualSyncNow,
  databaseId = 'ai-studio-kbtcallrecorderm-27743601-78bf-494f-bc9d-38ff41a8d2b8',
}) => {
  const [wifiOnly, setWifiOnly] = useState<boolean>(() => {
    return localStorage.getItem('kbt_sync_wifi_only') === 'true';
  });
  const [compressionEnabled, setCompressionEnabled] = useState<boolean>(() => {
    const val = localStorage.getItem('kbt_sync_compression');
    return val !== null ? val === 'true' : true;
  });
  const [syncFrequency, setSyncFrequency] = useState<'immediate' | '15m' | 'manual'>(() => {
    return (localStorage.getItem('kbt_sync_frequency') as any) || 'immediate';
  });
  const [isManualSyncing, setIsManualSyncing] = useState<boolean>(false);
  const [syncResultMsg, setSyncResultMsg] = useState<{ text: string; success: boolean } | null>(null);
  const [savedSettingsNotice, setSavedSettingsNotice] = useState<boolean>(false);

  useEffect(() => {
    if (savedSettingsNotice) {
      const timer = setTimeout(() => setSavedSettingsNotice(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [savedSettingsNotice]);

  if (!isOpen) return null;

  const handleWifiOnlyToggle = (val: boolean) => {
    setWifiOnly(val);
    localStorage.setItem('kbt_sync_wifi_only', String(val));
    setSavedSettingsNotice(true);
  };

  const handleCompressionToggle = (val: boolean) => {
    setCompressionEnabled(val);
    localStorage.setItem('kbt_sync_compression', String(val));
    setSavedSettingsNotice(true);
  };

  const handleFrequencyChange = (freq: 'immediate' | '15m' | 'manual') => {
    setSyncFrequency(freq);
    localStorage.setItem('kbt_sync_frequency', freq);
    setSavedSettingsNotice(true);
  };

  const triggerManualSync = async () => {
    if (!onManualSyncNow) return;
    setIsManualSyncing(true);
    setSyncResultMsg(null);
    try {
      const res = await onManualSyncNow();
      if (res.success) {
        setSyncResultMsg({
          text: `Successfully pushed ${res.count || recordingsCount} recordings to Firestore!`,
          success: true,
        });
      } else {
        setSyncResultMsg({
          text: res.message || 'Sync encountered an error',
          success: false,
        });
      }
    } catch (err: any) {
      setSyncResultMsg({
        text: err.message || 'Manual sync failed',
        success: false,
      });
    } finally {
      setIsManualSyncing(false);
    }
  };

  const handleClearLocalCache = () => {
    if (confirm('Clear local offline cache data and temporary simulation files? Remote Firestore data will remain untouched.')) {
      localStorage.removeItem('kbt_pending_offline_records');
      setSavedSettingsNotice(true);
    }
  };

  // Estimated data calculations
  const estimatedPerCallBytes = compressionEnabled ? 18 * 1024 : 140 * 1024; // 18KB vs 140KB
  const estimatedTotalSaved = Math.round((recordingsCount * estimatedPerCallBytes) / 1024);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-2xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-6 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-purple-600/30">
              <Settings className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-bold text-white">System Settings & Data Management</h3>
                <span className="px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-300 border border-purple-500/30 text-[10px] font-mono">
                  v2.4
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Configure real-time cloud persistence, cellular bandwidth caps, and data saver modes
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-xs">
          {savedSettingsNotice && (
            <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 flex items-center gap-2 animate-fadeIn">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
              <span>Settings updated and saved locally.</span>
            </div>
          )}

          {/* 🌟 1. GLOBAL CLOUD SYNC TOGGLE SECTION (PRIMARY) */}
          <div className={`p-5 rounded-2xl border transition-all ${
            cloudSyncEnabled
              ? 'bg-gradient-to-br from-purple-950/30 via-slate-900 to-indigo-950/20 border-purple-500/40 shadow-lg shadow-purple-950/20'
              : 'bg-slate-950/60 border-amber-500/30'
          }`}>
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1.5 flex-1">
                <div className="flex items-center gap-2">
                  {cloudSyncEnabled ? (
                    <Cloud className="w-5 h-5 text-purple-400 animate-pulse" />
                  ) : (
                    <CloudOff className="w-5 h-5 text-amber-400" />
                  )}
                  <h4 className="text-sm font-bold text-white">Global Cloud Sync</h4>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border ${
                      cloudSyncEnabled
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                        : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                    }`}
                  >
                    {cloudSyncEnabled ? 'ACTIVE (Real-Time)' : 'PAUSED (Data Saver)'}
                  </span>
                </div>
                <p className="text-slate-300 leading-relaxed text-[11px]">
                  Enables continuous, real-time Firestore synchronization for all intercepted call recordings, caller metadata,
                  tags, and legal audit certificates.
                </p>
                <p className="text-slate-400 text-[11px]">
                  {cloudSyncEnabled ? (
                    <span className="text-purple-300">
                      ✓ Real-time onSnapshot streaming active. Recordings sync across all connected devices instantly.
                    </span>
                  ) : (
                    <span className="text-amber-300">
                      ⚠ Network listeners disconnected. Recordings are saved locally in browser cache to preserve mobile data and bandwidth.
                    </span>
                  )}
                </p>
              </div>

              {/* Master Switch */}
              <div className="shrink-0 pt-1">
                <button
                  type="button"
                  onClick={() => onToggleCloudSync(!cloudSyncEnabled)}
                  className={`relative inline-flex h-7 w-14 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 focus:ring-offset-slate-900 ${
                    cloudSyncEnabled ? 'bg-purple-600' : 'bg-slate-800'
                  }`}
                  role="switch"
                  aria-checked={cloudSyncEnabled}
                >
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                      cloudSyncEnabled ? 'translate-x-7' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* Cloud Sync Diagnostic Details */}
            <div className="mt-4 pt-3 border-t border-slate-800/80 grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-[11px]">
              <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800">
                <span className="text-slate-500 block text-[10px]">Firestore Target</span>
                <span className="font-mono text-purple-300 font-semibold truncate block mt-0.5" title={databaseId}>
                  kbtcallrecorderm
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800">
                <span className="text-slate-500 block text-[10px]">Auth Context</span>
                <span className="font-semibold text-slate-200 block mt-0.5 truncate">
                  {user ? (user.displayName || user.email?.split('@')[0]) : 'Guest (Local Only)'}
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800">
                <span className="text-slate-500 block text-[10px]">Bandwidth Preserved</span>
                <span className="font-mono text-emerald-400 font-semibold block mt-0.5">
                  {!cloudSyncEnabled ? `~${estimatedTotalSaved} KB saved` : '0 KB (Streaming)'}
                </span>
              </div>
            </div>

            {/* On-Demand Manual Push Button when Sync is Paused */}
            {!cloudSyncEnabled && (
              <div className="mt-3.5 p-3 rounded-xl bg-slate-900/90 border border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <RefreshCw className={`w-4 h-4 text-purple-400 ${isManualSyncing ? 'animate-spin' : ''}`} />
                  <div>
                    <span className="font-semibold text-white text-xs block">Selective Manual Push</span>
                    <span className="text-[10px] text-slate-400">Push all {recordingsCount} recordings once without keeping background sync active</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={triggerManualSync}
                  disabled={isManualSyncing || !user}
                  className="px-3.5 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white text-xs font-bold transition-all shadow-md shadow-purple-600/30 flex items-center gap-1.5 active:scale-95"
                >
                  {isManualSyncing && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                  <span>{isManualSyncing ? 'Pushing...' : 'Sync Now'}</span>
                </button>
              </div>
            )}

            {syncResultMsg && (
              <div className={`mt-2 p-2.5 rounded-xl text-xs flex items-center gap-2 ${
                syncResultMsg.success ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-500/30' : 'bg-rose-950/60 text-rose-300 border border-rose-500/30'
              }`}>
                {syncResultMsg.success ? <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" /> : <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />}
                <span>{syncResultMsg.text}</span>
              </div>
            )}
          </div>

          {/* 📡 2. BANDWIDTH & DATA USAGE CONSTRAINTS */}
          <div className="p-5 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-2.5">
              <Wifi className="w-4 h-4 text-emerald-400" />
              <h4 className="text-sm font-bold text-white">Bandwidth & Metered Connection Rules</h4>
            </div>

            <div className="space-y-3">
              {/* Wi-Fi Only Switch */}
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-900/60 border border-slate-800/80">
                <div className="space-y-0.5">
                  <div className="font-semibold text-white text-xs">Sync Over Wi-Fi Only (Simulated)</div>
                  <div className="text-[11px] text-slate-400">
                    Automatically halts Firestore synchronization when device detects a metered cellular connection.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleWifiOnlyToggle(!wifiOnly)}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                    wifiOnly ? 'bg-emerald-600' : 'bg-slate-800'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                      wifiOnly ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* Payload Compression */}
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-900/60 border border-slate-800/80">
                <div className="space-y-0.5">
                  <div className="font-semibold text-white text-xs">Audio Manifest Metadata Compression</div>
                  <div className="text-[11px] text-slate-400">
                    Transmits lightweight binary references (~18 KB) instead of full uncompressed PCM waveforms (~140 KB).
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleCompressionToggle(!compressionEnabled)}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                    compressionEnabled ? 'bg-purple-600' : 'bg-slate-800'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                      compressionEnabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* Sync Frequency Choice */}
              <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800/80 space-y-2">
                <div className="font-semibold text-white text-xs">Sync Frequency Schedule</div>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'immediate', label: 'Real-Time', desc: 'Instant push' },
                    { id: '15m', label: 'Every 15m', desc: 'Batched save' },
                    { id: 'manual', label: 'Manual Only', desc: 'On-demand' },
                  ].map((freq) => (
                    <button
                      key={freq.id}
                      type="button"
                      onClick={() => handleFrequencyChange(freq.id as any)}
                      className={`p-2 rounded-xl text-left border transition-all ${
                        syncFrequency === freq.id
                          ? 'bg-purple-600/20 text-purple-200 border-purple-500 font-bold'
                          : 'bg-slate-950/70 text-slate-400 border-slate-800 hover:bg-slate-800'
                      }`}
                    >
                      <div className="text-xs">{freq.label}</div>
                      <div className="text-[9px] text-slate-500 font-normal">{freq.desc}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* 🗄️ 3. LOCAL CACHE & STORAGE PURGE */}
          <div className="p-5 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
              <div className="flex items-center gap-2">
                <HardDrive className="w-4 h-4 text-purple-400" />
                <h4 className="text-sm font-bold text-white">Local Cache & Device Storage</h4>
              </div>
              <span className="font-mono text-slate-400 text-[10px]">
                {recordingsCount} Calls in Memory
              </span>
            </div>

            <p className="text-[11px] text-slate-400">
              When Cloud Sync is paused, calls are preserved in IndexedDB / LocalStorage. You can clear temporary offline queues anytime.
            </p>

            <div className="flex items-center justify-between pt-1">
              <div className="text-[11px] text-slate-400">
                Offline Pending Queue: <strong className="text-white font-mono">0 pending calls</strong>
              </div>
              <button
                type="button"
                onClick={handleClearLocalCache}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-rose-500/20 hover:text-rose-300 text-slate-300 border border-slate-700/80 transition-colors text-xs flex items-center gap-1.5 font-medium"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear Offline Cache</span>
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-5 border-t border-slate-800 bg-slate-950/70 flex items-center justify-between">
          <div className="flex items-center gap-2 text-slate-500 text-[11px]">
            <Info className="w-3.5 h-3.5" />
            <span>Changes take effect immediately across all active simulator tabs</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs shadow-md shadow-purple-600/30 transition-all active:scale-95"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
