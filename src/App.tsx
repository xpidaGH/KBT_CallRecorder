import React, { useState, useEffect } from 'react';
import {
  PhoneCall,
  Radio,
  BookOpen,
  Download,
  Globe,
  Layers,
  Cpu,
  Trophy,
  Sliders,
  ShieldCheck,
  Smartphone,
  Sparkles,
  ExternalLink,
  Flame,
  Volume2,
  Mic,
  MapPin,
  MessageSquare,
  Compass,
  Settings,
  Palette
} from 'lucide-react';
import { KbtBrandLogo } from './components/KbtBrandLogo';
import { ThemeSettingsModal, UiThemeId } from './components/ThemeSettingsModal';
import { LiveCallSimulator, CallRecordItem } from './components/LiveCallSimulator';
import { AudioMatrixPlayer } from './components/AudioMatrixPlayer';
import { CodeStudioExplorer } from './components/CodeStudioExplorer';
import { MilestonesLab } from './components/MilestonesLab';
import { UserGuideModal } from './components/UserGuideModal';
import { InstallationModal } from './components/InstallationModal';
import { SettingsModal } from './components/SettingsModal';
import { UserAuthBar } from './components/UserAuthBar';
import { AudioTranscribeStudio } from './components/AudioTranscribeStudio';
import { MapsGroundingExplorer } from './components/MapsGroundingExplorer';
import { GeminiChatbot } from './components/GeminiChatbot';
import { AudioEditorDsp } from './components/AudioEditorDsp';
import { RecForgeRecorder } from './components/RecForgeRecorder';
import { USER_GUIDE_TRANSLATIONS } from './data/translations';
import { INITIAL_SEED_RECORDINGS } from './data/simulatorData';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { collection, doc, setDoc, getDocs, onSnapshot, deleteDoc } from 'firebase/firestore';
import type { User } from 'firebase/auth';

export default function App() {
  const [activeTab, setActiveTab] = useState<
    'simulator' | 'player' | 'dsp' | 'recforge' | 'transcribe' | 'maps' | 'chat' | 'architecture' | 'milestones'
  >('simulator');
  const [isUserGuideOpen, setIsUserGuideOpen] = useState<boolean>(false);
  const [isInstallModalOpen, setIsInstallModalOpen] = useState<boolean>(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState<boolean>(false);
  const [isThemeModalOpen, setIsThemeModalOpen] = useState<boolean>(false);
  const [selectedLanguage, setSelectedLanguage] = useState<string>('en');
  const [user, setUser] = useState<User | null>(null);

  // 5 Distinct UI Theme Variations State with localStorage persistence
  const [activeTheme, setActiveTheme] = useState<UiThemeId>(() => {
    const saved = localStorage.getItem('kbt_ui_theme');
    return (saved as UiThemeId) || 'dark';
  });

  // Ensure DOM attribute data-theme updates instantly
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', activeTheme);
    document.body.setAttribute('data-theme', activeTheme);
    localStorage.setItem('kbt_ui_theme', activeTheme);
  }, [activeTheme]);

  const handleSelectTheme = (newTheme: UiThemeId) => {
    setActiveTheme(newTheme);
    document.documentElement.setAttribute('data-theme', newTheme);
    document.body.setAttribute('data-theme', newTheme);
    localStorage.setItem('kbt_ui_theme', newTheme);
    setIsThemeModalOpen(false);
  };

  // Global Cloud Sync Toggle: Enable/Disable real-time Firestore synchronization to preserve data/bandwidth
  const [cloudSyncEnabled, setCloudSyncEnabled] = useState<boolean>(() => {
    const saved = localStorage.getItem('kbt_cloud_sync_enabled');
    return saved !== null ? saved === 'true' : true;
  });

  const handleToggleCloudSync = (enabled: boolean) => {
    setCloudSyncEnabled(enabled);
    localStorage.setItem('kbt_cloud_sync_enabled', String(enabled));
  };

  // Centralized initial seed recordings library (5 multi-platform recordings across PSTN & VoIP)
  const [recordings, setRecordings] = useState<CallRecordItem[]>(INITIAL_SEED_RECORDINGS);

  // Sync recordings with Firestore when user logs in AND Cloud Sync is enabled
  useEffect(() => {
    if (!user || !cloudSyncEnabled) return;
    const recordsPath = `users/${user.uid}/records`;

    const unsubscribe = onSnapshot(
      collection(db, 'users', user.uid, 'records'),
      (snapshot) => {
        const firestoreRecords: CallRecordItem[] = [];
        snapshot.forEach((docSnap) => {
          firestoreRecords.push(docSnap.data() as CallRecordItem);
        });
        if (firestoreRecords.length > 0) {
          setRecordings((prev) => {
            const combined = [...firestoreRecords];
            prev.forEach((p) => {
              if (!combined.some((c) => c.id === p.id)) {
                combined.push(p);
              }
            });
            return combined;
          });
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, recordsPath);
      }
    );

    return () => unsubscribe();
  }, [user, cloudSyncEnabled]);

  const handleCallSaved = async (newRecord: CallRecordItem) => {
    setRecordings((prev) => [newRecord, ...prev]);

    // Persist to Cloud Firestore if user is authenticated AND Cloud Sync is active
    if (user && cloudSyncEnabled) {
      const recordPath = `users/${user.uid}/records/${newRecord.id}`;
      try {
        await setDoc(doc(db, 'users', user.uid, 'records', newRecord.id), {
          ...newRecord,
          userId: user.uid,
          createdAt: new Date().toISOString()
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, recordPath);
      }
    } else {
      // Data Saver mode: Save to local offline queue in localStorage
      try {
        const pendingJson = localStorage.getItem('kbt_pending_offline_records') || '[]';
        const pending: CallRecordItem[] = JSON.parse(pendingJson);
        pending.unshift(newRecord);
        localStorage.setItem('kbt_pending_offline_records', JSON.stringify(pending.slice(0, 50)));
      } catch (e) {
        console.warn('Could not cache offline record in localStorage', e);
      }
    }
  };

  const handleUpdateRecordTags = async (recordId: string, tags: string[]) => {
    setRecordings((prev) =>
      prev.map((r) => (r.id === recordId ? { ...r, tags } : r))
    );

    if (user && cloudSyncEnabled) {
      const recordPath = `users/${user.uid}/records/${recordId}`;
      try {
        await setDoc(
          doc(db, 'users', user.uid, 'records', recordId),
          { tags, updatedAt: new Date().toISOString() },
          { merge: true }
        );
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, recordPath);
      }
    }
  };

  // Bulk and single deletion handler: removes from local React state and Cloud Firestore concurrently
  const handleDeleteRecords = async (recordIds: string[]) => {
    if (!recordIds || recordIds.length === 0) return;

    // 1. Immediately remove from local React state for instantaneous UI responsiveness
    setRecordings((prev) => prev.filter((r) => !recordIds.includes(r.id)));

    // 2. Clean up local offline pending queue in localStorage
    try {
      const pendingJson = localStorage.getItem('kbt_pending_offline_records');
      if (pendingJson) {
        const pending: CallRecordItem[] = JSON.parse(pendingJson);
        const filteredPending = pending.filter((r) => !recordIds.includes(r.id));
        localStorage.setItem('kbt_pending_offline_records', JSON.stringify(filteredPending));
      }
    } catch (e) {
      console.warn('Failed to update offline records cache:', e);
    }

    // 3. Concurrently delete documents from Cloud Firestore if user is authenticated
    if (user) {
      const deletePromises = recordIds.map(async (id) => {
        const recordPath = `users/${user.uid}/records/${id}`;
        try {
          await deleteDoc(doc(db, 'users', user.uid, 'records', id));
          return { id, success: true };
        } catch (error) {
          console.error(`Failed to delete record ${id} from Firestore:`, error);
          handleFirestoreError(error, OperationType.DELETE, recordPath);
          return { id, success: false, error };
        }
      });
      await Promise.allSettled(deletePromises);
    }
  };

  // Batch rename handler: updates callerName across local state, offline cache, and Cloud Firestore concurrently
  const handleBatchRenameRecords = async (updates: { id: string; callerName: string }[]) => {
    if (!updates || updates.length === 0) return;

    const updateMap = new Map<string, string>();
    updates.forEach((u) => {
      const sanitized = u.callerName.trim().slice(0, 120);
      if (sanitized) updateMap.set(u.id, sanitized);
    });
    if (updateMap.size === 0) return;

    // Preserve pre-rename snapshots so Firestore receives full valid document payloads if not yet synced
    const updatedRecordsSnapshot: CallRecordItem[] = [];
    setRecordings((prev) =>
      prev.map((r) => {
        const nextName = updateMap.get(r.id);
        if (!nextName) return r;
        const updatedRec = { ...r, callerName: nextName };
        updatedRecordsSnapshot.push(updatedRec);
        return updatedRec;
      })
    );

    // Update offline queue cache if present
    try {
      const pendingJson = localStorage.getItem('kbt_pending_offline_records');
      if (pendingJson) {
        const pending: CallRecordItem[] = JSON.parse(pendingJson);
        const nextPending = pending.map((r) => {
          const nextName = updateMap.get(r.id);
          return nextName ? { ...r, callerName: nextName } : r;
        });
        localStorage.setItem('kbt_pending_offline_records', JSON.stringify(nextPending));
      }
    } catch (e) {
      console.warn('Failed to update offline records cache after batch rename:', e);
    }

    // Persist renamed records concurrently to Cloud Firestore if authenticated and Cloud Sync is active
    if (user && cloudSyncEnabled) {
      const targets = updatedRecordsSnapshot.length > 0
        ? updatedRecordsSnapshot
        : Array.from(updateMap.entries()).map(([id, callerName]) => ({ id, callerName }));

      const renamePromises = targets.map(async (item) => {
        const recordPath = `users/${user.uid}/records/${item.id}`;
        try {
          await setDoc(
            doc(db, 'users', user.uid, 'records', item.id),
            {
              ...item,
              userId: user.uid,
              updatedAt: new Date().toISOString(),
            },
            { merge: true }
          );
          return { id: item.id, success: true };
        } catch (error) {
          console.error(`Failed to rename record ${item.id} in Firestore:`, error);
          handleFirestoreError(error, OperationType.WRITE, recordPath);
          return { id: item.id, success: false, error };
        }
      });
      await Promise.allSettled(renamePromises);
    }
  };

  // Selective manual push of all local recordings on demand without continuous streaming
  const handleManualSyncNow = async () => {
    if (!user) return { success: false, message: 'Please sign in with Google first to sync recordings.' };
    let syncedCount = 0;
    try {
      for (const rec of recordings) {
        const recordPath = `users/${user.uid}/records/${rec.id}`;
        await setDoc(
          doc(db, 'users', user.uid, 'records', rec.id),
          {
            ...rec,
            userId: user.uid,
            syncedAt: new Date().toISOString()
          },
          { merge: true }
        );
        syncedCount++;
      }
      localStorage.removeItem('kbt_pending_offline_records');
      return { success: true, count: syncedCount };
    } catch (err: any) {
      handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/records`);
      return { success: false, message: err.message || 'Manual sync failed' };
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col selection:bg-purple-600 selection:text-white">
      {/* Top Glass Navbar */}
      <header className="sticky top-0 z-40 bg-slate-900/80 backdrop-blur-md border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Logo & Branding */}
          <div className="flex items-center gap-3">
            <div className="relative">
              <KbtBrandLogo variant="web-header" interactive={true} />
              <span className="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-emerald-500 rounded-full border-2 border-slate-900" title="KBT Core Engine Online" />
            </div>

            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-black tracking-tight text-white">
                  KBT_CallRecorder
                </h1>
                <span className="px-2 py-0.5 rounded-full bg-pink-500/10 text-pink-400 border border-pink-500/30 text-[10px] font-extrabold uppercase tracking-wider">
                  Cube ACR Capstone
                </span>
              </div>
              <p className="text-[11px] text-slate-400 hidden sm:block">
                Multi-Platform Cellular & VoIP Recording Architecture • 22 Polyglot Stacks • Firebase & Gemini
              </p>
            </div>
          </div>

          {/* User Auth, Language & Action Buttons */}
          <div className="flex items-center gap-2.5">
            {/* Firebase Auth Google Sign In Bar */}
            <UserAuthBar onUserChanged={(u) => setUser(u)} cloudSyncEnabled={cloudSyncEnabled} />

            {/* Theme Settings Button */}
            <button
              onClick={() => setIsThemeModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-purple-300 text-xs font-bold border border-purple-500/30 active:scale-95 transition-all shadow-sm"
              title="Open Theme Settings to choose from 5 UI theme variations"
            >
              <Palette className="w-3.5 h-3.5 text-pink-400" />
              <span className="hidden sm:inline">Theme</span>
              <span className="px-1.5 py-0.2 rounded bg-purple-500/20 text-purple-300 text-[10px] font-mono capitalize">
                {activeTheme}
              </span>
            </button>

            {/* Global Settings & Cloud Sync Control Button */}
            <button
              onClick={() => setIsSettingsModalOpen(true)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all active:scale-95 ${
                cloudSyncEnabled
                  ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
                  : 'bg-amber-950/60 hover:bg-amber-900/60 text-amber-300 border-amber-500/50 shadow-sm shadow-amber-950/30'
              }`}
              title="Open System Settings & Cloud Sync Controls"
            >
              <Settings className={`w-3.5 h-3.5 ${cloudSyncEnabled ? 'text-purple-400' : 'text-amber-400'}`} />
              <span className="hidden md:inline">Settings</span>
              <span
                className={`w-2 h-2 rounded-full ${
                  cloudSyncEnabled ? 'bg-emerald-400' : 'bg-amber-400 animate-pulse'
                }`}
                title={cloudSyncEnabled ? 'Cloud Sync: Active' : 'Cloud Sync: Paused (Data Saver)'}
              />
            </button>

            {/* 22-Language Selector Dropdown */}
            <div className="relative hidden xl:flex items-center">
              <Globe className="w-3.5 h-3.5 text-purple-400 absolute left-2.5 pointer-events-none" />
              <select
                value={selectedLanguage}
                onChange={(e) => setSelectedLanguage(e.target.value)}
                className="pl-8 pr-7 py-1.5 bg-slate-800/90 hover:bg-slate-800 text-slate-200 text-xs font-semibold rounded-xl border border-purple-500/30 focus:outline-none focus:ring-1 focus:ring-purple-500 transition-all cursor-pointer"
                title="Select international language"
              >
                {Object.values(USER_GUIDE_TRANSLATIONS).map((tr) => (
                  <option key={tr.code} value={tr.code}>
                    {tr.nativeName} ({tr.code.toUpperCase()})
                  </option>
                ))}
              </select>
            </div>

            {/* User Guide Button */}
            <button
              onClick={() => setIsUserGuideOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-bold shadow-md shadow-purple-600/30 active:scale-95 transition-all"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">User Guide</span>
              <span className="px-1.5 py-0.2 bg-white/20 rounded-md text-[9px] font-mono">22</span>
            </button>

            {/* Install Native App Button */}
            <button
              onClick={() => setIsInstallModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-400 hover:text-emerald-300 text-xs font-bold border border-emerald-500/30 active:scale-95 transition-all"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Install App</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Tab Navigation Subbar */}
      <div className="bg-slate-900 border-b border-slate-800 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto flex items-center gap-1.5 sm:gap-2 overflow-x-auto py-2.5">
          {[
            { id: 'simulator', label: 'Cube ACR Mobile Simulator', icon: Smartphone, badge: 'Live Demo' },
            { id: 'player', label: 'Web Audio Matrix & Vault', icon: Sliders, badge: `${recordings.length} Calls` },
            { id: 'dsp', label: 'Audio Editor DSP', icon: Sparkles, badge: '-3dB Norm & DSP' },
            { id: 'recforge', label: 'RecForge II Field Deck', icon: Compass, badge: 'GPS Geo' },
            { id: 'transcribe', label: 'Audio Transcribe', icon: Mic, badge: 'gemini-3.5' },
            { id: 'maps', label: 'Maps Grounding', icon: MapPin, badge: 'googleMaps' },
            { id: 'chat', label: 'Gemini Chatbot', icon: MessageSquare, badge: 'Multi-Turn' },
            { id: 'architecture', label: '22-Language Matrix', icon: Cpu, badge: '4 Layers' },
            { id: 'milestones', label: 'Milestones Lab', icon: Trophy, badge: 'M1-M3' },
          ].map((tab) => {
            const Icon = tab.icon;
            const isSel = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-2 whitespace-nowrap transition-all border ${
                  isSel
                    ? 'bg-purple-600 text-white border-purple-500 shadow-md shadow-purple-600/30'
                    : 'bg-slate-950/40 text-slate-400 border-slate-800/80 hover:bg-slate-800 hover:text-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                  isSel ? 'bg-black/30 text-white' : 'bg-slate-800 text-purple-300'
                }`}>
                  {tab.badge}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Dynamic Content Views */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-8">
        {/* VIEW 1: Cube ACR Live Mobile Simulator */}
        {activeTab === 'simulator' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 p-5 rounded-2xl bg-gradient-to-r from-pink-950/30 via-purple-950/20 to-slate-900 border border-pink-500/20">
              <div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-pink-500 animate-ping" />
                  <h2 className="text-lg font-bold text-white">
                    Cube ACR & Talker ACR Mobile Ingestion Simulator
                  </h2>
                </div>
                <p className="text-xs text-slate-300 mt-1 max-w-2xl">
                  Test live cellular call interception alongside VoIP apps (WhatsApp, Telegram, Skype, WeChat).
                  Includes the floating draggable overlay widget, real-time 1400Hz intermittent compliance tone injection, and dual-channel oscilloscope.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsUserGuideOpen(true)}
                  className="px-3 py-1.5 rounded-xl bg-purple-500/20 text-purple-300 hover:bg-purple-500/30 border border-purple-500/40 text-xs font-semibold transition-colors flex items-center gap-1.5"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>How Ingestion Works</span>
                </button>
              </div>
            </div>

            <LiveCallSimulator onCallSaved={handleCallSaved} cloudSyncEnabled={cloudSyncEnabled} />
          </div>
        )}

        {/* VIEW 2: Web Audio Matrix & Playback Deck */}
        {activeTab === 'player' && (
          <div className="space-y-6">
            <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <Sliders className="w-5 h-5 text-purple-400" />
                  <span>Post-Call Web Audio Channel Isolation Matrix</span>
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  Dynamically split and isolate the Left (Local Caller) or Right (Remote Participant) stereo audio channel in real-time.
                </p>
              </div>
              <div className="text-xs text-emerald-400 font-mono bg-emerald-500/10 px-3 py-1.5 rounded-xl border border-emerald-500/30">
                Web Audio API v2 • PCM_I16 48,000Hz
              </div>
            </div>

            <AudioMatrixPlayer
              records={recordings}
              onUpdateRecordTags={handleUpdateRecordTags}
              onDeleteRecords={handleDeleteRecords}
              onBatchRenameRecords={handleBatchRenameRecords}
              onSaveTrimmedClip={handleCallSaved}
              cloudSyncEnabled={cloudSyncEnabled}
              onOpenSettings={() => setIsSettingsModalOpen(true)}
            />
          </div>
        )}

        {/* VIEW 3: Audio Editor DSP (Background Noise Removal via Spectral Subtraction & -3dB Normalization) */}
        {activeTab === 'dsp' && (
          <div className="space-y-6">
            <AudioEditorDsp records={recordings} />
          </div>
        )}

        {/* VIEW 4: RecForge II Field Deck (Geolocation & Pro Dictation) */}
        {activeTab === 'recforge' && (
          <div className="space-y-6">
            <RecForgeRecorder onRecordingSaved={handleCallSaved} />
          </div>
        )}

        {/* VIEW 5: Audio Transcribe Studio (gemini-3.5-transcribe) */}
        {activeTab === 'transcribe' && (
          <div className="space-y-6">
            <AudioTranscribeStudio />
          </div>
        )}

        {/* VIEW 4: Google Maps Grounding Explorer (googleMaps) */}
        {activeTab === 'maps' && (
          <div className="space-y-6">
            <MapsGroundingExplorer />
          </div>
        )}

        {/* VIEW 5: Gemini Multi-Turn Chatbot */}
        {activeTab === 'chat' && (
          <div className="space-y-6">
            <GeminiChatbot />
          </div>
        )}

        {/* VIEW 6: 22-Language Polyglot Matrix Explorer */}
        {activeTab === 'architecture' && (
          <div className="space-y-6">
            <CodeStudioExplorer />
          </div>
        )}

        {/* VIEW 7: Capstone Milestones Lab */}
        {activeTab === 'milestones' && (
          <div className="space-y-6">
            <MilestonesLab />
          </div>
        )}
      </main>

      {/* Global Footer */}
      <footer className="mt-auto border-t border-slate-800/80 bg-slate-900/60 py-6 px-4 text-center text-xs text-slate-400">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald-400" />
            <span className="font-semibold text-slate-300">KBT_CallRecorder</span>
            <span>• Research Capstone Architecture (Cube ACR Inspired)</span>
          </div>
          <div className="flex items-center gap-4 text-[11px] text-slate-400">
            <span>Firebase Auth & Firestore</span>
            <span>Gemini Transcribe & Maps Grounding</span>
            <button
              onClick={() => setIsUserGuideOpen(true)}
              className="text-purple-400 hover:text-purple-300 transition-colors font-medium underline"
            >
              Multilingual User Guide (TTS)
            </button>
            <button
              onClick={() => setIsInstallModalOpen(true)}
              className="text-emerald-400 hover:text-emerald-300 transition-colors font-medium underline"
            >
              Native Device Installers
            </button>
          </div>
        </div>
      </footer>

      {/* Multilingual User Guide Modal with Native TTS */}
      <UserGuideModal
        isOpen={isUserGuideOpen}
        onClose={() => setIsUserGuideOpen(false)}
        initialLang={selectedLanguage}
      />

      {/* Native Installation & Deployment Modal */}
      <InstallationModal
        isOpen={isInstallModalOpen}
        onClose={() => setIsInstallModalOpen(false)}
      />

      {/* System Settings & Cloud Sync Management Modal */}
      <SettingsModal
        isOpen={isSettingsModalOpen}
        onClose={() => setIsSettingsModalOpen(false)}
        cloudSyncEnabled={cloudSyncEnabled}
        onToggleCloudSync={handleToggleCloudSync}
        user={user}
        recordingsCount={recordings.length}
        onManualSyncNow={handleManualSyncNow}
      />

      {/* 5 Distinct UI Theme Variations Modal */}
      <ThemeSettingsModal
        isOpen={isThemeModalOpen}
        activeTheme={activeTheme}
        onSelectTheme={handleSelectTheme}
        onClose={() => setIsThemeModalOpen(false)}
      />
    </div>
  );
}

