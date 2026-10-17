/**
 * Recording Presets Data & Configuration Architecture
 * Defines professional audio recording presets (Podcasting, Voice Memo, High-Fidelity Music, etc.)
 * with sample rates, bit depths, and Voice Activity Detection (VAD) parameters.
 */

export interface VadConfig {
  enabled: boolean;
  thresholdDb: number;        // Threshold in dB below which audio is classified as silence (-60dB to -12dB)
  silenceTimeoutMs: number;   // Milliseconds of silence before truncating or flagging
  speechHangoverMs: number;   // Milliseconds to maintain active recording after speech envelope decays
  mode: 'aggressive' | 'moderate' | 'gentle' | 'off';
  energySmoothing: number;    // Smoothing factor (0.0 to 1.0)
}

export interface RecordingPreset {
  id: string;
  name: string;
  category: 'podcast' | 'voicememo' | 'music' | 'interview' | 'courtroom' | 'custom';
  description: string;
  sampleRate: number;         // 16000, 22050, 44100, 48000, 96000, 192000 Hz
  bitDepth: 16 | 24 | 32;     // 16-bit PCM, 24-bit Studio PCM, 32-bit Float
  audioFormat: 'wav' | 'mp3' | 'opus';
  channels: 1 | 2;            // 1 = Mono, 2 = Stereo
  gainDb: number;             // Input preamp gain in dB
  agcEnabled: boolean;        // Automatic Gain Control
  noiseSuppression: boolean;  // Spectral background noise suppression
  vad: VadConfig;
  isBuiltIn: boolean;
  color: string;
  bgGradient: string;
  tag: string;
  recommendedFor: string;
  createdAt?: string;
  userId?: string;
}

export const DEFAULT_RECORDING_PRESETS: RecordingPreset[] = [
  {
    id: 'preset-podcasting',
    name: 'Podcasting',
    category: 'podcast',
    description: 'Broadcast-grade vocal clarity, dual-speaker stereo separation, and moderate silence gating for episodic production.',
    sampleRate: 48000,
    bitDepth: 24,
    audioFormat: 'wav',
    channels: 2,
    gainDb: 4.0,
    agcEnabled: true,
    noiseSuppression: true,
    vad: {
      enabled: true,
      thresholdDb: -32,
      silenceTimeoutMs: 1200,
      speechHangoverMs: 350,
      mode: 'moderate',
      energySmoothing: 0.85,
    },
    isBuiltIn: true,
    color: '#a855f7', // purple-500
    bgGradient: 'from-purple-950/40 via-purple-900/20 to-slate-900',
    tag: '48kHz • 24-bit • VAD -32dB',
    recommendedFor: 'Interviews, Co-hosted Podcasts, Remote Callers, YouTube Voiceovers',
  },
  {
    id: 'preset-voicememo',
    name: 'Voice Memo',
    category: 'voicememo',
    description: 'Lightweight, rapid-ingest dictation with aggressive VAD silence truncation and speech intelligibility enhancement.',
    sampleRate: 22050,
    bitDepth: 16,
    audioFormat: 'mp3',
    channels: 1,
    gainDb: 6.0,
    agcEnabled: true,
    noiseSuppression: true,
    vad: {
      enabled: true,
      thresholdDb: -22,
      silenceTimeoutMs: 800,
      speechHangoverMs: 200,
      mode: 'aggressive',
      energySmoothing: 0.7,
    },
    isBuiltIn: true,
    color: '#06b6d4', // cyan-500
    bgGradient: 'from-cyan-950/40 via-cyan-900/20 to-slate-900',
    tag: '22kHz • 16-bit Mono • VAD Fast',
    recommendedFor: 'Quick Thought Notes, Field Dictations, Hands-Free Voice Logs',
  },
  {
    id: 'preset-hifi-music',
    name: 'High-Fidelity Music',
    category: 'music',
    description: 'Mastering studio benchmark: 96kHz 32-bit floating point, transparent 0dB headroom, zero dynamic compression, and VAD bypass.',
    sampleRate: 96000,
    bitDepth: 32,
    audioFormat: 'wav',
    channels: 2,
    gainDb: 0.0,
    agcEnabled: false,
    noiseSuppression: false,
    vad: {
      enabled: false,
      thresholdDb: -55,
      silenceTimeoutMs: 3000,
      speechHangoverMs: 600,
      mode: 'off',
      energySmoothing: 0.95,
    },
    isBuiltIn: true,
    color: '#f59e0b', // amber-500
    bgGradient: 'from-amber-950/40 via-amber-900/20 to-slate-900',
    tag: '96kHz • 32-bit Float • VAD Off',
    recommendedFor: 'Acoustic Instruments, Studio Mastering, High-Dynamic Live Rehearsals',
  },
  {
    id: 'preset-interview-studio',
    name: 'Interview Studio',
    category: 'interview',
    description: 'CD standard quality with balanced channel isolation for journalistic cross-examination and conferencing.',
    sampleRate: 44100,
    bitDepth: 24,
    audioFormat: 'wav',
    channels: 2,
    gainDb: 3.0,
    agcEnabled: true,
    noiseSuppression: true,
    vad: {
      enabled: true,
      thresholdDb: -36,
      silenceTimeoutMs: 1500,
      speechHangoverMs: 400,
      mode: 'gentle',
      energySmoothing: 0.88,
    },
    isBuiltIn: true,
    color: '#10b981', // emerald-500
    bgGradient: 'from-emerald-950/40 via-emerald-900/20 to-slate-900',
    tag: '44.1kHz • 24-bit Stereo • Gentle VAD',
    recommendedFor: 'Journalism, Multi-party Remote Conferencing, Depositions',
  },
  {
    id: 'preset-courtroom-vault',
    name: 'Courtroom Legal Vault',
    category: 'courtroom',
    description: 'Evidentiary unbroken chain-of-custody capture with continuous room acoustic fidelity, 1400Hz compliance tone, and zero truncation.',
    sampleRate: 48000,
    bitDepth: 24,
    audioFormat: 'wav',
    channels: 2,
    gainDb: 2.5,
    agcEnabled: true,
    noiseSuppression: false,
    vad: {
      enabled: false,
      thresholdDb: -50,
      silenceTimeoutMs: 5000,
      speechHangoverMs: 1000,
      mode: 'off',
      energySmoothing: 0.9,
    },
    isBuiltIn: true,
    color: '#ec4899', // pink-500
    bgGradient: 'from-pink-950/40 via-pink-900/20 to-slate-900',
    tag: '48kHz • 24-bit Dual • 1400Hz Verified',
    recommendedFor: 'Legal Wiretaps, Compliance Audits, Regulatory Depositions',
  },
];

export const AVAILABLE_SAMPLE_RATES = [
  { value: 16000, label: '16,000 Hz (Standard PSTN Speech)' },
  { value: 22050, label: '22,050 Hz (Efficient Voice Memo)' },
  { value: 44100, label: '44,100 Hz (CD Audio Standard)' },
  { value: 48000, label: '48,000 Hz (Broadcast / Cinema Standard)' },
  { value: 96000, label: '96,000 Hz (High-Resolution Studio Master)' },
  { value: 192000, label: '192,000 Hz (Ultra Audiophile Archival)' },
];

export const AVAILABLE_BIT_DEPTHS = [
  { value: 16, label: '16-bit Integer PCM (96 dB Dynamic Range)' },
  { value: 24, label: '24-bit Integer PCM (144 dB Dynamic Range)' },
  { value: 32, label: '32-bit Floating Point (Unlimited Digital Headroom)' },
];

export const VAD_SENSITIVITY_MODES = [
  { value: 'off', label: 'Off / Continuous Capture (Never pause on silence)' },
  { value: 'gentle', label: 'Gentle (-36 dB, long 1500ms hangover)' },
  { value: 'moderate', label: 'Moderate (-32 dB, standard 1200ms hangover)' },
  { value: 'aggressive', label: 'Aggressive (-22 dB, fast 800ms silence truncation)' },
];
