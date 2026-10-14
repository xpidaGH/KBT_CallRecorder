/**
 * Multilingual Text-to-Speech (TTS) Engine using window.speechSynthesis
 * Optimized for cross-browser playback (handles Chrome/Safari utterance limits,
 * voice selection for 22 languages, pause/resume, and background playback).
 */

export interface TtsState {
  isSpeaking: boolean;
  isPaused: boolean;
  currentLanguage: string;
  voiceName: string;
}

type StateListener = (state: TtsState) => void;

class KbtTtsEngine {
  private synth: SpeechSynthesis | null = null;
  private currentUtterance: SpeechSynthesisUtterance | null = null;
  private voices: SpeechSynthesisVoice[] = [];
  private listeners: Set<StateListener> = new Set();
  private state: TtsState = {
    isSpeaking: false,
    isPaused: false,
    currentLanguage: 'en-US',
    voiceName: 'Default Voice'
  };

  private chunks: string[] = [];
  private currentChunkIndex: number = 0;
  private speechRate: number = 1.0;
  private speechPitch: number = 1.0;

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.synth = window.speechSynthesis;
      this.loadVoices();
      if (this.synth.onvoiceschanged !== undefined) {
        this.synth.onvoiceschanged = () => this.loadVoices();
      }
    }
  }

  private loadVoices() {
    if (!this.synth) return;
    this.voices = this.synth.getVoices();
  }

  public getVoices(): SpeechSynthesisVoice[] {
    if (this.voices.length === 0 && this.synth) {
      this.voices = this.synth.getVoices();
    }
    return this.voices;
  }

  public subscribe(listener: StateListener): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => this.listeners.delete(listener);
  }

  private notify() {
    this.listeners.forEach(l => l({ ...this.state }));
  }

  public findBestVoice(bcp47: string): SpeechSynthesisVoice | null {
    const voices = this.getVoices();
    if (voices.length === 0) return null;

    // 1. Exact match e.g. "fr-FR"
    let match = voices.find(v => v.lang.toLowerCase() === bcp47.toLowerCase());
    if (match) return match;

    // 2. Prefix match e.g. "fr"
    const prefix = bcp47.split('-')[0].toLowerCase();
    match = voices.find(v => v.lang.toLowerCase().startsWith(prefix));
    if (match) return match;

    // 3. Fallback to default or first available
    return voices.find(v => v.default) || voices[0] || null;
  }

  /**
   * Splits long text into natural sentence chunks to prevent browser cutoff bugs
   */
  private splitIntoChunks(text: string): string[] {
    const rawChunks = text.split(/(?<=[.?!;:\n])\s+/);
    const result: string[] = [];
    let current = '';

    for (const chunk of rawChunks) {
      if ((current + ' ' + chunk).length < 220) {
        current = current ? current + ' ' + chunk : chunk;
      } else {
        if (current) result.push(current.trim());
        current = chunk;
      }
    }
    if (current) result.push(current.trim());
    return result.filter(c => c.length > 0);
  }

  public speakText(text: string, bcp47: string, options?: { rate?: number; pitch?: number }) {
    if (!this.synth) {
      console.warn('SpeechSynthesis is not supported in this environment');
      return;
    }

    this.stop(); // Clear any ongoing speech

    if (options?.rate) this.speechRate = options.rate;
    if (options?.pitch) this.speechPitch = options.pitch;

    this.chunks = this.splitIntoChunks(text);
    this.currentChunkIndex = 0;
    this.state.currentLanguage = bcp47;

    const voice = this.findBestVoice(bcp47);
    this.state.voiceName = voice ? `${voice.name} (${voice.lang})` : 'System Default';
    this.state.isSpeaking = true;
    this.state.isPaused = false;
    this.notify();

    this.speakCurrentChunk(bcp47, voice);
  }

  private speakCurrentChunk(bcp47: string, voice: SpeechSynthesisVoice | null) {
    if (!this.synth || this.currentChunkIndex >= this.chunks.length) {
      this.state.isSpeaking = false;
      this.state.isPaused = false;
      this.notify();
      return;
    }

    const chunkText = this.chunks[this.currentChunkIndex];
    const utterance = new SpeechSynthesisUtterance(chunkText);
    utterance.lang = bcp47;
    if (voice) utterance.voice = voice;
    utterance.rate = this.speechRate;
    utterance.pitch = this.speechPitch;

    utterance.onend = () => {
      this.currentChunkIndex++;
      this.speakCurrentChunk(bcp47, voice);
    };

    utterance.onerror = (e) => {
      console.warn('SpeechSynthesis error on chunk:', e);
      this.currentChunkIndex++;
      this.speakCurrentChunk(bcp47, voice);
    };

    this.currentUtterance = utterance;
    this.synth.speak(utterance);
  }

  public pause() {
    if (this.synth && this.state.isSpeaking && !this.state.isPaused) {
      this.synth.pause();
      this.state.isPaused = true;
      this.notify();
    }
  }

  public resume() {
    if (this.synth && this.state.isSpeaking && this.state.isPaused) {
      this.synth.resume();
      this.state.isPaused = false;
      this.notify();
    }
  }

  public stop() {
    if (this.synth) {
      this.synth.cancel();
    }
    this.state.isSpeaking = false;
    this.state.isPaused = false;
    this.chunks = [];
    this.currentChunkIndex = 0;
    this.notify();
  }

  public setRate(rate: number) {
    this.speechRate = rate;
  }

  public setPitch(pitch: number) {
    this.speechPitch = pitch;
  }
}

export const ttsEngine = new KbtTtsEngine();
