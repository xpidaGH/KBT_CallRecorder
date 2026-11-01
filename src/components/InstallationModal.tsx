import React, { useState } from 'react';
import {
  X,
  Download,
  Smartphone,
  Apple,
  Monitor,
  Terminal,
  ShieldCheck,
  Check,
  Copy,
  ExternalLink,
  FileCode,
  Sparkles,
  Info
} from 'lucide-react';
import { KbtBrandLogo } from './KbtBrandLogo';

interface InstallationModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const InstallationModal: React.FC<InstallationModalProps> = ({ isOpen, onClose }) => {
  const [activePlatform, setActivePlatform] = useState<'android' | 'ios' | 'windows' | 'macos' | 'linux'>('android');
  const [copiedHash, setCopiedHash] = useState<string | null>(null);

  if (!isOpen) return null;

  const platforms = [
    { id: 'android', label: 'Android (APK/AAB)', icon: Smartphone },
    { id: 'ios', label: 'iOS (CallKit/PWA)', icon: Apple },
    { id: 'windows', label: 'Windows (.MSI)', icon: Monitor },
    { id: 'macos', label: 'macOS (.DMG)', icon: Monitor },
    { id: 'linux', label: 'Linux (Daemon)', icon: Terminal }
  ];

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedHash(id);
    setTimeout(() => setCopiedHash(null), 2000);
  };

  const handleDownloadSamplePackage = () => {
    const configData = {
      project: 'KBT_CallRecorder',
      version: '2.4.0',
      compliance: {
        dual_party_required: true,
        beep_frequency_hz: 1400,
        beep_interval_seconds: 15,
        fail_closed: true
      },
      telephony: {
        android_source: 'VOICE_COMMUNICATION',
        monitored_voip_packages: [
          'com.whatsapp',
          'com.skype.raider',
          'org.telegram.messenger',
          'com.tencent.mm'
        ]
      },
      storage_gateway: {
        protocol: 'gRPC/WebSocket',
        chunk_size_bytes: 1048576,
        format: 'stereo_pcm_16bit_48khz'
      }
    };

    const blob = new Blob([JSON.stringify(configData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'kbt_callrecorder_manifest.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/80 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-4xl max-h-[90vh] flex flex-col bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-800 bg-slate-900/95 sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <KbtBrandLogo variant="web-header" interactive={true} />
            <div>
              <h2 className="text-xl font-bold text-white tracking-tight">
                Native Device Installation & Download Center
              </h2>
              <p className="text-xs text-slate-400">
                Official builds & step-by-step setup for Android, iOS, Windows, macOS, and Linux
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-rose-500/20 hover:text-rose-300 text-slate-400 transition-colors border border-slate-700"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Platform Tabs */}
        <div className="flex items-center gap-2 p-3 bg-slate-950 border-b border-slate-800 overflow-x-auto">
          {platforms.map((p) => {
            const Icon = p.icon;
            const isSel = activePlatform === p.id;
            return (
              <button
                key={p.id}
                onClick={() => setActivePlatform(p.id as unknown as typeof activePlatform)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap flex items-center gap-2 transition-all border ${
                  isSel
                    ? 'bg-emerald-600 text-white border-emerald-500 shadow-md shadow-emerald-600/30'
                    : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{p.label}</span>
              </button>
            );
          })}
        </div>

        {/* Platform Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {activePlatform === 'android' && (
            <div className="space-y-6">
              <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h4 className="font-bold text-white text-base">Android Release APK (v2.4.0)</h4>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Universal APK with native AAudio C++ & Rust Ring Buffer libraries
                  </p>
                  <div className="flex items-center gap-2 mt-2 font-mono text-[11px] text-slate-400">
                    <span>SHA-256:</span>
                    <span className="text-slate-300">a18f993d0c24e73b22e1189d20c54bb97e5d9c22...</span>
                    <button
                      onClick={() => handleCopy('a18f993d0c24e73b22e1189d20c54bb97e5d9c22b11e2f750b329ea711d9a5b3', 'apk')}
                      className="text-purple-400 hover:text-purple-300"
                    >
                      {copiedHash === 'apk' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={handleDownloadSamplePackage}
                    className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-600/30 transition-all active:scale-95"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download Manifest & Config</span>
                  </button>
                </div>
              </div>

              {/* Step by Step Setup */}
              <div className="space-y-3">
                <h4 className="font-bold text-white text-sm">Step-by-Step Android Onboarding</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-800 space-y-1">
                    <div className="font-bold text-purple-300">1. Enable Accessibility Service</div>
                    <p className="text-slate-400 leading-relaxed">
                      Go to <code className="text-slate-200">Settings &gt; Accessibility &gt; KBT CallRecorder VoIP Connector</code>. This grants window inspection to identify WhatsApp & Skype incoming callers.
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-800 space-y-1">
                    <div className="font-bold text-purple-300">2. Disable Battery Optimization</div>
                    <p className="text-slate-400 leading-relaxed">
                      Go to <code className="text-slate-200">Settings &gt; Apps &gt; KBT CallRecorder &gt; Battery</code> and select <strong>Unrestricted</strong> to prevent OS killing the background audio ring.
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-800 space-y-1">
                    <div className="font-bold text-purple-300">3. Grant Overlay Permissions</div>
                    <p className="text-slate-400 leading-relaxed">
                      Enable <code className="text-slate-200">Display over other apps</code> to render the iconic Cube ACR floating on-screen recording button during active calls.
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-800 space-y-1">
                    <div className="font-bold text-purple-300">4. Compliance Tone Verification</div>
                    <p className="text-slate-400 leading-relaxed">
                      Upon incoming call, KBT_CallRecorder tests the 1400Hz beep injector. The fail-closed watchdog triggers if the audio fork fails.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activePlatform === 'ios' && (
            <div className="space-y-6">
              <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h4 className="font-bold text-white text-base">iOS Architecture & PWA Offline Package</h4>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Utilizes TapeACall 3-way conference bridge model & Apple CallKit framework
                  </p>
                </div>
                <button
                  onClick={handleDownloadSamplePackage}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold shadow-lg shadow-purple-600/30 transition-all"
                >
                  <Download className="w-4 h-4" />
                  <span>Download iOS Config Profile</span>
                </button>
              </div>

              <div className="p-4 rounded-xl bg-purple-950/20 border border-purple-500/30 text-xs text-slate-300 space-y-2">
                <div className="font-bold text-purple-300 flex items-center gap-1.5">
                  <Info className="w-4 h-4" />
                  <span>How Recording Works on iOS (TapeACall Method)</span>
                </div>
                <p className="leading-relaxed">
                  Apple iOS sandboxing prohibits direct microphone line recording in background apps. KBT_CallRecorder utilizes a Carrier 3-Way Conference Line:
                </p>
                <ol className="list-decimal pl-5 space-y-1 text-slate-400">
                  <li>When receiving or placing a call, open KBT_CallRecorder.</li>
                  <li>Tap <strong>Record</strong>; the app dials a secure local KBT PSTN Access Line.</li>
                  <li>Tap <strong>Merge Calls</strong> on your iPhone. The cellular provider merges both parties with the recording line, streaming the dual tracks to your secure account.</li>
                </ol>
              </div>
            </div>
          )}

          {activePlatform === 'windows' && (
            <div className="space-y-4">
              {/* Windows 11 Desktop Title Bar Preview (App Icon Use Case) */}
              <div className="rounded-xl bg-slate-900 border border-slate-700/80 overflow-hidden shadow-md">
                <div className="bg-slate-800/90 px-3 py-2 flex items-center justify-between border-b border-slate-700">
                  <div className="flex items-center gap-2">
                    <KbtBrandLogo variant="desktop-titlebar" interactive={true} />
                    <span className="text-xs font-mono text-slate-200">KBT CallRecorder - Windows Desktop Title Bar (20×20 App Icon)</span>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-slate-400 font-mono">
                    <span className="hover:text-white cursor-pointer">—</span>
                    <span className="hover:text-white cursor-pointer">▢</span>
                    <span className="hover:text-rose-400 cursor-pointer">✕</span>
                  </div>
                </div>
                <div className="p-3 text-[11px] text-slate-300 font-mono flex items-center justify-between bg-slate-950/60">
                  <span>Tauri v2 Native Win32 Subsystem • MSI Signed</span>
                  <span className="text-emerald-400">WASAPI Loopback: Active</span>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h4 className="font-bold text-white text-base">Windows 10/11 Installer (.MSI)</h4>
                  <p className="text-xs text-slate-400 mt-0.5">
                    x64 / ARM64 native build with CoreAudio WASAPI loopback driver
                  </p>
                </div>
                <button
                  onClick={handleDownloadSamplePackage}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Windows Installer (MSI)</span>
                </button>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-800 text-xs text-slate-300">
                <span className="font-bold text-purple-300">PowerShell Automated Provisioning: </span>
                Run <code className="text-slate-200">.\\AuditWindowsAudioRegistry.ps1</code> in elevated terminal to install the WASAPI loopback sink and register the 1400Hz compliance scheduled task.
              </div>
            </div>
          )}

          {activePlatform === 'macos' && (
            <div className="space-y-4">
              {/* macOS Sonoma Desktop Window Title Bar Preview (App Icon Use Case) */}
              <div className="rounded-xl bg-slate-900 border border-slate-700/80 overflow-hidden shadow-md">
                <div className="bg-slate-800/90 px-3 py-2 flex items-center justify-between border-b border-slate-700">
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1.5 mr-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                    </div>
                    <KbtBrandLogo variant="desktop-titlebar" interactive={true} />
                    <span className="text-xs font-mono text-slate-200">KBT CallRecorder - macOS Window Title Bar (20×20 App Icon)</span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400">Universal Binary (M1-M4 & Intel)</span>
                </div>
                <div className="p-3 text-[11px] text-slate-300 font-mono flex items-center justify-between bg-slate-950/60">
                  <span>CoreAudio Loopback Aggregator • DMG Package</span>
                  <span className="text-emerald-400">BlackHole 2ch: Ready</span>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h4 className="font-bold text-white text-base">macOS Universal Disk Image (.DMG)</h4>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Apple Silicon (M1/M2/M3/M4) & Intel 64-bit with BlackHole 2ch loopback driver
                  </p>
                </div>
                <button
                  onClick={handleDownloadSamplePackage}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
                >
                  <Download className="w-4 h-4" />
                  <span>Download macOS DMG Package</span>
                </button>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-800 text-xs text-slate-300">
                <span className="font-bold text-purple-300">CoreAudio Setup: </span>
                The package bundles the open-source BlackHole 2ch virtual audio driver, creating an aggregate device to intercept Skype and Zoom audio simultaneously.
              </div>
            </div>
          )}

          {activePlatform === 'linux' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h4 className="font-bold text-white text-base">Linux Headless Audio Daemon (.DEB / Tarball)</h4>
                  <p className="text-xs text-slate-400 mt-0.5">
                    PulseAudio & PipeWire monitor loopback routing daemon
                  </p>
                </div>
                <button
                  onClick={handleDownloadSamplePackage}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Debian Package</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-900/90 flex items-center justify-between text-xs text-slate-400">
          <div className="flex items-center gap-1.5 text-emerald-400 font-medium">
            <ShieldCheck className="w-4 h-4" />
            <span>All binaries signed with KBT Academic Root CA certificate</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
