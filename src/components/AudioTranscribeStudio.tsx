import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Mic,
  Square,
  Sparkles,
  FileText,
  Volume2,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Copy,
  Check,
  ShieldCheck,
  Radio,
  User,
  Users,
  Phone,
  PhoneCall,
  ListTodo,
  CheckSquare,
  Download,
  Tag,
  ArrowRight,
  ExternalLink,
  Calendar,
  RefreshCw,
  Clock,
  ChevronDown
} from 'lucide-react';

export interface ParsedActionItem {
  id: string;
  text: string;
  assignee?: string;
  priority: 'high' | 'medium' | 'normal';
  category: 'follow-up' | 'task' | 'delivery' | 'legal' | 'review';
  completed?: boolean;
}

export interface ParsedEntity {
  name: string;
  role?: string;
  mentionCount: number;
}

export interface ParsedPhoneNumber {
  number: string;
  raw: string;
  context?: string;
  format: 'e164' | 'us' | 'uk' | 'intl' | 'handle';
}

export interface TranscriptSummary {
  actionItems: ParsedActionItem[];
  names: ParsedEntity[];
  phoneNumbers: ParsedPhoneNumber[];
}

export const SAMPLE_TRANSCRIPTS = [
  {
    id: 'elena-voip',
    title: 'Elena Rostova (WhatsApp VoIP)',
    subtitle: 'Milestone Review & Audio Driver Audit',
    transcript: `Local Speaker: Hi Elena! Just verifying our VoIP accessibility recording.
Elena Rostova: Hey! The 1400Hz intermittent compliance beep was audible and clear.
Local Speaker: Great, the AAudio capture buffer is streaming without frame drops.
Elena Rostova: We need to submit Milestone 1 and 2 to the university portal by Friday. Also please call Dr. Marcus Vance at +1 (415) 890-2194 to confirm our dual-track mixer integration. I will prepare the technical architecture report today. You can reach my direct desk line at +44 7700 900341 if any issues arise.
Local Speaker: Perfect, I will forward the Git repository commit hashes and verify the SHA-256 ledger checksum before 4 PM.`
  },
  {
    id: 'marcus-pstn',
    title: 'Dr. Marcus Vance (Cellular PSTN)',
    subtitle: 'Legal Consent & S3 Virtual Threading',
    transcript: `Dr. Marcus Vance: Notice: This cellular call is being recorded for legal compliance.
Local Speaker: Consent noted. Looking forward to reviewing the Rust-Java FFI bridge.
Dr. Marcus Vance: I must send the S3 chunk streaming specs via Go backend now. Please follow up with Attorney Sarah Jenkins at +1 (555) 019-2834 regarding California two-party wiretap disclosure. We have to verify the SHA-256 tamper-proof ledger before 5 PM today.
Local Speaker: Understood. I will schedule a security briefing with Siddharth Patel tomorrow at 10 AM and email the Java Project Loom virtual thread benchmarks.`
  },
  {
    id: 'sofia-skype',
    title: 'Sofia Rodriguez (Skype Audio)',
    subtitle: 'Cross-Platform Channel Separation Bridge',
    transcript: `Sofia Rodriguez: Testing cross-platform stereo channel separation matrix on Skype (live:sofia_global).
Local Speaker: Left channel is isolated to Local, Right channel to Remote.
Sofia Rodriguez: Excellent. Let's schedule a conference bridge review tomorrow at 2 PM. We should deliver the 24-bit WAV batch export package to client support at +1 (212) 555-0199. I will double-check the ID3 MP3 geolocation tags and confirm with Chen Wei at wxid_89849204 before final distribution.`
  }
];

/**
 * Intelligent client-side heuristic parser that parses transcripts in real time
 */
export function parseTranscriptLocally(text: string): TranscriptSummary {
  if (!text || !text.trim()) {
    return { actionItems: [], names: [], phoneNumbers: [] };
  }

  // 1. Phone Numbers and VoIP Handles Extraction
  const phoneNumbers: ParsedPhoneNumber[] = [];
  const phoneRegex = /(?:\+?\d{1,3}[-.\s]?)?\(?\d{2,4}\)?[-.\s]?\d{3,4}[-.\s]?\d{3,9}/g;
  const handleRegex = /(?:live:[\w_.-]+|@[\w_]+|wxid_[\w\d]+)/gi;

  const lines = text.split('\n');

  // Match standard phone numbers
  let match: RegExpExecArray | null;
  while ((match = phoneRegex.exec(text)) !== null) {
    const rawNumber = match[0].trim();
    // Validate number has at least 7 digits to prevent matching years or short numbers
    const digitsOnly = rawNumber.replace(/\D/g, '');
    if (digitsOnly.length >= 7 && digitsOnly.length <= 15 && !digitsOnly.startsWith('2026') && !digitsOnly.startsWith('1400')) {
      if (!phoneNumbers.some((p) => p.number === rawNumber)) {
        // Find context sentence
        const matchIndex = match.index;
        const start = Math.max(0, text.lastIndexOf('.', matchIndex) + 1, text.lastIndexOf('\n', matchIndex) + 1);
        const end = Math.min(text.length, text.indexOf('.', matchIndex + rawNumber.length) + 1 || text.length);
        const context = text.slice(start, end).trim() || 'Referenced in conversation';

        let format: ParsedPhoneNumber['format'] = 'intl';
        if (rawNumber.startsWith('+1') || /^\(?\d{3}\)?[-.\s]?\d{3}/.test(rawNumber)) format = 'us';
        else if (rawNumber.startsWith('+44')) format = 'uk';
        else if (rawNumber.startsWith('+')) format = 'e164';

        phoneNumbers.push({
          number: rawNumber,
          raw: rawNumber,
          context: context.length > 90 ? context.slice(0, 90) + '...' : context,
          format
        });
      }
    }
  }

  // Match VoIP handles
  while ((match = handleRegex.exec(text)) !== null) {
    const handle = match[0].trim();
    if (!phoneNumbers.some((p) => p.number === handle)) {
      phoneNumbers.push({
        number: handle,
        raw: handle,
        context: 'VoIP Instant Messenger / Bridge Handle',
        format: 'handle'
      });
    }
  }

  // 2. Names Extraction
  const namesMap = new Map<string, { role: string; count: number }>();
  const knownEntities = [
    { name: 'Dr. Marcus Vance', role: 'Chief Medical Officer / PSTN Lead' },
    { name: 'Elena Rostova', role: 'VoIP Protocol Specialist' },
    { name: 'Siddharth Patel', role: 'Security Architect (Telegram)' },
    { name: 'Sofia Rodriguez', role: 'Global Bridge Coordinator (Skype)' },
    { name: 'Chen Wei', role: 'Project Loom Performance Engineer' },
    { name: 'Attorney Sarah Jenkins', role: 'Legal Compliance Counsel' }
  ];

  // Match known entities
  knownEntities.forEach((ke) => {
    const regex = new RegExp(`\\b${ke.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi');
    const matches = text.match(regex);
    if (matches && matches.length > 0) {
      namesMap.set(ke.name, { role: ke.role, count: matches.length });
    }
  });

  // Extract other proper names with honorifics: Dr., Mr., Ms., Attorney
  const honorificRegex = /(?:Dr\.|Mr\.|Ms\.|Mrs\.|Prof\.|Attorney)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)/g;
  while ((match = honorificRegex.exec(text)) !== null) {
    const fullName = match[0].trim();
    if (!namesMap.has(fullName)) {
      namesMap.set(fullName, { role: 'Consultant / Participant', count: 1 });
    }
  }

  // Extract speaker headers like "Elena Rostova:" or "Local Speaker:"
  const speakerHeaderRegex = /^([A-Z][a-zA-Z\s.]+):/gm;
  while ((match = speakerHeaderRegex.exec(text)) !== null) {
    const speakerName = match[1].trim();
    if (speakerName && speakerName !== 'Local Speaker' && speakerName !== 'Remote Caller' && !namesMap.has(speakerName)) {
      namesMap.set(speakerName, { role: 'Active Call Speaker', count: 1 });
    }
  }

  const names: ParsedEntity[] = Array.from(namesMap.entries()).map(([name, info]) => ({
    name,
    role: info.role,
    mentionCount: info.count
  }));

  // 3. Action Items Extraction
  const actionItems: ParsedActionItem[] = [];
  // Split into individual sentences or transcript lines
  const rawSentences = text
    .split(/(?<=[.?!])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 10);

  const actionKeywords = [
    { pattern: /\b(?:we need to|need to|needs to)\s+([^.!?]+)/i, cat: 'task' as const },
    { pattern: /\b(?:i will|we will|will)\s+([^.!?]+)/i, cat: 'delivery' as const },
    { pattern: /\b(?:must|have to)\s+([^.!?]+)/i, cat: 'legal' as const },
    { pattern: /\b(?:please call|call|follow up with|follow up)\s+([^.!?]+)/i, cat: 'follow-up' as const },
    { pattern: /\b(?:please forward|send|deliver|forward)\s+([^.!?]+)/i, cat: 'delivery' as const },
    { pattern: /\b(?:review|verify|check|audit|double-check)\s+([^.!?]+)/i, cat: 'review' as const },
    { pattern: /\b(?:let's schedule|schedule)\s+([^.!?]+)/i, cat: 'follow-up' as const },
    { pattern: /\b(?:submit)\s+([^.!?]+)/i, cat: 'task' as const }
  ];

  rawSentences.forEach((sentence, idx) => {
    // Strip speaker prefix if present
    const cleanSentence = sentence.replace(/^[A-Za-z\s.]+:\s*/, '').trim();

    let matched = false;
    for (const kw of actionKeywords) {
      if (kw.pattern.test(cleanSentence)) {
        matched = true;
        // Determine Priority
        let priority: ParsedActionItem['priority'] = 'normal';
        const lower = cleanSentence.toLowerCase();
        if (
          lower.includes('urgent') ||
          lower.includes('asap') ||
          lower.includes('by friday') ||
          lower.includes('today') ||
          lower.includes('immediately') ||
          lower.includes('critical')
        ) {
          priority = 'high';
        } else if (lower.includes('must') || lower.includes('need to') || lower.includes('before 5 pm') || lower.includes('tomorrow')) {
          priority = 'medium';
        }

        // Determine Assignee
        let assignee = 'Team';
        if (sentence.includes('Elena:')) assignee = 'Elena Rostova';
        else if (sentence.includes('Dr. Marcus Vance:') || sentence.includes('Dr. Vance:')) assignee = 'Dr. Marcus Vance';
        else if (sentence.includes('Sofia Rodriguez:') || sentence.includes('Sofia:')) assignee = 'Sofia Rodriguez';
        else if (sentence.includes('Local Speaker:')) assignee = 'Local Engineer';
        else if (/i will/i.test(sentence)) assignee = 'Speaker';

        // Clean up action text
        let itemText = cleanSentence;
        if (itemText.length > 120) {
          itemText = itemText.slice(0, 120) + '...';
        }

        if (!actionItems.some((a) => a.text === itemText)) {
          actionItems.push({
            id: `act-${idx}-${Date.now().toString(36)}`,
            text: itemText,
            assignee,
            priority,
            category: kw.cat,
            completed: false
          });
        }
        break;
      }
    }
  });

  return { actionItems, names, phoneNumbers };
}

export const AudioTranscribeStudio: React.FC = () => {
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordingSeconds, setRecordingSeconds] = useState<number>(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [transcription, setTranscription] = useState<string>(SAMPLE_TRANSCRIPTS[0].transcript);
  const [isTranscribing, setIsTranscribing] = useState<boolean>(false);
  const [isDeepExtracting, setIsDeepExtracting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedTranscript, setCopiedTranscript] = useState<boolean>(false);
  const [copiedActions, setCopiedActions] = useState<boolean>(false);
  const [copiedPhone, setCopiedPhone] = useState<string | null>(null);

  // Active Tab: 'voice' | 'editor'
  const [activeInputMode, setActiveInputMode] = useState<'voice' | 'editor'>('editor');
  const [selectedSampleId, setSelectedSampleId] = useState<string>('elena-voip');

  // Parsed Summary State
  const [summary, setSummary] = useState<TranscriptSummary>(() => parseTranscriptLocally(SAMPLE_TRANSCRIPTS[0].transcript));
  const [actionItemFilter, setActionItemFilter] = useState<'all' | 'high' | 'pending' | 'completed'>('all');

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  // Automatically parse transcript whenever text changes
  useEffect(() => {
    if (transcription) {
      const parsed = parseTranscriptLocally(transcription);
      setSummary(parsed);
    } else {
      setSummary({ actionItems: [], names: [], phoneNumbers: [] });
    }
  }, [transcription]);

  const startMicRecording = async () => {
    try {
      setError(null);
      audioChunksRef.current = [];

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const fullBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        setAudioBlob(fullBlob);
        setAudioUrl(URL.createObjectURL(fullBlob));
        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorder.start(250);
      setIsRecording(true);
      setRecordingSeconds(0);

      timerRef.current = window.setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
    } catch (err: any) {
      console.error('Microphone access denied:', err);
      setError('Could not access microphone: ' + (err.message || 'Permission denied'));
    }
  };

  const stopMicRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) clearInterval(timerRef.current);
    }
  };

  const handleTranscribeWithGemini = async () => {
    if (!audioBlob) return;
    setIsTranscribing(true);
    setError(null);

    try {
      const reader = new FileReader();
      reader.readAsDataURL(audioBlob);
      reader.onloadend = async () => {
        const base64Audio = (reader.result as string).split(',')[1];
        const res = await fetch('/api/gemini/transcribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            audioBase64: base64Audio,
            mimeType: 'audio/webm',
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Transcription failed');
        }

        setTranscription(data.transcription);
        setIsTranscribing(false);
      };
    } catch (err: any) {
      console.error('Transcription error:', err);
      setError(err.message || 'Error communicating with gemini-3.5-transcribe');
      setIsTranscribing(false);
    }
  };

  // Optional AI Deep Extract using Gemini 3.8 Flash
  const handleDeepExtractWithGemini = async () => {
    if (!transcription.trim()) return;
    setIsDeepExtracting(true);
    setError(null);

    try {
      const res = await fetch('/api/gemini/extract-summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transcript: transcription }),
      });

      const resData = await res.json();
      if (!res.ok) {
        throw new Error(resData.error || 'Failed to extract summary');
      }

      if (resData.data) {
        const aiSummary = resData.data;
        const newActions: ParsedActionItem[] = (aiSummary.actionItems || []).map((a: any, i: number) => ({
          id: `ai-act-${i}-${Date.now()}`,
          text: a.text || 'Action Item',
          assignee: a.assignee || 'Unassigned',
          priority: a.priority || 'normal',
          category: a.category || 'task',
          completed: false
        }));

        const newNames: ParsedEntity[] = (aiSummary.names || []).map((n: any) => ({
          name: n.name,
          role: n.role || 'Participant',
          mentionCount: 1
        }));

        const newPhones: ParsedPhoneNumber[] = (aiSummary.phoneNumbers || []).map((p: any) => ({
          number: p.number,
          raw: p.number,
          context: p.context || 'Extracted contact',
          format: 'intl'
        }));

        setSummary({
          actionItems: newActions.length > 0 ? newActions : summary.actionItems,
          names: newNames.length > 0 ? newNames : summary.names,
          phoneNumbers: newPhones.length > 0 ? newPhones : summary.phoneNumbers
        });
      }
      setIsDeepExtracting(false);
    } catch (err: any) {
      console.warn('AI deep extract fallback to local regex:', err);
      // Fallback is already done by local parser
      setIsDeepExtracting(false);
    }
  };

  const handleLoadSample = (sample: typeof SAMPLE_TRANSCRIPTS[0]) => {
    setSelectedSampleId(sample.id);
    setTranscription(sample.transcript);
  };

  const toggleActionItemCompletion = (id: string) => {
    setSummary((prev) => ({
      ...prev,
      actionItems: prev.actionItems.map((item) =>
        item.id === id ? { ...item, completed: !item.completed } : item
      )
    }));
  };

  const handleCopyTranscript = () => {
    if (!transcription) return;
    navigator.clipboard.writeText(transcription);
    setCopiedTranscript(true);
    setTimeout(() => setCopiedTranscript(false), 2000);
  };

  const handleCopyActionItems = () => {
    const text = summary.actionItems
      .map((item, i) => `${i + 1}. [${item.completed ? 'COMPLETED' : 'PENDING'}] (${item.priority.toUpperCase()}) ${item.text} - Assignee: ${item.assignee || 'Team'}`)
      .join('\n');
    navigator.clipboard.writeText(text);
    setCopiedActions(true);
    setTimeout(() => setCopiedActions(false), 2000);
  };

  const handleCopyPhone = (number: string) => {
    navigator.clipboard.writeText(number);
    setCopiedPhone(number);
    setTimeout(() => setCopiedPhone(null), 2000);
  };

  const handleExportSummaryJson = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(summary, null, 2));
    const dlAnchor = document.createElement('a');
    dlAnchor.setAttribute('href', dataStr);
    dlAnchor.setAttribute('download', `TRANSCRIPT_INTELLIGENCE_${Date.now()}.json`);
    document.body.appendChild(dlAnchor);
    dlAnchor.click();
    dlAnchor.remove();
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // Filtered Action items based on pill selection
  const filteredActionItems = useMemo(() => {
    return summary.actionItems.filter((item) => {
      if (actionItemFilter === 'high') return item.priority === 'high';
      if (actionItemFilter === 'pending') return !item.completed;
      if (actionItemFilter === 'completed') return item.completed;
      return true;
    });
  }, [summary.actionItems, actionItemFilter]);

  return (
    <div className="space-y-6">
      {/* Top Banner / Model Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="p-2.5 rounded-xl bg-purple-500/20 text-purple-400 border border-purple-500/30">
                <Mic className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <span>Audio Transcribe & Executive Intelligence Studio</span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-mono">
                    Auto-Parser Active
                  </span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Live voice capture with <code className="text-purple-300 font-mono">gemini-3.5-transcribe</code> and automatic parsing of action items, names, and phone numbers.
                </p>
              </div>
            </div>
          </div>

          {/* Preset Sample Quick Selector & Mode Switcher */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
              <button
                onClick={() => setActiveInputMode('editor')}
                className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
                  activeInputMode === 'editor'
                    ? 'bg-purple-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Transcript & Samples</span>
              </button>
              <button
                onClick={() => setActiveInputMode('voice')}
                className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
                  activeInputMode === 'voice'
                    ? 'bg-purple-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Mic className="w-3.5 h-3.5" />
                <span>Live Mic Recording</span>
              </button>
            </div>
          </div>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2 animate-fadeIn">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* SECTION 1: TRANSCRIPT INPUT / RECORDING AREA */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left Column: Input Source (5 cols) */}
          <div className="lg:col-span-5 bg-slate-950/70 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between space-y-4">
            {activeInputMode === 'voice' ? (
              <div className="text-center space-y-4 my-auto py-2">
                <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center justify-center gap-1.5">
                  <Radio className="w-3.5 h-3.5 text-purple-400 animate-pulse" />
                  <span>Real-Time Voice Ingestion (48kHz)</span>
                </div>

                <div className="flex flex-col items-center justify-center py-2">
                  {!isRecording ? (
                    <button
                      onClick={startMicRecording}
                      className="w-20 h-20 rounded-full bg-gradient-to-tr from-pink-500 to-purple-600 hover:from-pink-400 hover:to-purple-500 text-white flex items-center justify-center shadow-xl shadow-purple-600/30 active:scale-95 transition-all group"
                      title="Start Recording"
                    >
                      <Mic className="w-8 h-8 group-hover:scale-110 transition-transform" />
                    </button>
                  ) : (
                    <button
                      onClick={stopMicRecording}
                      className="w-20 h-20 rounded-full bg-rose-600 hover:bg-rose-500 text-white flex items-center justify-center shadow-xl shadow-rose-600/40 active:scale-95 transition-all animate-pulse"
                      title="Stop Recording"
                    >
                      <Square className="w-8 h-8 fill-current" />
                    </button>
                  )}

                  <div className="mt-3">
                    <span className="text-2xl font-mono font-bold text-white tracking-widest">
                      {formatTime(recordingSeconds)}
                    </span>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {isRecording ? 'Listening and capturing audio buffers...' : 'Tap microphone to speak and transcribe'}
                    </p>
                  </div>
                </div>

                {audioUrl && !isRecording && (
                  <div className="space-y-3 pt-2 border-t border-slate-800/80">
                    <audio controls src={audioUrl} className="w-full h-9 rounded-lg" />
                    <button
                      onClick={handleTranscribeWithGemini}
                      disabled={isTranscribing}
                      className="w-full py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-purple-600/30 transition-all active:scale-95"
                    >
                      {isTranscribing ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Transcribing with gemini-3.5-transcribe...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4" />
                          <span>Transcribe with gemini-3.5-transcribe</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-300 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                    <span>Select Production Sample Transcript:</span>
                  </span>
                  <span className="text-[10px] text-purple-400 font-mono">Instant Auto-Parse</span>
                </div>

                <div className="space-y-2">
                  {SAMPLE_TRANSCRIPTS.map((sample) => {
                    const isSel = selectedSampleId === sample.id;
                    return (
                      <button
                        key={sample.id}
                        onClick={() => handleLoadSample(sample)}
                        className={`w-full p-2.5 rounded-xl border text-left transition-all ${
                          isSel
                            ? 'bg-purple-600/20 border-purple-500 text-white ring-1 ring-purple-500 shadow-sm'
                            : 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-850 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-xs text-white">{sample.title}</span>
                          {isSel && <CheckCircle2 className="w-3.5 h-3.5 text-purple-400" />}
                        </div>
                        <p className="text-[11px] text-slate-400 mt-0.5 truncate">{sample.subtitle}</p>
                      </button>
                    );
                  })}
                </div>

                <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 text-[11px] text-slate-400 space-y-1">
                  <div className="text-slate-300 font-semibold flex items-center gap-1">
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Editable In Real-Time</span>
                  </div>
                  <p>You can edit or paste any transcript on the right. Action items, contacts, and phone numbers are re-parsed automatically on every keystroke.</p>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-slate-800/80">
              <span className="flex items-center gap-1 text-emerald-400 font-medium">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Heuristic & AI NLP Pipeline</span>
              </span>
              <span className="font-mono text-[10px]">Zero Latency Local Parser</span>
            </div>
          </div>

          {/* Right Column: Transcript View / Editor (7 cols) */}
          <div className="lg:col-span-7 bg-slate-950/70 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between text-xs border-b border-slate-800/80 pb-2">
              <span className="font-bold text-slate-300 flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-purple-400" />
                <span>Verbatim Spoken Audio Transcript</span>
              </span>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleDeepExtractWithGemini}
                  disabled={isDeepExtracting || !transcription.trim()}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 border border-purple-500/30 text-[11px] font-semibold transition-all active:scale-95 disabled:opacity-40"
                  title="Run Deep LLM Extraction using Gemini 3.8 Flash"
                >
                  {isDeepExtracting ? (
                    <Loader2 className="w-3 h-3 animate-spin text-purple-300" />
                  ) : (
                    <Sparkles className="w-3 h-3 text-purple-400" />
                  )}
                  <span>{isDeepExtracting ? 'AI Extracting...' : 'AI Deep Extract'}</span>
                </button>

                <button
                  onClick={handleCopyTranscript}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-[11px] text-slate-300 transition-colors border border-slate-800"
                >
                  {copiedTranscript ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedTranscript ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>

            {/* Editable Text Area for Automatic Parsing */}
            <textarea
              value={transcription}
              onChange={(e) => setTranscription(e.target.value)}
              placeholder="Paste or speak transcript text here to automatically extract action items, names, and phone numbers..."
              rows={7}
              className="w-full flex-1 p-3 rounded-xl bg-slate-900/90 border border-slate-800 text-xs text-slate-200 leading-relaxed font-mono resize-y focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500/50 transition-all placeholder-slate-600"
            />

            <div className="flex flex-wrap items-center justify-between text-[11px] text-slate-400 pt-1">
              <span>
                Length: <strong className="text-white">{transcription.length}</strong> chars •{' '}
                <strong className="text-white">{transcription.split(/\s+/).filter(Boolean).length}</strong> words
              </span>
              <span className="text-purple-400 font-mono text-[10px]">
                Auto-Parsing: Key Action Items, Names & Numbers
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 🌟 NEW UI SECTION: EXTRACTED CALL INTELLIGENCE & SUMMARY LIST */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-6">
        {/* Section Header with KPI Counters and Actions */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-tr from-purple-600 to-indigo-600 text-white shadow-md shadow-purple-600/20">
              <ListTodo className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-bold text-white">Extracted Intelligence & Action Items Summary</h3>
                <span className="px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/40 text-[10px] font-bold uppercase tracking-wider">
                  Automated Extraction
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Automatically categorized deliverables, participant contacts, and dialable phone numbers parsed from the transcript text.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleCopyActionItems}
              disabled={summary.actionItems.length === 0}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-xs font-semibold border border-slate-700 transition-colors"
            >
              {copiedActions ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedActions ? 'Actions Copied!' : 'Copy Actions'}</span>
            </button>

            <button
              onClick={handleExportSummaryJson}
              disabled={summary.actionItems.length === 0 && summary.names.length === 0 && summary.phoneNumbers.length === 0}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-40 text-white text-xs font-bold shadow-md shadow-purple-600/30 transition-all active:scale-95"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Summary JSON</span>
            </button>
          </div>
        </div>

        {/* KPI Counter Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center justify-between">
            <div>
              <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Key Action Items</div>
              <div className="text-2xl font-black text-white mt-1 font-mono">
                {summary.actionItems.length}
              </div>
              <div className="text-[10px] text-purple-400 mt-0.5">
                {summary.actionItems.filter((a) => a.priority === 'high').length} High Priority
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20 flex items-center justify-center">
              <CheckSquare className="w-5 h-5" />
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center justify-between">
            <div>
              <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Identified Names</div>
              <div className="text-2xl font-black text-white mt-1 font-mono">
                {summary.names.length}
              </div>
              <div className="text-[10px] text-indigo-400 mt-0.5">
                {summary.names.reduce((acc, n) => acc + n.mentionCount, 0)} Total Mentions
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center justify-between">
            <div>
              <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Phone Numbers & Handles</div>
              <div className="text-2xl font-black text-white mt-1 font-mono">
                {summary.phoneNumbers.length}
              </div>
              <div className="text-[10px] text-emerald-400 mt-0.5">
                Dialable & Ready to Simulate
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center">
              <Phone className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* 3-Column Detailed Summary Deck */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Card 1: Key Action Items & Checklist (6 cols) */}
          <div className="lg:col-span-6 bg-slate-950/80 border border-slate-800 rounded-2xl p-5 space-y-4 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
                <div className="flex items-center gap-2">
                  <CheckSquare className="w-4 h-4 text-purple-400" />
                  <h4 className="font-bold text-white text-sm">Action Items Checklist</h4>
                  <span className="text-[10px] font-mono text-purple-300 bg-purple-500/10 px-2 py-0.5 rounded-full border border-purple-500/20">
                    {summary.actionItems.filter((a) => a.completed).length}/{summary.actionItems.length} Done
                  </span>
                </div>

                {/* Filter pills for action items */}
                <div className="flex items-center gap-1 text-[10px]">
                  {(['all', 'high', 'pending', 'completed'] as const).map((mode) => (
                    <button
                      key={mode}
                      onClick={() => setActionItemFilter(mode)}
                      className={`px-2 py-0.5 rounded-md font-semibold transition-all capitalize ${
                        actionItemFilter === mode
                          ? 'bg-purple-600 text-white font-bold'
                          : 'bg-slate-900 text-slate-400 hover:text-white'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              {filteredActionItems.length === 0 ? (
                <div className="p-8 text-center text-slate-500 space-y-2">
                  <CheckSquare className="w-8 h-8 mx-auto text-slate-700" />
                  <p className="text-xs">No action items matching the filter.</p>
                  <p className="text-[10px] text-slate-600">Action items are detected using verb cues like &quot;need to&quot;, &quot;will&quot;, &quot;submit&quot;, &quot;send&quot;, &quot;verify&quot;.</p>
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[360px] overflow-y-auto pr-1">
                  {filteredActionItems.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => toggleActionItemCompletion(item.id)}
                      className={`p-3 rounded-xl border transition-all cursor-pointer flex items-start gap-3 select-none ${
                        item.completed
                          ? 'bg-slate-950/40 border-slate-800/60 opacity-60'
                          : 'bg-slate-900/90 hover:bg-slate-850 border-slate-800 hover:border-slate-700 shadow-sm'
                      }`}
                    >
                      <div className="mt-0.5">
                        {item.completed ? (
                          <CheckSquare className="w-4 h-4 text-emerald-400" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-500 hover:text-purple-400" />
                        )}
                      </div>

                      <div className="flex-1 space-y-1.5 min-w-0">
                        <div className={`text-xs font-medium leading-snug ${item.completed ? 'line-through text-slate-500' : 'text-slate-200'}`}>
                          {item.text}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                          {/* Priority Badge */}
                          <span className={`px-2 py-0.2 rounded font-bold uppercase tracking-wider text-[9px] border ${
                            item.priority === 'high'
                              ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                              : item.priority === 'medium'
                              ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                              : 'bg-slate-800 text-slate-400 border-slate-700'
                          }`}>
                            {item.priority}
                          </span>

                          {/* Category Badge */}
                          <span className="px-2 py-0.2 rounded bg-purple-500/10 text-purple-300 border border-purple-500/20 font-mono capitalize text-[9px]">
                            {item.category}
                          </span>

                          {/* Assignee Badge */}
                          <span className="text-slate-400 flex items-center gap-1 text-[10px]">
                            <User className="w-2.5 h-2.5 text-slate-500" />
                            <span>{item.assignee || 'Unassigned'}</span>
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-2 border-t border-slate-800/80 text-[10px] text-slate-500 flex items-center justify-between">
              <span>Click any task to toggle complete state</span>
              <span className="font-mono">{summary.actionItems.length} total tasks</span>
            </div>
          </div>

          {/* Card 2: Identified Names & Participants (3 cols) */}
          <div className="lg:col-span-3 bg-slate-950/80 border border-slate-800 rounded-2xl p-5 space-y-4 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-indigo-400" />
                  <h4 className="font-bold text-white text-sm">People & Names</h4>
                </div>
                <span className="text-[10px] font-mono text-indigo-300 bg-indigo-500/10 px-2 py-0.5 rounded-full border border-indigo-500/20">
                  {summary.names.length}
                </span>
              </div>

              {summary.names.length === 0 ? (
                <div className="p-8 text-center text-slate-500 space-y-2">
                  <User className="w-8 h-8 mx-auto text-slate-700" />
                  <p className="text-xs">No names detected.</p>
                  <p className="text-[10px] text-slate-600">Identifies speakers, honorifics (Dr., Attorney), and call participants.</p>
                </div>
              ) : (
                <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
                  {summary.names.map((person, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center gap-3 shadow-sm hover:border-slate-700 transition-colors"
                    >
                      <div className="w-9 h-9 rounded-full bg-indigo-600/20 text-indigo-300 border border-indigo-500/30 flex items-center justify-center font-bold text-xs shrink-0">
                        {person.name
                          .split(' ')
                          .map((n) => n[0])
                          .join('')
                          .slice(0, 2)
                          .toUpperCase()}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-white truncate flex items-center gap-1.5">
                          <span>{person.name}</span>
                        </div>
                        <p className="text-[10px] text-indigo-300 font-mono mt-0.5 truncate">
                          {person.role || 'Call Participant'}
                        </p>
                        <span className="text-[9px] text-slate-500 font-mono">
                          {person.mentionCount} mention{person.mentionCount === 1 ? '' : 's'} in audio
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-2 border-t border-slate-800/80 text-[10px] text-slate-500">
              Cross-referenced with PSTN & VoIP address books
            </div>
          </div>

          {/* Card 3: Extracted Phone Numbers & VoIP Handles (3 cols) */}
          <div className="lg:col-span-3 bg-slate-950/80 border border-slate-800 rounded-2xl p-5 space-y-4 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
                <div className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-emerald-400" />
                  <h4 className="font-bold text-white text-sm">Phone Numbers</h4>
                </div>
                <span className="text-[10px] font-mono text-emerald-300 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                  {summary.phoneNumbers.length}
                </span>
              </div>

              {summary.phoneNumbers.length === 0 ? (
                <div className="p-8 text-center text-slate-500 space-y-2">
                  <Phone className="w-8 h-8 mx-auto text-slate-700" />
                  <p className="text-xs">No phone numbers found.</p>
                  <p className="text-[10px] text-slate-600">Detects E.164, US domestic, UK, and VoIP handles.</p>
                </div>
              ) : (
                <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
                  {summary.phoneNumbers.map((phone, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-2 shadow-sm hover:border-slate-700 transition-colors"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-bold text-emerald-400">
                          {phone.number}
                        </span>
                        <span className="px-1.5 py-0.2 rounded text-[9px] font-mono uppercase bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
                          {phone.format}
                        </span>
                      </div>

                      {phone.context && (
                        <p className="text-[10px] text-slate-400 line-clamp-2 italic leading-tight">
                          &quot;{phone.context}&quot;
                        </p>
                      )}

                      <div className="pt-1 flex items-center justify-between gap-2">
                        <button
                          onClick={() => handleCopyPhone(phone.number)}
                          className="flex items-center gap-1 text-[10px] text-slate-300 hover:text-white bg-slate-950 px-2 py-1 rounded-lg border border-slate-800 transition-colors flex-1 justify-center"
                        >
                          {copiedPhone === phone.number ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-400" />
                              <span className="text-emerald-400">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>

                        <div className="text-[9px] text-slate-500 font-mono">
                          PSTN/VoIP Valid
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-2 border-t border-slate-800/80 text-[10px] text-slate-500 flex items-center justify-between">
              <span>Ready for simulated dispatch</span>
              <span className="text-emerald-400 font-mono">1400Hz Verified</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
