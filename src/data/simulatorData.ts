/**
 * Structured Data, Configurations, and Metadata for Cube ACR Mobile Simulator
 * Centralizes caller profiles, avatars, legal geofences, and app routes.
 */

export interface CallerInfo {
  name: string;
  number: string;
  avatar: string;
  tag: string;
  scenario?: string;
  appType?: 'cellular' | 'whatsapp' | 'telegram' | 'skype' | 'wechat';
}

export const DEFAULT_CALLERS: Record<'cellular' | 'whatsapp' | 'telegram' | 'skype' | 'wechat', CallerInfo> = {
  cellular: {
    name: 'Dr. Marcus Vance',
    number: '+1 (415) 890-2194',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    tag: 'Carrier PSTN',
    scenario: 'Standard Carrier Telephony compliance conversation with 1400Hz periodic consent injection',
    appType: 'cellular'
  },
  whatsapp: {
    name: 'Elena Rostova (WhatsApp)',
    number: '+44 7700 900341',
    avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
    tag: 'WhatsApp VoIP',
    scenario: 'VoIP accessibility node extraction & zero-copy atomic ring buffer benchmarking',
    appType: 'whatsapp'
  },
  telegram: {
    name: 'Siddharth Patel (Telegram)',
    number: '@spatel_lead',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    tag: 'Telegram VoIP',
    scenario: 'Telegram encrypted call loopback verification and Web Audio channel isolation audit',
    appType: 'telegram'
  },
  skype: {
    name: 'Sofia Rodriguez (Skype)',
    number: 'live:sofia_global',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
    tag: 'Skype Audio',
    scenario: 'Cross-platform conference bridge evaluation & dual-channel stereo split test',
    appType: 'skype'
  },
  wechat: {
    name: 'Chen Wei (WeChat)',
    number: 'wxid_89849204',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
    tag: 'WeChat Voice',
    scenario: 'International voice packet latency check & Project Loom virtual thread mixing test',
    appType: 'wechat'
  },
};

export const AVATAR_PRESETS = [
  { label: 'Executive Lead', url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80' },
  { label: 'Systems Analyst', url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80' },
  { label: 'Legal Counsel', url: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80' },
  { label: 'Network Engineer', url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80' },
  { label: 'Senior Investigator', url: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80' },
];

export interface GeofenceZone {
  id: string;
  name: string;
  country: string;
  region: string;
  latitude: number;
  longitude: number;
  altitude: number;
  accuracy: number;
  consentLaw: 'all-party' | 'one-party' | 'strict-criminal';
  lawCitation: string;
  toneMandatory: boolean;
}

export const SIMULATED_GEOFENCES: GeofenceZone[] = [
  {
    id: 'us-ca',
    name: 'Silicon Valley / San Francisco PSTN',
    country: 'United States',
    region: 'California (US-CA)',
    latitude: 37.7749,
    longitude: -122.4194,
    altitude: 18.5,
    accuracy: 3.8,
    consentLaw: 'all-party',
    lawCitation: 'Cal. Penal Code § 632: All parties must consent. Periodic 1400Hz audible tone or clear verbal notice required.',
    toneMandatory: true,
  },
  {
    id: 'uk-london',
    name: 'London Central Gateway Tower',
    country: 'United Kingdom',
    region: 'England (UK)',
    latitude: 51.5074,
    longitude: -0.1278,
    altitude: 24.0,
    accuracy: 4.1,
    consentLaw: 'one-party',
    lawCitation: 'RIPA 2000 / Telecommunications Regs: One-party lawful for personal recording; business requires notification.',
    toneMandatory: false,
  },
  {
    id: 'de-berlin',
    name: 'Berlin Federal Telecommunications Node',
    country: 'Germany',
    region: 'Berlin (DE)',
    latitude: 52.5200,
    longitude: 13.4050,
    altitude: 34.2,
    accuracy: 2.5,
    consentLaw: 'strict-criminal',
    lawCitation: '§ 201 StGB: Strict non-public speech privacy. Unlawful recording is subject to imprisonment up to 3 years.',
    toneMandatory: true,
  },
  {
    id: 'us-ny',
    name: 'New York Financial Carrier Trunk',
    country: 'United States',
    region: 'New York (US-NY)',
    latitude: 40.7128,
    longitude: -74.0060,
    altitude: 10.0,
    accuracy: 5.0,
    consentLaw: 'one-party',
    lawCitation: 'NY Penal Law § 250.00: One-party consent jurisdiction for wiretap & electronic communications.',
    toneMandatory: false,
  },
  {
    id: 'jp-tokyo',
    name: 'Tokyo NTT Docomo Fiber Central',
    country: 'Japan',
    region: 'Tokyo (JP)',
    latitude: 35.6762,
    longitude: 139.6503,
    altitude: 40.0,
    accuracy: 3.0,
    consentLaw: 'one-party',
    lawCitation: 'Telecommunications Business Act: Single-party standard permitted; corporate dual-disclosure standard enforced.',
    toneMandatory: false,
  },
  {
    id: 'sg-cbd',
    name: 'Singapore Marina Bay Gateway',
    country: 'Singapore',
    region: 'Singapore (SG)',
    latitude: 1.3521,
    longitude: 103.8198,
    altitude: 15.0,
    accuracy: 2.2,
    consentLaw: 'all-party',
    lawCitation: 'PDPA 2012: Notice and consent mandatory for personal data and voice recordings.',
    toneMandatory: true,
  },
];

export const CALL_SCENARIO_PRESETS = [
  { id: 'voip-acc', label: 'VoIP Accessibility & AAudio buffer stress test', text: 'VoIP Accessibility & AAudio buffer stress test' },
  { id: 'beep-audit', label: 'Periodic 1400Hz compliance tone confirmation', text: 'Periodic 1400Hz compliance tone confirmation' },
  { id: 'legal-disc', label: 'Legal consent wiretap disclosure verification', text: 'Legal consent wiretap disclosure verification' },
  { id: 'sec-brief', label: 'High-priority security incident briefing', text: 'High-priority security incident briefing' },
  { id: 'carrier-test', label: 'Standard Cellular PSTN loopback quality test', text: 'Standard Cellular PSTN loopback quality test' },
];

export const PRESET_CALL_TAGS = [
  'Work',
  'Personal',
  'Urgent',
  'Legal',
  'Finance',
  'Client',
  'Follow-up'
] as const;

export function getTagBadgeStyle(tag: string): { bg: string; text: string; border: string; dot: string } {
  switch (tag.toLowerCase()) {
    case 'urgent':
      return { bg: 'bg-rose-500/15', text: 'text-rose-300', border: 'border-rose-500/30', dot: 'bg-rose-400' };
    case 'work':
      return { bg: 'bg-blue-500/15', text: 'text-blue-300', border: 'border-blue-500/30', dot: 'bg-blue-400' };
    case 'personal':
      return { bg: 'bg-emerald-500/15', text: 'text-emerald-300', border: 'border-emerald-500/30', dot: 'bg-emerald-400' };
    case 'legal':
      return { bg: 'bg-amber-500/15', text: 'text-amber-300', border: 'border-amber-500/30', dot: 'bg-amber-400' };
    case 'finance':
      return { bg: 'bg-teal-500/15', text: 'text-teal-300', border: 'border-teal-500/30', dot: 'bg-teal-400' };
    case 'client':
      return { bg: 'bg-cyan-500/15', text: 'text-cyan-300', border: 'border-cyan-500/30', dot: 'bg-cyan-400' };
    case 'follow-up':
      return { bg: 'bg-purple-500/15', text: 'text-purple-300', border: 'border-purple-500/30', dot: 'bg-purple-400' };
    default:
      return { bg: 'bg-slate-800', text: 'text-slate-300', border: 'border-slate-700', dot: 'bg-slate-400' };
  }
}

export const APP_INGESTION_ROUTES = [
  { id: 'cellular', label: 'Cellular', color: 'text-purple-400', border: 'border-purple-500/40', tag: 'Carrier PSTN' },
  { id: 'whatsapp', label: 'WhatsApp', color: 'text-emerald-400', border: 'border-emerald-500/40', tag: 'WhatsApp VoIP' },
  { id: 'telegram', label: 'Telegram', color: 'text-sky-400', border: 'border-sky-500/40', tag: 'Telegram VoIP' },
  { id: 'skype', label: 'Skype', color: 'text-blue-400', border: 'border-blue-500/40', tag: 'Skype Audio' },
  { id: 'wechat', label: 'WeChat', color: 'text-green-500', border: 'border-green-500/40', tag: 'WeChat Voice' },
] as const;

export const INITIAL_SEED_RECORDINGS = [
  {
    id: 'CALL-2026-X99',
    callerName: 'Elena Rostova (WhatsApp)',
    callerNumber: '+44 7700 900341',
    appType: 'whatsapp' as const,
    durationSeconds: 32,
    timestamp: 'Today, 09:24 AM',
    complianceMode: '1400hz' as const,
    beepsInjected: 3,
    sha256Checksum: '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08',
    audioFormat: 'opus' as const,
    encryptionStatus: 'aes256' as const,
    callDirection: 'incoming' as const,
    tags: ['Work', 'Urgent'],
    geolocation: {
      latitude: 51.5074,
      longitude: -0.1278,
      region: 'London, UK (Cellular Gateway Node)',
      regionName: 'London, UK (Cellular Gateway Node)',
      altitude: 24.0,
      accuracy: 3.8,
    },
    transcript: [
      { speaker: 'Local Speaker', text: 'Hi Elena! Just verifying our VoIP accessibility recording.', time: '00:02' },
      { speaker: 'Remote Caller', text: 'Hey! The 1400Hz intermittent compliance beep was audible and clear.', time: '00:06' },
      { speaker: 'Local Speaker', text: 'Great, the AAudio capture buffer is streaming without frame drops.', time: '00:15' },
      { speaker: 'Remote Caller', text: 'Ready to submit Milestone 1 and 2 to the university portal.', time: '00:26' },
    ],
  },
  {
    id: 'CALL-2026-Y42',
    callerName: 'Dr. Marcus Vance',
    callerNumber: '+1 (415) 890-2194',
    appType: 'cellular' as const,
    durationSeconds: 24,
    timestamp: 'Yesterday, 04:15 PM',
    complianceMode: 'verbal' as const,
    beepsInjected: 0,
    sha256Checksum: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    audioFormat: 'wav' as const,
    encryptionStatus: 'zkp_vault' as const,
    callDirection: 'outgoing' as const,
    tags: ['Legal', 'Client', 'Work'],
    geolocation: {
      latitude: 37.7749,
      longitude: -122.4194,
      region: 'San Francisco, CA (GPS High-Accuracy)',
      regionName: 'San Francisco, CA (GPS High-Accuracy)',
      altitude: 18.5,
      accuracy: 2.1,
    },
    transcript: [
      { speaker: 'Local Speaker', text: 'Notice: This cellular call is being recorded for legal compliance.', time: '00:01' },
      { speaker: 'Remote Caller', text: 'Consent noted. Looking forward to reviewing the Rust-Java FFI bridge.', time: '00:05' },
      { speaker: 'Local Speaker', text: 'Sending the S3 chunk streaming specs via Go backend now.', time: '00:14' },
    ],
  },
  {
    id: 'CALL-2026-T18',
    callerName: 'Siddharth Patel (Telegram)',
    callerNumber: '@spatel_lead',
    appType: 'telegram' as const,
    durationSeconds: 45,
    timestamp: 'Oct 14, 11:10 AM',
    complianceMode: '1400hz' as const,
    beepsInjected: 4,
    sha256Checksum: 'd7a8fbb307d7809469ca9abcb0082e4f8d5651e46d3cdb762d02d0bf37c9e592',
    audioFormat: 'opus' as const,
    encryptionStatus: 'aes256' as const,
    callDirection: 'incoming' as const,
    tags: ['Work', 'Follow-up'],
    geolocation: {
      latitude: 52.5200,
      longitude: 13.4050,
      region: 'Berlin (DE) Telecommunications Node',
      regionName: 'Berlin (DE) Telecommunications Node',
      altitude: 34.2,
      accuracy: 2.5,
    },
    transcript: [
      { speaker: 'Local Speaker', text: 'Auditing Telegram Web Audio loopback buffer latency.', time: '00:03' },
      { speaker: 'Remote Caller', text: 'Tone received at 1400Hz frequency. Audio packets synchronized.', time: '00:11' },
      { speaker: 'Local Speaker', text: 'Passing raw PCM chunks to Java Project Loom virtual thread mixer.', time: '00:22' },
    ],
  },
  {
    id: 'CALL-2026-S77',
    callerName: 'Sofia Rodriguez (Skype)',
    callerNumber: 'live:sofia_global',
    appType: 'skype' as const,
    durationSeconds: 38,
    timestamp: 'Oct 13, 02:40 PM',
    complianceMode: '1400hz' as const,
    beepsInjected: 3,
    sha256Checksum: '8c6976e5b5410415bde908bd4dee15dfb167a9c873fc4bb8a81f6f2ab448a918',
    audioFormat: 'wav' as const,
    encryptionStatus: 'aes256' as const,
    callDirection: 'outgoing' as const,
    tags: ['Personal', 'Follow-up'],
    geolocation: {
      latitude: 40.7128,
      longitude: -74.0060,
      region: 'New York (US-NY) Carrier Trunk',
      regionName: 'New York (US-NY) Carrier Trunk',
      altitude: 10.0,
      accuracy: 5.0,
    },
    transcript: [
      { speaker: 'Local Speaker', text: 'Testing cross-platform stereo channel separation matrix.', time: '00:02' },
      { speaker: 'Remote Caller', text: 'Left channel is isolated to Local, Right channel to Remote.', time: '00:14' },
    ],
  },
  {
    id: 'CALL-2026-W33',
    callerName: 'Chen Wei (WeChat)',
    callerNumber: 'wxid_89849204',
    appType: 'wechat' as const,
    durationSeconds: 19,
    timestamp: 'Oct 12, 06:12 PM',
    complianceMode: 'none' as const,
    beepsInjected: 0,
    sha256Checksum: '315eb115d98fbadc1a17e937b9d525959ddca01bb2f4158654f7f62a6a0f95a6',
    audioFormat: 'opus' as const,
    encryptionStatus: 'unencrypted' as const,
    callDirection: 'incoming' as const,
    tags: ['Finance', 'Work'],
    geolocation: {
      latitude: 1.3521,
      longitude: 103.8198,
      region: 'Singapore (SG) Gateway',
      regionName: 'Singapore (SG) Gateway',
      altitude: 15.0,
      accuracy: 2.2,
    },
    transcript: [
      { speaker: 'Local Speaker', text: 'Checking single-party compliance standard in Asia-Pacific region.', time: '00:02' },
      { speaker: 'Remote Caller', text: 'Latency under 8ms. Audio ring buffer stable.', time: '00:08' },
    ],
  },
];

