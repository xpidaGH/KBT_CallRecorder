import React, { useState, useEffect, useRef } from 'react';
import {
  Phone,
  PhoneCall,
  PhoneOff,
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
  Smartphone
} from 'lucide-react';
import { audioEngine } from '../utils/audioEngine';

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
}

interface LiveCallSimulatorProps {
  onCallSaved: (record: CallRecordItem) => void;
}

export const LiveCallSimulator: React.FC<LiveCallSimulatorProps> = ({ onCallSaved }) => {
  // Call States: 'idle' | 'calling' | 'active' | 'ended'
  const [callState, setCallState] = useState<'idle' | 'calling' | 'active' | 'ended'>('idle');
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

  // Canvas ref for dual-channel oscilloscope
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  const timerRef = useRef<number | null>(null);

  // Target Caller Info based on active platform
  const callers = {
    cellular: { name: 'Dr. Marcus Vance', number: '+1 (415) 890-2194', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80', tag: 'Carrier PSTN' },
    whatsapp: { name: 'Elena Rostova (WhatsApp)', number: '+44 7700 900341', avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80', tag: 'WhatsApp VoIP' },
    telegram: { name: 'Siddharth Patel (Telegram)', number: '@spatel_lead', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80', tag: 'Telegram VoIP' },
    skype: { name: 'Sofia Rodriguez (Skype)', number: 'live:sofia_global', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80', tag: 'Skype Audio' },
    wechat: { name: 'Chen Wei (WeChat)', number: 'wxid_89849204', avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80', tag: 'WeChat Voice' },
  };

  const currentCaller = callers[appType];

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
          ctx.strokeStyle = '#06b6d4'; // cyan-500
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
          ctx.strokeStyle = '#ec4899'; // pink-500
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

  const handleStartCall = () => {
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
        // Strict Fail-Closed test
        audioEngine.triggerFailClosedPurge();
        setBeepLog((prev) => [`FAIL-CLOSED: Buffer wiped because compliance tone was missing in strict mode!`, ...prev]);
      }
    }, 1500);
  };

  const handleEndCall = () => {
    audioEngine.stopCallSimulation();
    setCallState('ended');

    // Create CallRecordItem
    const savedRecord: CallRecordItem = {
      id: `CALL-${Date.now().toString(36).toUpperCase()}`,
      callerName: currentCaller.name,
      callerNumber: currentCaller.number,
      appType,
      durationSeconds: Math.max(1, callDuration),
      timestamp: new Date().toLocaleString(),
      complianceMode,
      beepsInjected: beepLog.length,
      sha256Checksum: Array.from({ length: 64 }, () => Math.floor(Math.random() * 16).toString(16)).join(''),
      transcript: [
        { speaker: 'Local Caller', text: complianceMode === 'verbal' ? 'Notice: This call is recorded for quality and compliance.' : 'Hello, thanks for taking the call!', time: '00:01' },
        { speaker: 'Remote Caller', text: 'Hi! Yes, I agree and can hear you loud and clear.', time: '00:04' },
        { speaker: 'Local Caller', text: 'Great, reviewing the capstone architecture for KBT CallRecorder.', time: '00:08' },
        { speaker: 'Remote Caller', text: 'The 1400Hz beep tone cadence is working perfectly.', time: '00:15' }
      ]
    };

    onCallSaved(savedRecord);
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
              <span className="text-[10px] uppercase font-bold text-emerald-400">5G</span>
              <div className="w-4 h-2.5 border border-slate-500 rounded-xs p-0.5">
                <div className="w-full h-full bg-slate-300 rounded-xs" />
              </div>
            </div>
          </div>

          {/* APP SWITCHER CHIPS INSIDE PHONE */}
          <div className="mt-4 px-1 z-20">
            <div className="text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-1.5 flex items-center justify-between">
              <span>Target Ingestion Route</span>
              <span className="text-purple-400 font-mono text-[9px]">Accessibility Hook</span>
            </div>
            <div className="grid grid-cols-3 gap-1">
              {[
                { id: 'cellular', label: 'Cellular', icon: Phone },
                { id: 'whatsapp', label: 'WhatsApp', icon: MessageSquare, color: 'text-emerald-400' },
                { id: 'telegram', label: 'Telegram', icon: Radio, color: 'text-sky-400' },
                { id: 'skype', label: 'Skype', icon: MessageSquare, color: 'text-blue-400' },
                { id: 'wechat', label: 'WeChat', icon: MessageSquare, color: 'text-green-500' }
              ].map((app) => {
                const Icon = app.icon;
                const isSel = appType === app.id;
                return (
                  <button
                    key={app.id}
                    disabled={callState === 'active' || callState === 'calling'}
                    onClick={() => setAppType(app.id as unknown as typeof appType)}
                    className={`px-2 py-1.5 rounded-lg text-xs font-medium flex items-center justify-center gap-1 transition-all ${
                      isSel
                        ? 'bg-purple-600 text-white shadow-sm shadow-purple-500/50 scale-[1.02]'
                        : 'bg-slate-800/80 hover:bg-slate-800 text-slate-300 border border-slate-700/50'
                    } ${callState !== 'idle' && callState !== 'ended' ? 'opacity-50 cursor-not-allowed' : ''}`}
                  >
                    <Icon className="w-3 h-3" />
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
              <div className={`w-24 h-24 rounded-full p-1 border-2 ${callState === 'active' ? 'border-purple-500 animate-pulse' : 'border-slate-700'}`}>
                <img
                  src={currentCaller.avatar}
                  alt={currentCaller.name}
                  className="w-full h-full object-cover rounded-full"
                />
              </div>
              {callState === 'active' && (
                <div className="absolute -bottom-1 -right-1 px-2 py-0.5 rounded-full bg-emerald-500 text-[10px] font-bold text-white shadow-md flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
                  <span>REC</span>
                </div>
              )}
            </div>

            <h3 className="text-lg font-bold text-white">{currentCaller.name}</h3>
            <p className="text-xs text-slate-400 font-mono">{currentCaller.number}</p>
            <span className="mt-1 px-2 py-0.5 rounded-full bg-slate-800 text-[10px] text-purple-300 border border-purple-500/30">
              {currentCaller.tag}
            </span>

            {/* Status & Timer */}
            <div className="mt-4">
              {callState === 'idle' && (
                <span className="text-xs text-slate-500 font-medium">Ready to initiate call</span>
              )}
              {callState === 'calling' && (
                <span className="text-xs text-amber-400 font-medium animate-pulse flex items-center gap-1">
                  <Radio className="w-3.5 h-3.5" />
                  <span>Connecting line via {currentCaller.tag}...</span>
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
            {callState === 'idle' || callState === 'ended' ? (
              <button
                onClick={handleStartCall}
                className="w-full py-3.5 bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-400 hover:to-green-500 text-white rounded-2xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/30 active:scale-95 transition-all"
              >
                <Phone className="w-5 h-5 fill-current" />
                <span>Simulate Inbound & Record</span>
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
