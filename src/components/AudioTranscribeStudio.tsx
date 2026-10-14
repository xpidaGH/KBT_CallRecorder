import React, { useState, useRef } from 'react';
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
  Radio
} from 'lucide-react';

export const AudioTranscribeStudio: React.FC = () => {
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordingSeconds, setRecordingSeconds] = useState<number>(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [transcription, setTranscription] = useState<string | null>(null);
  const [isTranscribing, setIsTranscribing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  const startMicRecording = async () => {
    try {
      setError(null);
      setTranscription(null);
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

  const handleCopy = () => {
    if (!transcription) return;
    navigator.clipboard.writeText(transcription);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-purple-500/20 text-purple-400">
              <Mic className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-white">Live Microphone Audio Transcriber</h3>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Speak into your microphone and transcribe speech verbatim using model{' '}
            <code className="text-purple-300 font-mono font-semibold">gemini-3.5-transcribe</code>
          </p>
        </div>

        <div className="px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/30 text-purple-300 text-xs font-mono">
          Model: gemini-3.5-transcribe
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Mic Recording Controls */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
        <div className="p-5 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-4 text-center">
          <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
            Voice Capture Station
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
                {isRecording ? 'Listening and capturing audio frames...' : 'Tap microphone to speak'}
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
                    <span>Send to gemini-3.5-transcribe</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>

        {/* Output Panel */}
        <div className="p-5 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-3 min-h-[260px] flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs border-b border-slate-800/80 pb-2">
            <span className="font-bold text-slate-300 flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-purple-400" />
              <span>Verbatim Transcription Output</span>
            </span>
            {transcription && (
              <button
                onClick={handleCopy}
                className="flex items-center gap-1 text-[11px] text-purple-400 hover:text-purple-300 transition-colors"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy Text'}</span>
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto max-h-[190px] text-xs text-slate-200 leading-relaxed font-mono whitespace-pre-wrap p-2 rounded-lg bg-black/30 border border-slate-800/50">
            {isTranscribing ? (
              <div className="flex flex-col items-center justify-center h-full py-8 text-slate-400 gap-2">
                <Loader2 className="w-6 h-6 animate-spin text-purple-400" />
                <p>Processing audio with Google GenAI Speech Model...</p>
              </div>
            ) : transcription ? (
              transcription
            ) : (
              <span className="text-slate-500 italic">
                Record your voice or test a compliance consent statement. The transcript from gemini-3.5-transcribe will appear here.
              </span>
            )}
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-slate-800/60">
            <span className="flex items-center gap-1 text-emerald-400 font-medium">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Speech-to-Text Pipeline Active</span>
            </span>
            <span className="font-mono text-[10px]">Sample Rate: 48kHz</span>
          </div>
        </div>
      </div>
    </div>
  );
};
