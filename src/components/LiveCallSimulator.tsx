import React, { useState, useEffect, useRef } from 'react';
import {
  Phone,
  PhoneCall,
  PhoneOff,
  PhoneIncoming,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Bell,
  ShieldCheck,
  ShieldAlert,
  Radio,
  Sparkles,
  Layers,
  Activity,
  Play,
  RotateCcw,
  CheckCircle2,
  Clock,
  ExternalLink,
  MessageSquare,
  Smartphone,
  Calendar,
  CalendarClock,
  Plus,
  Trash2,
  UserPlus,
  Zap,
  ChevronDown,
  ChevronUp,
  Sliders,
  Check,
  AlertCircle,
  Tag,
  Cloud,
  CloudOff
} from 'lucide-react';
import { audioEngine } from '../utils/audioEngine';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { collection, doc, setDoc, deleteDoc, onSnapshot } from 'firebase/firestore';
import { renderAppTypeIcon } from '../data/brandIcons';
import { PRESET_CALL_TAGS, getTagBadgeStyle } from '../data/simulatorData';
import { KbtBrandLogo } from './KbtBrandLogo';

export interface CallRecordItem {
  id: string;
  callerName: string;
  callerNumber: string;
  appType: 'cellular' | 'whatsapp' | 'telegram' | 'skype' | 'wechat';
  durationSeconds: number;
  timestamp: string;
  complianceMode: '1400hz' | 'verbal' | 'none';
  beepsInjected: number;
  sha256Checksum: string;
  audioUrl?: string;
  transcript: { speaker: string; text: string; time: string }[];
  geolocation?: {
    latitude: number;
    longitude: number;
    region?: string;
    regionName?: string;
    altitude?: number;
    accuracy?: number;
  };
  audioFormat?: 'wav' | 'mp3' | 'opus';
  encryptionStatus?: 'aes256' | 'unencrypted' | 'zkp_vault';
  callDirection?: 'incoming' | 'outgoing';
  tags?: string[];
}

export interface ScheduledFakeCall {
  id: string;
  contactName: string;
  contactNumber: string;
  avatar: string;
  appType: 'cellular' | 'whatsapp' | 'telegram' | 'skype' | 'wechat';
  tag: string;
  tags?: string[];
  scheduledAt: number;
  delaySeconds: number;
  autoAnswer: boolean;
  status: 'pending' | 'ringing' | 'completed' | 'cancelled';
  scenarioScript?: string;
  createdAt: string;
  userId?: string;
}

interface LiveCallSimulatorProps {
  onCallSaved: (record: CallRecordItem) => void;
  cloudSyncEnabled?: boolean;
}

export const LiveCallSimulator: React.FC<LiveCallSimulatorProps> = ({ onCallSaved, cloudSyncEnabled = true }) => {
  // Call States: 'idle' | 'calling' | 'ringing' | 'active' | 'ended'
  const [callState, setCallState] = useState<'idle' | 'calling' | 'ringing' | 'active' | 'ended'>('idle');
  const [appType, setAppType] = useState<'cellular' | 'whatsapp' | 'telegram' | 'skype' | 'wechat'>('whatsapp');
  const [callDuration, setCallDuration] = useState<number>(0);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [useRealMic, setUseRealMic] = useState<boolean>(false);

  // Compliance Settings
  const [complianceMode, setComplianceMode] = useState<'1400hz' | 'verbal' | 'none'>('1400hz');
  const [strictFailClosed, setStrictFailClosed] = useState<boolean>(true);
  const [beepLog, setBeepLog] = useState<string[]>([]);
  const [isRecording, setIsRecording] = useState<boolean>(true);
  const [isCubeWidgetDocked, setIsCubeWidgetDocked] = useState<boolean>(false);
  const [taggedMoments, setTaggedMoments] = useState<number[]>([]);

  // Call Categorization & Tagging State (Multi-Select)
  const [selectedTags, setSelectedTags] = useState<string[]>(['Work', 'Urgent']);
  const [newTagInput, setNewTagInput] = useState<string>('');
  const [isTagDropdownOpen, setIsTagDropdownOpen] = useState<boolean>(false);

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleAddCustomTag = () => {
    const trimmed = newTagInput.trim();
    if (trimmed && !selectedTags.includes(trimmed)) {
      setSelectedTags((prev) => [...prev, trimmed]);
      setNewTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setSelectedTags((prev) => prev.filter((t) => t !== tagToRemove));
  };

  // Canvas ref for dual-channel oscilloscope
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const autoAnswerTimeoutRef = useRef<number | null>(null);
  interface CallerInfo {
    name: string;
    number: string;
    avatar: string;
    tag: string;
    scenario?: string;
    appType?: 'cellular' | 'whatsapp' | 'telegram' | 'skype' | 'wechat';
  }

  // Target Caller Info based on active platform
  const callers: Record<'cellular' | 'whatsapp' | 'telegram' | 'skype' | 'wechat', CallerInfo> = {
    cellular: { name: 'Dr. Marcus Vance', number: '+1 (415) 890-2194', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80', tag: 'Carrier PSTN', scenario: 'Standard Carrier Telephony compliance conversation' },
    whatsapp: { name: 'Elena Rostova (WhatsApp)', number: '+44 7700 900341', avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80', tag: 'WhatsApp VoIP', scenario: 'VoIP accessibility verification & 1400Hz wiretap tone testing' },
    telegram: { name: 'Siddharth Patel (Telegram)', number: '@spatel_lead', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80', tag: 'Telegram VoIP', scenario: 'Telegram encrypted call loopback verification' },
    skype: { name: 'Sofia Rodriguez (Skype)', number: 'live:sofia_global', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80', tag: 'Skype Audio', scenario: 'Cross-platform conference bridge evaluation' },
    wechat: { name: 'Chen Wei (WeChat)', number: 'wxid_89849204', avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80', tag: 'WeChat Voice', scenario: 'International voice packet latency check' },
  };

  // Active caller override when an incoming scheduled fake call rings
  const [activeCallerOverride, setActiveCallerOverride] = useState<CallerInfo | null>(null);

  const displayCaller: CallerInfo = activeCallerOverride || callers[appType];

  // Scheduled Fake Calls Queue
  const [scheduledCalls, setScheduledCalls] = useState<ScheduledFakeCall[]>(() => {
    try {
      const stored = localStorage.getItem('kbt_scheduled_calls');
      if (stored) {
        const parsed: ScheduledFakeCall[] = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.filter((c) => c.status === 'pending');
        }
      }
    } catch {
      /* ignore */
    }
    // Default seed scheduled call (rings in 25 seconds for immediate test demo)
    return [
      {
        id: 'SCHED-DEMO-01',
        contactName: 'Elena Rostova (WhatsApp)',
        contactNumber: '+44 7700 900341',
        avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
        appType: 'whatsapp',
        tag: 'WhatsApp VoIP',
        scheduledAt: Date.now() + 25000,
        delaySeconds: 25,
        autoAnswer: false,
        status: 'pending',
        scenarioScript: 'VoIP accessibility verification & 1400Hz wiretap tone testing',
        createdAt: new Date().toISOString()
      }
    ];
  });

  // Current epoch time in ms for live countdowns
  const [nowMs, setNowMs] = useState<number>(Date.now());

  // Scheduler Form Drawer/Modal State
  const [isSchedulingModalOpen, setIsSchedulingModalOpen] = useState<boolean>(false);
  const [schedContactPreset, setSchedContactPreset] = useState<string>('whatsapp');
  const [schedCustomName, setSchedCustomName] = useState<string>('');
  const [schedCustomNumber, setSchedCustomNumber] = useState<string>('');
  const [schedCustomAppType, setSchedCustomAppType] = useState<'cellular' | 'whatsapp' | 'telegram' | 'skype' | 'wechat'>('whatsapp');
  const [schedCustomAvatar, setSchedCustomAvatar] = useState<string>('https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80');
  const [schedDelaySeconds, setSchedDelaySeconds] = useState<number>(15);
  const [schedAutoAnswer, setSchedAutoAnswer] = useState<boolean>(false);
  const [schedScenario, setSchedScenario] = useState<string>('VoIP Accessibility & AAudio buffer stress test');

  // Timer loop for second-by-second countdown
  useEffect(() => {
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Sync scheduled calls with Firestore when user is authenticated
  useEffect(() => {
    const unsubscribeAuth = auth.onAuthStateChanged((user) => {
      if (user) {
        const schedPath = `users/${user.uid}/scheduled_calls`;
        const unsubSnapshot = onSnapshot(
          collection(db, 'users', user.uid, 'scheduled_calls'),
          (snapshot) => {
            const firestoreList: ScheduledFakeCall[] = [];
            snapshot.forEach((docSnap) => {
              const item = docSnap.data() as ScheduledFakeCall;
              if (item.status === 'pending') {
                firestoreList.push(item);
              }
            });
            if (firestoreList.length > 0) {
              setScheduledCalls((prev) => {
                const combined = [...firestoreList];
                prev.forEach((p) => {
                  if (!combined.some((c) => c.id === p.id)) {
                    combined.push(p);
                  }
                });
                return combined;
              });
            }
          },
          (err) => {
            handleFirestoreError(err, OperationType.GET, schedPath);
          }
        );
        return () => unsubSnapshot();
      }
    });
    return () => unsubscribeAuth();
  }, []);

  // Trigger fake incoming call when scheduled timer fires
  useEffect(() => {
    if (callState === 'active' || callState === 'calling' || callState === 'ringing') {
      return;
    }

    const dueCall = scheduledCalls.find((c) => c.status === 'pending' && c.scheduledAt <= nowMs);
    if (dueCall) {
      triggerIncomingCall(dueCall);
    }
  }, [nowMs, scheduledCalls, callState]);

  // Call timer effect
  useEffect(() => {
    if (callState === 'active') {
      timerRef.current = window.setInterval(() => {
        setCallDuration((prev) => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [callState]);

  // Real-time oscilloscope loop
  useEffect(() => {
    if (callState !== 'active') return;

    const render = () => {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const width = canvas.width;
          const height = canvas.height;
          ctx.clearRect(0, 0, width, height);

          // Grid lines
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
          ctx.lineWidth = 1;
          for (let x = 0; x < width; x += 30) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, height);
            ctx.stroke();
          }

          // Fetch dual-channel time-domain data
          const { local, remote } = audioEngine.getWaveformData();

          // Render Channel 0 (Local Caller - Left Channel) in Neon Cyan
          ctx.strokeStyle = '#06b6d4';
          ctx.lineWidth = 2;
          ctx.beginPath();
          const sliceWidthLocal = width / local.length;
          let x = 0;
          for (let i = 0; i < local.length; i++) {
            const v = local[i] / 128.0;
            const y = (v * (height / 2)) * 0.7 + (height / 4);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
            x += sliceWidthLocal;
          }
          ctx.stroke();

          // Render Channel 1 (Remote Caller - Right Channel) in Neon Pink
          ctx.strokeStyle = '#ec4899';
          ctx.lineWidth = 2;
          ctx.beginPath();
          const sliceWidthRemote = width / remote.length;
          x = 0;
          for (let i = 0; i < remote.length; i++) {
            const v = remote[i] / 128.0;
            const y = (v * (height / 2)) * 0.7 + (3 * height / 4) - 20;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
            x += sliceWidthRemote;
          }
          ctx.stroke();
        }
      }
      animationFrameRef.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    };
  }, [callState]);

  // Initiate an incoming scheduled call ringing cycle
  const triggerIncomingCall = (call: ScheduledFakeCall) => {
    if (callState === 'active' || callState === 'calling') {
      return;
    }

    setAppType(call.appType);
    if (call.tags && call.tags.length > 0) {
      setSelectedTags(call.tags);
    }
    setActiveCallerOverride({
      name: call.contactName,
      number: call.contactNumber,
      avatar: call.avatar,
      tag: call.tag,
      appType: call.appType,
      scenario: call.scenarioScript
    });

    // Mark as ringing
    setScheduledCalls((prev) =>
      prev.map((c) => (c.id === call.id ? { ...c, status: 'ringing' } : c))
    );

    setCallState('ringing');
    audioEngine.startRinging(call.appType);

    const nowStr = new Date().toLocaleTimeString();
    setBeepLog((prev) => [
      `${nowStr} - Inbound call ringing from ${call.contactName} (${call.tag})`,
      ...prev.slice(0, 8)
    ]);

    // If auto-answer configured, pick up after 7 seconds
    if (call.autoAnswer) {
      if (autoAnswerTimeoutRef.current) clearTimeout(autoAnswerTimeoutRef.current);
      autoAnswerTimeoutRef.current = window.setTimeout(() => {
        handleAcceptIncomingCall();
      }, 7000);
    }
  };

  // Accept incoming call from phone UI
  const handleAcceptIncomingCall = () => {
    if (autoAnswerTimeoutRef.current) {
      clearTimeout(autoAnswerTimeoutRef.current);
      autoAnswerTimeoutRef.current = null;
    }

    audioEngine.stopRinging();
    setCallState('active');
    setCallDuration(0);
    setIsRecording(true);
    setBeepLog([]);
    setTaggedMoments([]);

    const callerToUse = displayCaller;

    audioEngine.startCallSimulation({
      callType: appType,
      enable1400HzBeep: complianceMode === '1400hz',
      useRealMic,
      onBeepInjected: () => {
        const nowStr = new Date().toLocaleTimeString();
        setBeepLog((prev) => [`${nowStr} - Injected 1400Hz Dual-Party Tone (250ms)`, ...prev.slice(0, 8)]);
      }
    });

    if (complianceMode === 'verbal') {
      audioEngine.playVerbalDisclosure();
      setBeepLog((prev) => [`${new Date().toLocaleTimeString()} - Played Verbal Disclosure Notice`, ...prev]);
    } else if (complianceMode === 'none' && strictFailClosed) {
      audioEngine.triggerFailClosedPurge();
      setBeepLog((prev) => [`FAIL-CLOSED: Buffer wiped because compliance tone was missing in strict mode!`, ...prev]);
    }

    // Mark scheduled call as completed
    setScheduledCalls((prev) =>
      prev.map((c) => (c.status === 'ringing' ? { ...c, status: 'completed' } : c))
    );

    const nowStr = new Date().toLocaleTimeString();
    setBeepLog((prev) => [`${nowStr} - Inbound call answered from ${callerToUse.name}`, ...prev]);
  };

  // Decline incoming call from phone UI
  const handleDeclineIncomingCall = () => {
    if (autoAnswerTimeoutRef.current) {
      clearTimeout(autoAnswerTimeoutRef.current);
      autoAnswerTimeoutRef.current = null;
    }

    audioEngine.stopRinging();
    const callerToUse = displayCaller;
    setCallState('idle');

    // Mark ringing scheduled call as cancelled
    setScheduledCalls((prev) =>
      prev.map((c) => (c.status === 'ringing' ? { ...c, status: 'cancelled' } : c))
    );

    const nowStr = new Date().toLocaleTimeString();
    setBeepLog((prev) => [`${nowStr} - Inbound call from ${callerToUse.name} declined`, ...prev]);
    setActiveCallerOverride(null);
  };

  // Outgoing manual simulation
  const handleStartCall = () => {
    setActiveCallerOverride(null);
    setCallState('calling');
    setCallDuration(0);
    setBeepLog([]);
    setTaggedMoments([]);

    // Simulate dialing cadence, then answer
    setTimeout(() => {
      setCallState('active');
      setIsRecording(true);

      audioEngine.startCallSimulation({
        callType: appType,
        enable1400HzBeep: complianceMode === '1400hz',
        useRealMic,
        onBeepInjected: () => {
          const nowStr = new Date().toLocaleTimeString();
          setBeepLog((prev) => [`${nowStr} - Injected 1400Hz Dual-Party Tone (250ms)`, ...prev.slice(0, 8)]);
        }
      });

      if (complianceMode === 'verbal') {
        audioEngine.playVerbalDisclosure();
        setBeepLog((prev) => [`${new Date().toLocaleTimeString()} - Played Verbal Disclosure Notice`, ...prev]);
      } else if (complianceMode === 'none' && strictFailClosed) {
        audioEngine.triggerFailClosedPurge();
        setBeepLog((prev) => [`FAIL-CLOSED: Buffer wiped because compliance tone was missing in strict mode!`, ...prev]);
      }
    }, 1500);
  };

  const handleEndCall = () => {
    audioEngine.stopCallSimulation();
    audioEngine.stopRinging();
    if (autoAnswerTimeoutRef.current) {
      clearTimeout(autoAnswerTimeoutRef.current);
      autoAnswerTimeoutRef.current = null;
    }
    setCallState('ended');

    const callerToSave = displayCaller;

    // Create CallRecordItem
    const savedRecord: CallRecordItem = {
      id: `CALL-${Date.now().toString(36).toUpperCase()}`,
      callerName: callerToSave.name,
      callerNumber: callerToSave.number,
      appType,
      durationSeconds: Math.max(1, callDuration),
      timestamp: new Date().toLocaleString(),
      complianceMode,
      beepsInjected: beepLog.length,
      sha256Checksum: Array.from({ length: 64 }, () => Math.floor(Math.random() * 16).toString(16)).join(''),
      tags: selectedTags.length > 0 ? [...selectedTags] : ['Work'],
      transcript: [
        { speaker: 'Local Caller', text: complianceMode === 'verbal' ? 'Notice: This call is recorded for quality and compliance.' : 'Hello, thanks for taking the call!', time: '00:01' },
        { speaker: 'Remote Caller', text: callerToSave.scenario || 'Hi! Yes, I agree and can hear you loud and clear.', time: '00:04' },
        { speaker: 'Local Caller', text: 'Great, reviewing the capstone architecture for KBT CallRecorder.', time: '00:08' },
        { speaker: 'Remote Caller', text: 'The 1400Hz beep tone cadence is working perfectly.', time: '00:15' }
      ],
      audioFormat: appType === 'cellular' ? 'wav' : 'opus',
      encryptionStatus: 'aes256',
      geolocation: {
        latitude: 37.774929,
        longitude: -122.419416,
        region: 'San Francisco, CA (Cellular Tower Fix)',
        accuracy: 4.5
      }
    };

    onCallSaved(savedRecord);
    setActiveCallerOverride(null);
  };

  // Immediate manual trigger for any pending call
  const handleTriggerNow = (id: string) => {
    const target = scheduledCalls.find((c) => c.id === id);
    if (!target) return;
    triggerIncomingCall(target);
  };

  // Cancel scheduled call
  const handleCancelScheduledCall = async (id: string) => {
    setScheduledCalls((prev) => prev.filter((c) => c.id !== id));
    try {
      const remaining = scheduledCalls.filter((c) => c.id !== id);
      localStorage.setItem('kbt_scheduled_calls', JSON.stringify(remaining));
    } catch {
      /* ignore */
    }

    if (auth.currentUser) {
      const path = `users/${auth.currentUser.uid}/scheduled_calls/${id}`;
      try {
        await deleteDoc(doc(db, 'users', auth.currentUser.uid, 'scheduled_calls', id));
      } catch (err) {
        console.warn('Error deleting scheduled call from Firestore:', err);
      }
    }
  };

  // Add a newly scheduled call
  const handleCreateScheduledCall = async () => {
    let contactInfo: { name: string; number: string; avatar: string; tag: string; appType: typeof appType };

    if (schedContactPreset === 'custom') {
      const name = schedCustomName.trim() || 'Chief Legal Counsel';
      const number = schedCustomNumber.trim() || '+1 (555) 019-2834';
      contactInfo = {
        name,
        number,
        avatar: schedCustomAvatar,
        tag: `${schedCustomAppType.toUpperCase()} VoIP/PSTN`,
        appType: schedCustomAppType
      };
    } else {
      const presetKey = schedContactPreset as keyof typeof callers;
      const preset = callers[presetKey] || callers.whatsapp;
      contactInfo = {
        name: preset.name,
        number: preset.number,
        avatar: preset.avatar,
        tag: preset.tag,
        appType: presetKey
      };
    }

    const newCall: ScheduledFakeCall = {
      id: `SCHED-${Date.now().toString(36).toUpperCase()}`,
      contactName: contactInfo.name,
      contactNumber: contactInfo.number,
      avatar: contactInfo.avatar,
      appType: contactInfo.appType,
      tag: contactInfo.tag,
      tags: selectedTags.length > 0 ? [...selectedTags] : ['Work'],
      scheduledAt: Date.now() + schedDelaySeconds * 1000,
      delaySeconds: schedDelaySeconds,
      autoAnswer: schedAutoAnswer,
      status: 'pending',
      scenarioScript: schedScenario,
      createdAt: new Date().toISOString()
    };

    setScheduledCalls((prev) => [newCall, ...prev]);
    try {
      localStorage.setItem('kbt_scheduled_calls', JSON.stringify([newCall, ...scheduledCalls]));
    } catch {
      /* ignore */
    }

    if (auth.currentUser) {
      const path = `users/${auth.currentUser.uid}/scheduled_calls/${newCall.id}`;
      try {
        await setDoc(doc(db, 'users', auth.currentUser.uid, 'scheduled_calls', newCall.id), {
          ...newCall,
          userId: auth.currentUser.uid
        });
      } catch (err) {
        console.warn('Error persisting scheduled call to Firestore:', err);
      }
    }

    setIsSchedulingModalOpen(false);
  };

  const handleManualBeep = () => {
    audioEngine.inject1400HzBeep();
    const nowStr = new Date().toLocaleTimeString();
    setBeepLog((prev) => [`${nowStr} - Manual 1400Hz Beep Test Injected`, ...prev.slice(0, 8)]);
  };

  const handleTagMoment = () => {
    setTaggedMoments((prev) => [...prev, callDuration]);
    setBeepLog((prev) => [`${new Date().toLocaleTimeString()} - Cube Tag Added @ ${formatTime(callDuration)}`, ...prev.slice(0, 8)]);
  };

  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${mins.toString().padStart(2, '0')}:${rem.toString().padStart(2, '0')}`;
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* LEFT COLUMN: Smartphone Shell with Cube ACR UI (5 cols) */}
      <div className="lg:col-span-5 flex justify-center">
        <div className="relative w-full max-w-[360px] bg-slate-900 border-4 border-slate-800 rounded-[44px] shadow-2xl shadow-purple-950/40 p-4 overflow-hidden flex flex-col justify-between min-h-[640px]">
          {/* Phone Speaker & Camera Notch */}
          <div className="absolute top-2 left-1/2 -translate-x-1/2 w-28 h-4 bg-slate-950 rounded-full flex items-center justify-center gap-2 z-30">
            <div className="w-10 h-1 bg-slate-800 rounded-full" />
            <div className="w-2 h-2 rounded-full bg-slate-800" />
          </div>

          {/* Top Status Bar */}
          <div className="flex items-center justify-between text-[11px] text-slate-400 pt-3 px-2 z-20">
            <span className="font-semibold text-slate-300">09:41</span>
            <div className="flex items-center gap-1.5">
              {cloudSyncEnabled ? (
                <span className="text-[9px] font-mono text-purple-300 flex items-center gap-0.5 bg-purple-950/60 px-1.5 py-0.2 rounded border border-purple-500/30" title="Cloud Sync Active (Firestore)">
                  <Cloud className="w-2.5 h-2.5 text-emerald-400" />
                  <span>Cloud</span>
                </span>
              ) : (
                <span className="text-[9px] font-mono text-amber-300 flex items-center gap-0.5 bg-amber-950/60 px-1.5 py-0.2 rounded border border-amber-500/30" title="Data Saver Mode: Cloud Sync Paused">
                  <CloudOff className="w-2.5 h-2.5 text-amber-400" />
                  <span>Saver</span>
                </span>
              )}
              <span className="text-[10px] uppercase font-bold text-emerald-400">5G</span>
              <div className="w-4 h-2.5 border border-slate-500 rounded-xs p-0.5">
                <div className="w-full h-full bg-slate-300 rounded-xs" />
              </div>
            </div>
          </div>

          {/* Mobile App Bar with KBT Brand Logo (iOS / Android use case) */}
          <div className="flex items-center justify-between px-2 pt-2 pb-1.5 z-20 border-b border-slate-800/80">
            <div className="flex items-center gap-2">
              <KbtBrandLogo variant="mobile-appbar" interactive={true} />
              <div>
                <div className="text-[11px] font-bold text-white leading-tight flex items-center gap-1.5">
                  <span>KBT CallRecorder</span>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                </div>
                <div className="text-[9px] text-slate-400 font-mono">Mobile App Bar • 28×28 Squircle</div>
              </div>
            </div>
            <span className="text-[9px] font-mono text-purple-300 bg-purple-950/60 px-2 py-0.5 rounded border border-purple-500/30">
              Pro v2.4
            </span>
          </div>

          {/* Incoming Call Notification Heads-up Banner */}
          {callState === 'ringing' && (
            <div className="mt-2 mx-1 p-2 rounded-xl bg-slate-800/95 border border-emerald-500/50 shadow-xl flex items-center justify-between gap-2 z-30 animate-pulse">
              <div className="flex items-center gap-2 overflow-hidden">
                <div className="w-7 h-7 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                  <PhoneIncoming className="w-3.5 h-3.5 animate-bounce" />
                </div>
                <div className="text-left truncate">
                  <div className="text-[11px] font-bold text-white truncate">{displayCaller.name}</div>
                  <div className="text-[9px] text-emerald-400 font-medium">Incoming {displayCaller.tag} Call...</div>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={handleDeclineIncomingCall}
                  className="p-1.5 rounded-lg bg-rose-600/30 hover:bg-rose-600/50 text-rose-300 transition-colors"
                  title="Decline"
                >
                  <PhoneOff className="w-3 h-3" />
                </button>
                <button
                  onClick={handleAcceptIncomingCall}
                  className="p-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white shadow-md shadow-emerald-600/30 transition-colors"
                  title="Accept"
                >
                  <PhoneCall className="w-3 h-3" />
                </button>
              </div>
            </div>
          )}

          {/* APP SWITCHER CHIPS INSIDE PHONE */}
          <div className="mt-4 px-1 z-20">
            <div className="text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-1.5 flex items-center justify-between">
              <span>Target Ingestion Route</span>
              <span className="text-purple-400 font-mono text-[9px]">Accessibility Hook</span>
            </div>
            <div className="grid grid-cols-3 gap-1">
              {[
                { id: 'cellular', label: 'Cellular' },
                { id: 'whatsapp', label: 'WhatsApp' },
                { id: 'telegram', label: 'Telegram' },
                { id: 'skype', label: 'Skype' },
                { id: 'wechat', label: 'WeChat' }
              ].map((app) => {
                const isSel = appType === app.id;
                return (
                  <button
                    key={app.id}
                    disabled={callState === 'active' || callState === 'calling' || callState === 'ringing'}
                    onClick={() => {
                      setActiveCallerOverride(null);
                      setAppType(app.id as unknown as typeof appType);
                    }}
                    className={`px-2 py-1.5 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition-all ${
                      isSel
                        ? 'bg-purple-600 text-white shadow-sm shadow-purple-500/50 scale-[1.02]'
                        : 'bg-slate-800/80 hover:bg-slate-800 text-slate-300 border border-slate-700/50'
                    } ${callState !== 'idle' && callState !== 'ended' ? 'opacity-50 cursor-not-allowed' : ''}`}
                  >
                    <span className="w-3.5 h-3.5 flex items-center justify-center">
                      {renderAppTypeIcon(app.id, 'w-3.5 h-3.5')}
                    </span>
                    <span className="truncate">{app.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* MAIN CALL SCREEN BODY */}
          <div className="my-auto py-6 flex flex-col items-center justify-center text-center relative z-10">
            {/* Caller Avatar */}
            <div className="relative mb-3">
              {callState === 'ringing' && (
                <div className="absolute -inset-3 rounded-full border-2 border-emerald-400/50 animate-ping pointer-events-none" />
              )}
              <div className={`w-24 h-24 rounded-full p-1 border-2 transition-all ${
                callState === 'ringing'
                  ? 'border-emerald-400 ring-4 ring-emerald-500/30 scale-105'
                  : callState === 'active'
                  ? 'border-purple-500 animate-pulse'
                  : 'border-slate-700'
              }`}>
                <img
                  src={displayCaller.avatar}
                  alt={displayCaller.name}
                  className="w-full h-full object-cover rounded-full"
                />
              </div>
              {callState === 'ringing' && (
                <div className="absolute -bottom-1 -right-1 px-2 py-0.5 rounded-full bg-emerald-500 text-[10px] font-bold text-white shadow-md flex items-center gap-1 animate-bounce">
                  <PhoneIncoming className="w-2.5 h-2.5" />
                  <span>RING</span>
                </div>
              )}
              {callState === 'active' && (
                <div className="absolute -bottom-1 -right-1 px-2 py-0.5 rounded-full bg-emerald-500 text-[10px] font-bold text-white shadow-md flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
                  <span>REC</span>
                </div>
              )}
            </div>

            <h3 className="text-lg font-bold text-white">{displayCaller.name}</h3>
            <p className="text-xs text-slate-400 font-mono">{displayCaller.number}</p>
            <span className="mt-1 px-2 py-0.5 rounded-full bg-slate-800 text-[10px] text-purple-300 border border-purple-500/30">
              {displayCaller.tag}
            </span>

            {/* Status & Timer */}
            <div className="mt-4">
              {callState === 'ringing' && (
                <div className="flex flex-col items-center gap-1">
                  <span className="text-xs text-emerald-400 font-bold uppercase tracking-wider animate-pulse flex items-center gap-1.5">
                    <PhoneIncoming className="w-3.5 h-3.5 animate-bounce" />
                    <span>Incoming {displayCaller.tag} Call</span>
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono">
                    Ringtone Sounding • Tap Accept to Record
                  </span>
                </div>
              )}
              {callState === 'idle' && (
                <span className="text-xs text-slate-500 font-medium">Ready to initiate call</span>
              )}
              {callState === 'calling' && (
                <span className="text-xs text-amber-400 font-medium animate-pulse flex items-center gap-1">
                  <Radio className="w-3.5 h-3.5" />
                  <span>Connecting line via {displayCaller.tag}...</span>
                </span>
              )}
              {callState === 'active' && (
                <div className="flex flex-col items-center gap-1">
                  <span className="text-2xl font-mono font-bold text-white tracking-widest">
                    {formatTime(callDuration)}
                  </span>
                  <span className="text-[10px] text-emerald-400 font-medium flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>Dual-Track Ingestion Active (48kHz)</span>
                  </span>
                </div>
              )}
              {callState === 'ended' && (
                <span className="text-xs text-rose-400 font-medium">
                  Call Finished • Recording Saved to Library
                </span>
              )}
            </div>

            {/* Multi-Select Categorization & Tagging Panel */}
            <div className="mt-4 w-full px-1">
              <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1.5 font-bold uppercase tracking-wider">
                <span className="flex items-center gap-1">
                  <Tag className="w-3 h-3 text-purple-400" />
                  <span>Call Tags ({selectedTags.length})</span>
                </span>
                <button
                  type="button"
                  onClick={() => setIsTagDropdownOpen(!isTagDropdownOpen)}
                  className="text-purple-400 hover:text-purple-300 text-[10px] lowercase font-semibold transition-colors flex items-center gap-0.5"
                >
                  {isTagDropdownOpen ? <span>Hide</span> : <span>+ Manage</span>}
                </button>
              </div>

              {/* Selected Tag Badges */}
              <div className="flex flex-wrap items-center justify-center gap-1 min-h-[22px]">
                {selectedTags.map((tag) => {
                  const style = getTagBadgeStyle(tag);
                  return (
                    <span
                      key={tag}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border transition-all ${style.bg} ${style.text} ${style.border}`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
                      <span>{tag}</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRemoveTag(tag);
                        }}
                        className="hover:text-white opacity-70 hover:opacity-100 ml-0.5"
                        title={`Remove tag ${tag}`}
                      >
                        ×
                      </button>
                    </span>
                  );
                })}
                {selectedTags.length === 0 && (
                  <span className="text-[10px] text-slate-500 italic">No tags selected (tap Manage)</span>
                )}
              </div>

              {/* Tag Selector Drawer/Pill Selector */}
              {isTagDropdownOpen && (
                <div className="mt-2 p-2 rounded-xl bg-slate-950/95 border border-purple-500/40 space-y-2 text-left shadow-xl animate-in fade-in duration-150">
                  <div className="text-[10px] font-semibold text-slate-300">Preset Categories:</div>
                  <div className="flex flex-wrap gap-1">
                    {PRESET_CALL_TAGS.map((tag) => {
                      const isSelected = selectedTags.includes(tag);
                      const style = getTagBadgeStyle(tag);
                      return (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => toggleTag(tag)}
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold border transition-all flex items-center gap-1 ${
                            isSelected
                              ? `${style.bg} ${style.text} ${style.border} ring-1 ring-purple-500 scale-[1.02]`
                              : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
                          }`}
                        >
                          {isSelected ? <Check className="w-2.5 h-2.5" /> : <Plus className="w-2.5 h-2.5" />}
                          <span>{tag}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Add Custom Tag Input */}
                  <div className="flex items-center gap-1 pt-1.5 border-t border-slate-800">
                    <input
                      type="text"
                      placeholder="Add custom tag (e.g. VIP, Contract)..."
                      value={newTagInput}
                      onChange={(e) => setNewTagInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddCustomTag();
                        }
                      }}
                      className="flex-1 px-2 py-1 rounded bg-slate-900 border border-slate-700 text-[10px] text-white focus:outline-none focus:border-purple-500"
                    />
                    <button
                      type="button"
                      onClick={handleAddCustomTag}
                      className="px-2.5 py-1 rounded bg-purple-600 hover:bg-purple-500 text-white text-[10px] font-bold shadow-sm"
                    >
                      Add
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* 🌟 CUBE ACR FLOATING ON-SCREEN WIDGET (Overlay View) */}
          {callState === 'active' && (
            <div
              className={`p-3 rounded-2xl bg-gradient-to-r from-pink-950/90 via-purple-900/90 to-slate-900/90 border border-pink-500/50 shadow-2xl backdrop-blur-md mb-4 cube-widget-glow transition-all ${
                isCubeWidgetDocked ? 'opacity-80 scale-95' : 'scale-100'
              }`}
            >
              <div className="flex items-center justify-between text-xs mb-2">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-pink-500 animate-ping" />
                  <span className="font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-pink-400 to-purple-300">
                    Cube ACR Overlay
                  </span>
                </div>
                <div className="text-[10px] text-slate-300 font-mono bg-black/40 px-2 py-0.5 rounded-full">
                  {formatTime(callDuration)}
                </div>
              </div>

              {/* Active Tags in Floating Widget */}
              <div className="flex items-center justify-between gap-1 text-[10px] mb-2 px-1">
                <span className="text-slate-400 font-semibold flex items-center gap-1 shrink-0">
                  <Tag className="w-2.5 h-2.5 text-pink-400" />
                  <span>Tags:</span>
                </span>
                <div className="flex items-center gap-1 overflow-x-auto">
                  {selectedTags.map((tag) => {
                    const st = getTagBadgeStyle(tag);
                    return (
                      <span key={tag} className={`px-1.5 py-0.2 rounded text-[9px] font-bold border whitespace-nowrap ${st.bg} ${st.text} ${st.border}`}>
                        {tag}
                      </span>
                    );
                  })}
                  <button
                    onClick={() => toggleTag('Urgent')}
                    className={`px-1.5 py-0.2 rounded text-[9px] font-bold border transition-colors whitespace-nowrap ${
                      selectedTags.includes('Urgent')
                        ? 'bg-rose-500/30 text-rose-300 border-rose-500'
                        : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-white'
                    }`}
                  >
                    {selectedTags.includes('Urgent') ? '★ Urgent' : '+ Urgent'}
                  </button>
                </div>
              </div>

              {/* Dynamic waveform bars in the widget */}
              <div className="flex items-center justify-center gap-1 h-6 px-2 bg-slate-950/60 rounded-lg mb-2">
                {[...Array(16)].map((_, i) => (
                  <span
                    key={i}
                    className="w-1 bg-gradient-to-t from-pink-500 to-purple-400 rounded-full animate-pulse"
                    style={{
                      height: `${Math.max(4, Math.sin((callDuration * 4) + i) * 18 + 8)}px`,
                      animationDuration: `${0.4 + (i % 5) * 0.15}s`
                    }}
                  />
                ))}
              </div>

              {/* Cube ACR Quick Actions */}
              <div className="grid grid-cols-3 gap-1.5 text-[10px]">
                <button
                  onClick={handleManualBeep}
                  className="px-2 py-1 bg-pink-600/30 hover:bg-pink-600/50 text-pink-200 border border-pink-500/40 rounded-lg font-medium transition-colors"
                >
                  Beep (1400Hz)
                </button>
                <button
                  onClick={handleTagMoment}
                  className="px-2 py-1 bg-purple-600/30 hover:bg-purple-600/50 text-purple-200 border border-purple-500/40 rounded-lg font-medium transition-colors"
                >
                  Bookmark Tag
                </button>
                <button
                  onClick={() => setIsCubeWidgetDocked(!isCubeWidgetDocked)}
                  className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg font-medium transition-colors"
                >
                  {isCubeWidgetDocked ? 'Expand' : 'Dock'}
                </button>
              </div>
            </div>
          )}

          {/* BOTTOM CALL CONTROLS */}
          <div className="flex items-center justify-around pb-2 z-20">
            {callState === 'ringing' ? (
              <div className="w-full space-y-2">
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={handleDeclineIncomingCall}
                    className="py-3 px-3 bg-rose-600 hover:bg-rose-500 text-white rounded-2xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-rose-600/30 active:scale-95 transition-all text-xs"
                  >
                    <PhoneOff className="w-4 h-4 fill-current" />
                    <span>Decline</span>
                  </button>

                  <button
                    onClick={handleAcceptIncomingCall}
                    className="py-3 px-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/30 active:scale-95 transition-all animate-pulse text-xs"
                  >
                    <PhoneCall className="w-4 h-4 fill-current" />
                    <span>Accept & Record</span>
                  </button>
                </div>
              </div>
            ) : callState === 'idle' || callState === 'ended' ? (
              <button
                onClick={handleStartCall}
                className="w-full py-3.5 bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-400 hover:to-green-500 text-white rounded-2xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/30 active:scale-95 transition-all"
              >
                <Phone className="w-5 h-5 fill-current" />
                <span>Simulate Outbound & Record</span>
              </button>
            ) : (
              <div className="w-full flex items-center justify-between gap-3">
                <button
                  onClick={() => setIsMuted(!isMuted)}
                  className={`p-3.5 rounded-2xl border transition-colors ${
                    isMuted
                      ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                      : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                  }`}
                  title={isMuted ? 'Unmute' : 'Mute'}
                >
                  {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                </button>

                <button
                  onClick={handleEndCall}
                  className="flex-1 py-3.5 bg-rose-600 hover:bg-rose-500 text-white rounded-2xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-rose-600/30 active:scale-95 transition-all"
                >
                  <PhoneOff className="w-5 h-5 fill-current" />
                  <span>Hang Up & Finalize</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* RIGHT COLUMN: Real-Time Audio Telemetry & Compliance Inspector (7 cols) */}
      <div className="lg:col-span-7 space-y-6">
        {/* 🌟 SCHEDULE FAKE INCOMING CALLS DECK */}
        <div className="p-5 rounded-2xl bg-gradient-to-r from-purple-950/40 via-indigo-950/30 to-slate-900 border border-purple-500/30 shadow-xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-purple-500/20">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-purple-600/30 text-purple-300 border border-purple-500/40 flex items-center justify-center">
                <CalendarClock className="w-4 h-4 text-purple-300" />
              </div>
              <div>
                <h4 className="font-bold text-white text-base flex items-center gap-2">
                  <span>Fake Incoming Call Dispatcher</span>
                  <span className="px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/40 text-[10px] font-mono">
                    {scheduledCalls.filter((c) => c.status === 'pending').length} Scheduled
                  </span>
                </h4>
                <p className="text-xs text-slate-400">
                  Schedule automated incoming calls from specific contacts with realistic ringtones & Cube ACR capture.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsSchedulingModalOpen(!isSchedulingModalOpen)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold shadow-md shadow-purple-600/30 transition-all active:scale-95"
              >
                {isSchedulingModalOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                <span>{isSchedulingModalOpen ? 'Hide Form' : 'Schedule Fake Call'}</span>
              </button>
            </div>
          </div>

          {/* Collapsible Schedule Creator Form */}
          {isSchedulingModalOpen && (
            <div className="p-4 rounded-xl bg-slate-950/80 border border-purple-500/40 space-y-4 animate-in fade-in duration-200">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-purple-300 uppercase tracking-wider flex items-center gap-1.5">
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Configure Inbound Caller & Timing</span>
                </span>
                <span className="text-[11px] text-slate-400 font-mono">
                  Target Ring: {new Date(Date.now() + schedDelaySeconds * 1000).toLocaleTimeString()}
                </span>
              </div>

              {/* Step 1: Select Contact */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300">Select Incoming Contact:</label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {[
                    { id: 'whatsapp', name: 'Elena Rostova', app: 'WhatsApp VoIP' },
                    { id: 'cellular', name: 'Dr. Marcus Vance', app: 'Cellular Carrier' },
                    { id: 'telegram', name: 'Siddharth Patel', app: 'Telegram VoIP' },
                    { id: 'skype', name: 'Sofia Rodriguez', app: 'Skype Audio' },
                    { id: 'wechat', name: 'Chen Wei', app: 'WeChat Voice' },
                    { id: 'custom', name: '+ Custom Contact', app: 'Configure Details' }
                  ].map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setSchedContactPreset(preset.id)}
                      className={`p-2 rounded-xl border text-left transition-all text-xs ${
                        schedContactPreset === preset.id
                          ? 'bg-purple-600/30 border-purple-500 text-white ring-1 ring-purple-500'
                          : 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-850'
                      }`}
                    >
                      <div className="font-bold truncate">{preset.name}</div>
                      <div className="text-[10px] text-purple-300 opacity-80">{preset.app}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom Contact Fields if 'custom' selected */}
              {schedContactPreset === 'custom' && (
                <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] text-slate-400 block mb-1">Contact Name</label>
                      <input
                        type="text"
                        placeholder="e.g. Attorney Sarah Jenkins"
                        value={schedCustomName}
                        onChange={(e) => setSchedCustomName(e.target.value)}
                        className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-purple-500"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-slate-400 block mb-1">Phone Number or VoIP Handle</label>
                      <input
                        type="text"
                        placeholder="e.g. +1 (415) 555-0192 or @sarah_law"
                        value={schedCustomNumber}
                        onChange={(e) => setSchedCustomNumber(e.target.value)}
                        className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-purple-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] text-slate-400 block mb-1">Inbound Calling App</label>
                      <select
                        value={schedCustomAppType}
                        onChange={(e) => setSchedCustomAppType(e.target.value as any)}
                        className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-purple-500"
                      >
                        <option value="whatsapp">WhatsApp (VoIP Accessibility)</option>
                        <option value="cellular">Standard Cellular PSTN (Telephony)</option>
                        <option value="telegram">Telegram VoIP Audio</option>
                        <option value="skype">Skype Business Audio</option>
                        <option value="wechat">WeChat Voice Call</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-[11px] text-slate-400 block mb-1">Avatar Profile</label>
                      <div className="flex items-center gap-2">
                        {[
                          'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
                          'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
                          'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
                          'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
                          'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80'
                        ].map((url, i) => (
                          <button
                            key={i}
                            type="button"
                            onClick={() => setSchedCustomAvatar(url)}
                            className={`w-7 h-7 rounded-full overflow-hidden border-2 transition-all ${
                              schedCustomAvatar === url ? 'border-purple-400 scale-110' : 'border-transparent opacity-60'
                            }`}
                          >
                            <img src={url} alt="preset" className="w-full h-full object-cover" />
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Step 2: Future Timing Delay */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-300">Set Future Ring Delay:</span>
                  <span className="font-mono text-purple-300 font-bold">
                    In {schedDelaySeconds} seconds ({formatTime(schedDelaySeconds)})
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { sec: 5, label: '5s (Instant Test)' },
                    { sec: 15, label: '15s' },
                    { sec: 30, label: '30s' },
                    { sec: 60, label: '1 min' },
                    { sec: 120, label: '2 mins' },
                    { sec: 300, label: '5 mins' }
                  ].map((chip) => (
                    <button
                      key={chip.sec}
                      type="button"
                      onClick={() => setSchedDelaySeconds(chip.sec)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all border ${
                        schedDelaySeconds === chip.sec
                          ? 'bg-purple-600 text-white border-purple-500 shadow-sm'
                          : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
                      }`}
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>
                <input
                  type="range"
                  min="5"
                  max="300"
                  step="5"
                  value={schedDelaySeconds}
                  onChange={(e) => setSchedDelaySeconds(parseInt(e.target.value, 10))}
                  className="w-full accent-purple-500 cursor-pointer mt-1"
                />
              </div>

              {/* Step 3: Call Behavior & Scenario */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">Simulated Conversation Scenario</label>
                  <select
                    value={schedScenario}
                    onChange={(e) => setSchedScenario(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-purple-500"
                  >
                    <option value="VoIP Accessibility & AAudio buffer stress test">VoIP Accessibility & AAudio buffer stress test</option>
                    <option value="Periodic 1400Hz compliance tone confirmation">Periodic 1400Hz compliance tone confirmation</option>
                    <option value="Legal consent wiretap disclosure verification">Legal consent wiretap disclosure verification</option>
                    <option value="High-priority security incident briefing">High-priority security incident briefing</option>
                  </select>
                </div>

                <div className="flex items-center gap-2 pt-4">
                  <input
                    type="checkbox"
                    id="autoAnswerCheck"
                    checked={schedAutoAnswer}
                    onChange={(e) => setSchedAutoAnswer(e.target.checked)}
                    className="rounded border-slate-700 text-purple-600 focus:ring-purple-500 cursor-pointer"
                  />
                  <label htmlFor="autoAnswerCheck" className="text-xs text-slate-300 cursor-pointer select-none">
                    Auto-pickup after 7 seconds of ringing
                  </label>
                </div>
              </div>

              {/* Step 4: Call Tags (Multi-Select) */}
              <div className="space-y-1.5 pt-1">
                <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-purple-400" />
                  <span>Assign Tags to Scheduled Call:</span>
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {PRESET_CALL_TAGS.map((tag) => {
                    const isSelected = selectedTags.includes(tag);
                    const style = getTagBadgeStyle(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleTag(tag)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all border flex items-center gap-1.5 ${
                          isSelected
                            ? `${style.bg} ${style.text} ${style.border} ring-1 ring-purple-500`
                            : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
                        }`}
                      >
                        {isSelected ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                        <span>{tag}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Form Action Buttons */}
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsSchedulingModalOpen(false)}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleCreateScheduledCall}
                  className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-bold shadow-md shadow-purple-600/30 flex items-center gap-1.5 active:scale-95 transition-all"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Confirm & Add to Schedule</span>
                </button>
              </div>
            </div>
          )}

          {/* Active Scheduled Calls Queue */}
          <div className="space-y-2">
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
              <span>Upcoming Inbound Calls Queue:</span>
              <span className="text-emerald-400 font-mono text-[10px]">Cloud Firestore & Local Vault Synced</span>
            </div>

            {scheduledCalls.filter((c) => c.status === 'pending').length === 0 ? (
              <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800/80 text-center space-y-2">
                <div className="text-xs text-slate-500">
                  No upcoming fake incoming calls currently queued.
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSchedDelaySeconds(10);
                    setIsSchedulingModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1 bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 border border-purple-500/40 rounded-lg text-xs font-semibold transition-colors"
                >
                  <Plus className="w-3 h-3" />
                  <span>Quick Schedule 10s Inbound Test</span>
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                {scheduledCalls
                  .filter((c) => c.status === 'pending')
                  .map((call) => {
                    const remainingSec = Math.max(0, Math.ceil((call.scheduledAt - nowMs) / 1000));
                    const isDueSoon = remainingSec <= 10;
                    const progressPct = Math.min(
                      100,
                      Math.max(0, ((call.delaySeconds - remainingSec) / Math.max(1, call.delaySeconds)) * 100)
                    );

                    return (
                      <div
                        key={call.id}
                        className={`p-3 rounded-xl border transition-all ${
                          isDueSoon
                            ? 'bg-purple-950/50 border-purple-500 ring-1 ring-purple-500 animate-pulse'
                            : 'bg-slate-950/70 border-slate-800'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <div className="relative">
                              <img
                                src={call.avatar}
                                alt={call.contactName}
                                className="w-10 h-10 rounded-full object-cover border border-purple-500/40"
                              />
                              <span className="absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-slate-950" />
                            </div>

                            <div>
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-bold text-white">{call.contactName}</span>
                                <span className="px-1.5 py-0.2 rounded-full bg-slate-800 text-[9px] font-semibold text-purple-300 border border-purple-500/30">
                                  {call.tag}
                                </span>
                              </div>
                              <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                                {call.contactNumber} • {call.autoAnswer ? 'Auto-pickup (7s)' : 'Manual Answer'}
                              </div>
                              {call.tags && call.tags.length > 0 && (
                                <div className="flex flex-wrap gap-1 mt-1">
                                  {call.tags.map((t) => {
                                    const st = getTagBadgeStyle(t);
                                    return (
                                      <span key={t} className={`px-1.5 py-0.2 rounded text-[9px] font-bold border ${st.bg} ${st.text} ${st.border}`}>
                                        #{t}
                                      </span>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            {/* Digital Countdown Timer */}
                            <div className="text-right">
                              <div
                                className={`font-mono font-black text-sm ${
                                  remainingSec === 0
                                    ? 'text-emerald-400 animate-bounce'
                                    : isDueSoon
                                    ? 'text-amber-400'
                                    : 'text-purple-300'
                                }`}
                              >
                                {remainingSec === 0 ? 'RINGING NOW!' : `In ${formatTime(remainingSec)}`}
                              </div>
                              <div className="text-[9px] text-slate-500 font-mono">
                                {new Date(call.scheduledAt).toLocaleTimeString()}
                              </div>
                            </div>

                            {/* Quick Force Trigger */}
                            <button
                              onClick={() => handleTriggerNow(call.id)}
                              className="px-2 py-1 rounded-lg bg-emerald-600/30 hover:bg-emerald-600/50 text-emerald-300 border border-emerald-500/40 text-[10px] font-bold flex items-center gap-1 transition-colors"
                              title="Trigger immediate incoming ring"
                            >
                              <Zap className="w-3 h-3 text-emerald-400 fill-current" />
                              <span>Ring Now</span>
                            </button>

                            {/* Cancel Button */}
                            <button
                              onClick={() => handleCancelScheduledCall(call.id)}
                              className="p-1 rounded-lg bg-slate-800 hover:bg-rose-950/50 text-slate-400 hover:text-rose-300 transition-colors"
                              title="Cancel scheduled call"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Progress Bar */}
                        <div className="w-full bg-slate-900 h-1.5 rounded-full mt-2.5 overflow-hidden">
                          <div
                            className="bg-gradient-to-r from-purple-500 to-pink-500 h-full rounded-full transition-all duration-1000 ease-linear"
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        </div>

        {/* Compliance Configuration Deck */}
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-purple-400" />
              <h4 className="font-bold text-white text-base">Dual-Party Consent Engine</h4>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-xs font-semibold">
              Compliance-First Law
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
            <button
              onClick={() => setComplianceMode('1400hz')}
              className={`p-3 rounded-xl border text-left transition-all ${
                complianceMode === '1400hz'
                  ? 'bg-purple-950/40 border-purple-500 text-purple-200 ring-1 ring-purple-500'
                  : 'bg-slate-800/60 border-slate-700/60 text-slate-400 hover:bg-slate-800'
              }`}
            >
              <div className="font-bold text-xs text-white mb-1 flex items-center gap-1.5">
                <Bell className="w-3.5 h-3.5 text-purple-400" />
                <span>1400Hz Periodic Beep</span>
              </div>
              <p className="text-[11px] text-slate-400 leading-snug">
                Injects standard 1400Hz sine tone every 15s into line
              </p>
            </button>

            <button
              onClick={() => setComplianceMode('verbal')}
              className={`p-3 rounded-xl border text-left transition-all ${
                complianceMode === 'verbal'
                  ? 'bg-purple-950/40 border-purple-500 text-purple-200 ring-1 ring-purple-500'
                  : 'bg-slate-800/60 border-slate-700/60 text-slate-400 hover:bg-slate-800'
              }`}
            >
              <div className="font-bold text-xs text-white mb-1 flex items-center gap-1.5">
                <Volume2 className="w-3.5 h-3.5 text-blue-400" />
                <span>Verbal Disclosure</span>
              </div>
              <p className="text-[11px] text-slate-400 leading-snug">
                Plays legal notice upon connection before audio capture
              </p>
            </button>

            <button
              onClick={() => setComplianceMode('none')}
              className={`p-3 rounded-xl border text-left transition-all ${
                complianceMode === 'none'
                  ? 'bg-rose-950/40 border-rose-500 text-rose-200 ring-1 ring-rose-500'
                  : 'bg-slate-800/60 border-slate-700/60 text-slate-400 hover:bg-slate-800'
              }`}
            >
              <div className="font-bold text-xs text-rose-400 mb-1 flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>Fail-Closed (Strict)</span>
              </div>
              <p className="text-[11px] text-slate-400 leading-snug">
                Fails closed & purges audio if consent notification fails
              </p>
            </button>
          </div>

          {/* Toggle Real Microphone Option */}
          <div className="flex items-center justify-between p-3 rounded-xl bg-slate-950/60 border border-slate-800 text-xs">
            <div className="flex items-center gap-2">
              <Mic className="w-4 h-4 text-emerald-400" />
              <div>
                <span className="font-semibold text-slate-200">Inject Live Microphone Input</span>
                <p className="text-slate-400 text-[11px]">Use your actual physical microphone into Local Channel (Ch 0)</p>
              </div>
            </div>
            <button
              onClick={() => setUseRealMic(!useRealMic)}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-colors ${
                useRealMic ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              {useRealMic ? 'Enabled' : 'Synthetic Speech'}
            </button>
          </div>
        </div>

        {/* Real-time Oscilloscope Visualization */}
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-cyan-400" />
              <h4 className="font-bold text-white text-base">Real-Time Dual-Track Oscilloscope</h4>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <span className="flex items-center gap-1 text-cyan-400 font-mono text-[11px]">
                <span className="w-2 h-2 rounded-full bg-cyan-400" />
                <span>Ch 0: Local Speaker</span>
              </span>
              <span className="flex items-center gap-1 text-pink-400 font-mono text-[11px]">
                <span className="w-2 h-2 rounded-full bg-pink-400" />
                <span>Ch 1: Remote Participant</span>
              </span>
            </div>
          </div>

          <div className="relative h-44 bg-slate-950 rounded-xl border border-slate-800/80 overflow-hidden flex items-center justify-center">
            {callState === 'active' ? (
              <canvas
                ref={canvasRef}
                width={600}
                height={176}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="text-center text-slate-500 text-xs">
                <Radio className="w-6 h-6 mx-auto mb-1 text-slate-600 animate-pulse" />
                <p>Oscilloscope idle. Start a call simulation to view live stereo PCM waveforms.</p>
              </div>
            )}
          </div>
        </div>

        {/* Live Compliance & Ingestion Audit Log */}
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl">
          <div className="flex items-center justify-between mb-2">
            <h4 className="font-bold text-white text-sm flex items-center gap-2">
              <Clock className="w-4 h-4 text-purple-400" />
              <span>Real-Time Compliance Audit Stream</span>
            </h4>
            <span className="text-[10px] text-slate-400 font-mono">
              Events: {beepLog.length}
            </span>
          </div>

          <div className="space-y-1.5 max-h-36 overflow-y-auto font-mono text-[11px]">
            {beepLog.length > 0 ? (
              beepLog.map((log, i) => (
                <div
                  key={i}
                  className="px-2.5 py-1 rounded bg-slate-950/70 border border-slate-800/60 text-slate-300 flex items-center justify-between"
                >
                  <span>{log}</span>
                  <span className="text-[10px] text-emerald-400">PASSED</span>
                </div>
              ))
            ) : (
              <div className="text-slate-500 text-xs py-2 text-center">
                No events recorded yet. Call actions and 1400Hz beep logs will appear here.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
