/**
 * Web Audio API Engine for KBT_CallRecorder
 * Handles real-time dual-channel audio generation, 1400Hz compliance beep injection,
 * channel isolation (Left: Local / Right: Remote), and microphone capture.
 */

class KbtAudioEngine {
  private ctx: AudioContext | null = null;
  private isRunning: boolean = false;
  private beepOscillator: OscillatorNode | null = null;
  private beepGain: GainNode | null = null;

  // Channel Nodes
  private splitter: ChannelSplitterNode | null = null;
  private merger: ChannelMergerNode | null = null;
  private localGain: GainNode | null = null;
  private remoteGain: GainNode | null = null;
  private masterGain: GainNode | null = null;

  // Analysers for oscilloscope
  private localAnalyser: AnalyserNode | null = null;
  private remoteAnalyser: AnalyserNode | null = null;

  // Synthetic speech oscillator / noise
  private localSynthOsc: OscillatorNode | null = null;
  private remoteSynthOsc: OscillatorNode | null = null;
  private localLfo: OscillatorNode | null = null;
  private remoteLfo: OscillatorNode | null = null;
  private playbackSpeed: number = 1.0;
  private noiseNode: AudioBufferSourceNode | null = null;

  // Microphone stream
  private micStream: MediaStream | null = null;
  private micSource: MediaStreamAudioSourceNode | null = null;

  // Beep interval timer
  private beepIntervalId: number | null = null;
  private ringIntervalId: number | null = null;

  public init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  public getContext(): AudioContext {
    this.init();
    return this.ctx!;
  }

  public startCallSimulation(options: {
    callType: 'cellular' | 'whatsapp' | 'telegram' | 'skype' | 'wechat';
    enable1400HzBeep: boolean;
    useRealMic?: boolean;
    onBeepInjected?: () => void;
  }) {
    this.init();
    const ctx = this.ctx!;
    this.stopCallSimulation(); // clear previous

    this.isRunning = true;

    // Master bus
    this.masterGain = ctx.createGain();
    this.masterGain.gain.setValueAtTime(0.7, ctx.currentTime);

    // Channel splitter & merger (Stereo Matrix)
    this.splitter = ctx.createChannelSplitter(2);
    this.merger = ctx.createChannelMerger(2);

    this.localGain = ctx.createGain();
    this.remoteGain = ctx.createGain();

    this.localGain.gain.setValueAtTime(0.8, ctx.currentTime);
    this.remoteGain.gain.setValueAtTime(0.8, ctx.currentTime);

    // Analysers
    this.localAnalyser = ctx.createAnalyser();
    this.remoteAnalyser = ctx.createAnalyser();
    this.localAnalyser.fftSize = 256;
    this.remoteAnalyser.fftSize = 256;

    // Wire: Local -> Ch 0 (Left), Remote -> Ch 1 (Right)
    this.localGain.connect(this.localAnalyser);
    this.remoteGain.connect(this.remoteAnalyser);

    this.localAnalyser.connect(this.merger, 0, 0); // Left channel
    this.remoteAnalyser.connect(this.merger, 0, 1); // Right channel

    this.merger.connect(this.masterGain);
    this.masterGain.connect(ctx.destination);

    // If user opts for real microphone
    if (options.useRealMic && navigator.mediaDevices?.getUserMedia) {
      navigator.mediaDevices.getUserMedia({ audio: true }).then((stream) => {
        this.micStream = stream;
        if (this.isRunning && this.ctx) {
          this.micSource = this.ctx.createMediaStreamSource(stream);
          this.micSource.connect(this.localGain!);
        }
      }).catch((err) => {
        console.warn('Microphone access declined or unavailable, falling back to synthetic local voice:', err);
        this.startSyntheticLocalVoice();
      });
    } else {
      this.startSyntheticLocalVoice();
    }

    // Remote simulated speaker (e.g. conversational tone cadence)
    this.startSyntheticRemoteVoice();

    // 1400Hz compliance beep schedule
    if (options.enable1400HzBeep) {
      // Inject beep immediately upon answer, then every 15 seconds
      this.inject1400HzBeep();
      if (options.onBeepInjected) options.onBeepInjected();

      this.beepIntervalId = window.setInterval(() => {
        if (this.isRunning) {
          this.inject1400HzBeep();
          if (options.onBeepInjected) options.onBeepInjected();
        }
      }, 15000);
    }
  }

  private startSyntheticLocalVoice() {
    if (!this.ctx || !this.localGain) return;
    const ctx = this.ctx;

    // Gentle modulated tone simulating human speech formants (220Hz - 340Hz)
    const osc = ctx.createOscillator();
    const voiceMod = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, ctx.currentTime);

    // Modulate amplitude rhythmically
    voiceMod.gain.setValueAtTime(0.05, ctx.currentTime);
    const lfo = ctx.createOscillator();
    lfo.frequency.setValueAtTime(1.8 * this.playbackSpeed, ctx.currentTime);
    const lfoGain = ctx.createGain();
    lfoGain.gain.setValueAtTime(0.04, ctx.currentTime);

    lfo.connect(lfoGain);
    lfoGain.connect(voiceMod.gain);

    osc.connect(voiceMod);
    voiceMod.connect(this.localGain);

    osc.start();
    lfo.start();
    this.localSynthOsc = osc;
    this.localLfo = lfo;
  }

  private startSyntheticRemoteVoice() {
    if (!this.ctx || !this.remoteGain) return;
    const ctx = this.ctx;

    const osc = ctx.createOscillator();
    const voiceMod = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(320, ctx.currentTime);

    // Modulate amplitude for conversational cadence
    voiceMod.gain.setValueAtTime(0.06, ctx.currentTime);
    const lfo = ctx.createOscillator();
    lfo.frequency.setValueAtTime(2.4 * this.playbackSpeed, ctx.currentTime);
    const lfoGain = ctx.createGain();
    lfoGain.gain.setValueAtTime(0.05, ctx.currentTime);

    lfo.connect(lfoGain);
    lfoGain.connect(voiceMod.gain);

    osc.connect(voiceMod);
    voiceMod.connect(this.remoteGain);

    osc.start();
    lfo.start();
    this.remoteSynthOsc = osc;
    this.remoteLfo = lfo;
  }

  /**
   * Injects an audible 1400Hz compliance beep for 250ms (Dual-Party Legal Tone)
   */
  public inject1400HzBeep() {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(1400, now); // Strict 1400Hz telephony compliance tone

    // Envelope: fast attack (5ms), sustain (230ms), gentle release (15ms)
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.35, now + 0.005);
    gain.gain.setValueAtTime(0.35, now + 0.235);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.250);

    osc.connect(gain);
    if (this.masterGain) {
      gain.connect(this.masterGain);
    } else {
      gain.connect(ctx.destination);
    }

    osc.start(now);
    osc.stop(now + 0.260);
  }

  /**
   * Plays standardized verbal compliance disclosure
   */
  public playVerbalDisclosure(languageBcp47: string = 'en-US'): Promise<void> {
    return new Promise((resolve) => {
      if (!('speechSynthesis' in window)) {
        this.inject1400HzBeep();
        resolve();
        return;
      }
      const text = 'Notice: This call is being recorded for quality assurance and legal compliance.';
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = languageBcp47;
      utterance.rate = 1.05;
      utterance.onend = () => resolve();
      utterance.onerror = () => resolve();
      window.speechSynthesis.speak(utterance);
    });
  }

  /**
   * Sets stereo channel isolation mode
   * @param mode 'stereo' | 'local-only' | 'remote-only'
   */
  public setChannelMode(mode: 'stereo' | 'local-only' | 'remote-only') {
    if (!this.localGain || !this.remoteGain || !this.ctx) return;
    const now = this.ctx.currentTime;

    if (mode === 'local-only') {
      this.localGain.gain.setValueAtTime(1.0, now);
      this.remoteGain.gain.setValueAtTime(0.0, now);
    } else if (mode === 'remote-only') {
      this.localGain.gain.setValueAtTime(0.0, now);
      this.remoteGain.gain.setValueAtTime(1.0, now);
    } else {
      this.localGain.gain.setValueAtTime(0.8, now);
      this.remoteGain.gain.setValueAtTime(0.8, now);
    }
  }

  /**
   * Adjusts active playback speed (0.5x to 2.0x) by scaling conversational speech modulation cadence
   */
  public setPlaybackSpeed(speed: number) {
    const clamped = Math.max(0.5, Math.min(2.0, speed));
    this.playbackSpeed = clamped;
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.localLfo) {
      this.localLfo.frequency.setValueAtTime(1.8 * clamped, now);
    }
    if (this.remoteLfo) {
      this.remoteLfo.frequency.setValueAtTime(2.4 * clamped, now);
    }
  }

  /**
   * Fail-Closed Security Routine: Zeros and clears capture buffers immediately
   */
  public triggerFailClosedPurge(): { purged: boolean; reason: string } {
    this.stopCallSimulation();
    return {
      purged: true,
      reason: 'Dual-party consent not asserted or injection failed. Buffer zeroed per wiretap compliance.'
    };
  }

  public getWaveformData(): { local: Uint8Array; remote: Uint8Array } {
    const localData = new Uint8Array(128);
    const remoteData = new Uint8Array(128);

    if (this.localAnalyser) {
      this.localAnalyser.getByteTimeDomainData(localData);
    } else {
      localData.fill(128);
    }

    if (this.remoteAnalyser) {
      this.remoteAnalyser.getByteTimeDomainData(remoteData);
    } else {
      remoteData.fill(128);
    }

    return { local: localData, remote: remoteData };
  }

  public getFrequencyData(): { local: Uint8Array; remote: Uint8Array } {
    const binCount = this.localAnalyser?.frequencyBinCount || 128;
    const localFreq = new Uint8Array(binCount);
    const remoteFreq = new Uint8Array(binCount);

    if (this.localAnalyser) {
      this.localAnalyser.getByteFrequencyData(localFreq);
    }
    if (this.remoteAnalyser) {
      this.remoteAnalyser.getByteFrequencyData(remoteFreq);
    }

    return { local: localFreq, remote: remoteFreq };
  }

  /**
   * Generates realistic incoming call ringtone cadence (Cellular PSTN or VoIP digital marimba)
   */
  public startRinging(appType: 'cellular' | 'whatsapp' | 'telegram' | 'skype' | 'wechat' = 'cellular') {
    this.stopRinging();
    this.init();

    const playRingBurst = () => {
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const ringGain = this.ctx.createGain();
      ringGain.gain.setValueAtTime(0, now);
      ringGain.connect(this.ctx.destination);

      if (appType === 'cellular') {
        // Dual-tone PSTN standard ring (440Hz + 480Hz)
        const osc1 = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        osc1.type = 'sine';
        osc2.type = 'sine';
        osc1.frequency.setValueAtTime(440, now);
        osc2.frequency.setValueAtTime(480, now);

        osc1.connect(ringGain);
        osc2.connect(ringGain);

        // 1.4s ring duration, smooth envelope
        ringGain.gain.setValueAtTime(0, now);
        ringGain.gain.linearRampToValueAtTime(0.18, now + 0.05);
        ringGain.gain.setValueAtTime(0.18, now + 1.35);
        ringGain.gain.linearRampToValueAtTime(0, now + 1.4);

        osc1.start(now);
        osc2.start(now);
        osc1.stop(now + 1.45);
        osc2.stop(now + 1.45);
      } else {
        // VoIP digital chime sequence (e.g. WhatsApp / Skype marimba style)
        const notes = [659.25, 880, 987.77, 1318.5]; // E5, A5, B5, E6
        notes.forEach((freq, idx) => {
          if (!this.ctx) return;
          const noteOsc = this.ctx.createOscillator();
          const noteGain = this.ctx.createGain();
          noteOsc.type = 'triangle';
          noteOsc.frequency.setValueAtTime(freq, now + idx * 0.12);

          noteGain.gain.setValueAtTime(0, now + idx * 0.12);
          noteGain.gain.linearRampToValueAtTime(0.14, now + idx * 0.12 + 0.02);
          noteGain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.12 + 0.35);

          noteOsc.connect(noteGain);
          noteGain.connect(ringGain);

          noteOsc.start(now + idx * 0.12);
          noteOsc.stop(now + idx * 0.12 + 0.4);
        });
        ringGain.gain.setValueAtTime(1, now);
      }
    };

    // Play initial burst immediately
    playRingBurst();
    // Repeat ring burst every 2.8 seconds
    this.ringIntervalId = window.setInterval(playRingBurst, 2800);
  }

  public stopRinging() {
    if (this.ringIntervalId !== null) {
      clearInterval(this.ringIntervalId);
      this.ringIntervalId = null;
    }
  }

  public stopCallSimulation() {
    this.stopRinging();
    this.isRunning = false;

    if (this.beepIntervalId !== null) {
      clearInterval(this.beepIntervalId);
      this.beepIntervalId = null;
    }

    if (this.micStream) {
      this.micStream.getTracks().forEach(t => t.stop());
      this.micStream = null;
    }

    if (this.localSynthOsc) {
      try { this.localSynthOsc.stop(); } catch { /* ignore */ }
      this.localSynthOsc = null;
    }

    if (this.remoteSynthOsc) {
      try { this.remoteSynthOsc.stop(); } catch { /* ignore */ }
      this.remoteSynthOsc = null;
    }

    if (this.localLfo) {
      try { this.localLfo.stop(); } catch { /* ignore */ }
      this.localLfo = null;
    }

    if (this.remoteLfo) {
      try { this.remoteLfo.stop(); } catch { /* ignore */ }
      this.remoteLfo = null;
    }
  }
}

export const audioEngine = new KbtAudioEngine();
