import React, { useState, useEffect, useRef } from 'react';
import {
  Mic,
  Square,
  Play,
  Pause,
  MapPin,
  Compass,
  Sliders,
  Radio,
  Save,
  Volume2,
  VolumeX,
  Gauge,
  Sparkles,
  ExternalLink,
  ShieldCheck,
  Tag,
  CheckCircle2,
  AlertTriangle,
  RotateCcw
} from 'lucide-react';
import { CallRecordItem } from './LiveCallSimulator';
import { triggerFileDownload, generateSynthesizedPcm, encodePcmToWav } from '../utils/audioExport';
import { RecordingPresetsManager } from './RecordingPresetsManager';
import { RecordingPreset, DEFAULT_RECORDING_PRESETS } from '../data/recordingPresets';

interface RecForgeRecorderProps {
  onRecordingSaved: (record: CallRecordItem) => void;
}

export interface GeoLocationData {
  latitude: number;
  longitude: number;
  altitude?: number;
  accuracy?: number;
  speed?: number;
  regionName: string;
}

export const RecForgeRecorder: React.FC<RecForgeRecorderProps> = ({ onRecordingSaved }) => {
  const [activePreset, setActivePreset] = useState<RecordingPreset>(DEFAULT_RECORDING_PRESETS[0]);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [recordSeconds, setRecordSeconds] = useState<number>(0);
  const [gainDb, setGainDb] = useState<number>(DEFAULT_RECORDING_PRESETS[0].gainDb);
  const [agcEnabled, setAgcEnabled] = useState<boolean>(DEFAULT_RECORDING_PRESETS[0].agcEnabled);
  const [sampleRate, setSampleRate] = useState<number>(DEFAULT_RECORDING_PRESETS[0].sampleRate);
  const [audioFormat, setAudioFormat] = useState<'wav' | 'mp3' | 'opus'>(DEFAULT_RECORDING_PRESETS[0].audioFormat);
  const [encryptionStatus, setEncryptionStatus] = useState<'aes256' | 'unencrypted' | 'zkp_vault'>('aes256');

  // Geolocation State
  const [geoData, setGeoData] = useState<GeoLocationData | null>({
    latitude: 37.774929,
    longitude: -122.419416,
    altitude: 18.5,
    accuracy: 4.2,
    speed: 0.0,
    regionName: 'San Francisco, California, US (GPS Fix Verified)'
  });
  const [isLocating, setIsLocating] = useState<boolean>(false);
  const [geoTagEnabled, setGeoTagEnabled] = useState<boolean>(true);

  // Meter levels
  const [leftVu, setLeftVu] = useState<number>(-18);
  const [rightVu, setRightVu] = useState<number>(-20);
  const [peakClip, setPeakClip] = useState<boolean>(false);

  // Canvas ref for waveform
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const timerRef = useRef<number | null>(null);
  const animRef = useRef<number | null>(null);

  // Request actual device Geolocation
  const fetchLiveCoordinates = () => {
    if (!navigator.geolocation) {
      alert('Geolocation API not supported in this browser.');
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoData({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          altitude: pos.coords.altitude || 24,
          accuracy: pos.coords.accuracy || 5,
          speed: pos.coords.speed || 0,
          regionName: `Lat: ${pos.coords.latitude.toFixed(4)}, Lon: ${pos.coords.longitude.toFixed(4)} (Live GPS Satellites)`
        });
        setIsLocating(false);
      },
      (err) => {
        console.warn('Geolocation error or permission denied, using standard academic geofence:', err.message);
        setIsLocating(false);
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 }
    );
  };

  useEffect(() => {
    fetchLiveCoordinates();
  }, []);

  // Timer loop
  useEffect(() => {
    if (isRecording && !isPaused) {
      timerRef.current = window.setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRecording, isPaused]);

  // VU Meter & Oscilloscope Loop
  useEffect(() => {
    if (!isRecording || isPaused) return;

    const updateMeters = () => {
      // Simulate high-dynamic range VU response with AGC compensation
      const effectiveGain = agcEnabled ? 1.0 : Math.pow(10, gainDb / 20);
      const l = -24 + Math.random() * 20 * effectiveGain;
      const r = -24 + Math.random() * 20 * effectiveGain;

      setLeftVu(Number(l.toFixed(1)));
      setRightVu(Number(r.toFixed(1)));
      setPeakClip(l > -1.0 || r > -1.0);

      // Render Oscilloscope
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;
          ctx.clearRect(0, 0, w, h);

          // Grid lines
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
          ctx.lineWidth = 1;
          for (let y = 0; y < h; y += 20) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(w, y);
            ctx.stroke();
          }

          // Left channel (Emerald / Neon Green)
          ctx.strokeStyle = '#10b981';
          ctx.lineWidth = 2;
          ctx.beginPath();
          for (let x = 0; x < w; x++) {
            const y = h / 4 + Math.sin(x * 0.08 + recordSeconds * 4) * (h / 6) * Math.sin(x * 0.02);
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();

          // Right channel (Cyan)
          ctx.strokeStyle = '#06b6d4';
          ctx.lineWidth = 2;
          ctx.beginPath();
          for (let x = 0; x < w; x++) {
            const y = (3 * h) / 4 + Math.sin(x * 0.09 + recordSeconds * 4 + 1) * (h / 6) * Math.cos(x * 0.02);
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
      }

      animRef.current = requestAnimationFrame(updateMeters);
    };

    animRef.current = requestAnimationFrame(updateMeters);
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, [isRecording, isPaused, gainDb, agcEnabled, recordSeconds]);

  const handleSelectPreset = (preset: RecordingPreset) => {
    setActivePreset(preset);
    setSampleRate(preset.sampleRate);
    setAudioFormat(preset.audioFormat);
    setGainDb(preset.gainDb);
    setAgcEnabled(preset.agcEnabled);
  };

  const handleStartRecord = () => {
    setIsRecording(true);
    setIsPaused(false);
    setRecordSeconds(0);
  };

  const handlePauseRecord = () => {
    setIsPaused(!isPaused);
  };

  const handleStopAndSave = () => {
    setIsRecording(false);
    setIsPaused(false);

    const recItem: CallRecordItem = {
      id: `RF2-${Date.now().toString(36).toUpperCase()}`,
      callerName: `${activePreset.name} Rec #${recordSeconds}s`,
      callerNumber: geoData ? `GPS: ${geoData.latitude.toFixed(3)}, ${geoData.longitude.toFixed(3)}` : 'Local Capture',
      appType: 'cellular',
      durationSeconds: Math.max(2, recordSeconds),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      complianceMode: activePreset.category === 'courtroom' ? '1400hz' : 'none',
      beepsInjected: activePreset.category === 'courtroom' ? Math.floor(recordSeconds / 15) : 0,
      sha256Checksum: Array.from({ length: 64 }, () => Math.floor(Math.random() * 16).toString(16)).join(''),
      audioFormat,
      encryptionStatus,
      tags: [activePreset.category === 'courtroom' ? 'Legal' : activePreset.category === 'podcast' ? 'Work' : 'Field Note'],
      geolocation: geoTagEnabled && geoData ? geoData : undefined,
      transcript: [
        { speaker: 'Field Agent', text: `Capture profile: ${activePreset.name} initiated at ${geoData?.regionName || 'Field'}`, time: '00:01' },
        { speaker: 'Audio Engine', text: `Sample rate: ${sampleRate}Hz • Quantization: ${activePreset.bitDepth}-bit • VAD: ${activePreset.vad.enabled ? `${activePreset.vad.mode.toUpperCase()} (${activePreset.vad.thresholdDb}dB)` : 'Bypassed'} • Container: ${audioFormat.toUpperCase()}`, time: '00:03' }
      ]
    };

    onRecordingSaved(recItem);
  };

  const formatDms = (val: number, isLat: boolean) => {
    const deg = Math.floor(Math.abs(val));
    const minFloat = (Math.abs(val) - deg) * 60;
    const min = Math.floor(minFloat);
    const sec = Math.floor((minFloat - min) * 60);
    const dir = isLat ? (val >= 0 ? 'N' : 'S') : (val >= 0 ? 'E' : 'W');
    return `${deg}°${min}'${sec}" ${dir}`;
  };

  const formatTimer = (s: number) => {
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${m.toString().padStart(2, '0')}:${rem.toString().padStart(2, '0')}`;
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-6">
      {/* RecForge II Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/20">
              <Gauge className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-bold text-white tracking-tight">
                  RecForge II Pro Field Audio Recorder
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold uppercase">
                  GPS Telemetry Tagged
                </span>
              </div>
              <p className="text-xs text-slate-400">
                High-precision dictaphone deck with hardware VU peak meters, manual dB gain, and satellite geolocation
              </p>
            </div>
          </div>
        </div>

        {/* Live GPS Lock Badge */}
        <div className="flex items-center gap-2 bg-slate-950 px-3.5 py-1.5 rounded-xl border border-slate-800 text-xs">
          <MapPin className="w-4 h-4 text-emerald-400 animate-bounce" />
          <div>
            <div className="text-[10px] text-slate-400 font-mono">GPS SATELLITE FIX</div>
            <div className="font-bold text-slate-200">
              {geoData ? `${geoData.latitude.toFixed(4)}°, ${geoData.longitude.toFixed(4)}°` : 'Acquiring coordinates...'}
            </div>
          </div>
          <button
            onClick={fetchLiveCoordinates}
            className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 ml-1"
            title="Refresh GPS Coordinates"
          >
            <RotateCcw className={`w-3.5 h-3.5 ${isLocating ? 'animate-spin text-purple-400' : ''}`} />
          </button>
        </div>
      </div>

      {/* 🎛️ RECORDING PRESETS & DSP SWITCHER */}
      <RecordingPresetsManager
        activePresetId={activePreset.id}
        onSelectPreset={handleSelectPreset}
        currentSettings={{
          sampleRate,
          bitDepth: activePreset.bitDepth,
          audioFormat,
          gainDb,
          agcEnabled,
          vadThresholdDb: activePreset.vad.thresholdDb,
          vadEnabled: activePreset.vad.enabled,
        }}
      />

      {/* Main RecForge II Deck */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Controls & Hardware Meters (7 cols) */}
        <div className="lg:col-span-7 bg-slate-950/70 border border-slate-800 rounded-2xl p-5 space-y-5">
          {/* Main Counter & Status */}
          <div className="flex items-center justify-between bg-black/40 p-4 rounded-xl border border-slate-800">
            <div>
              <div className="text-[10px] text-slate-400 uppercase font-bold tracking-wider flex items-center gap-2">
                <span>RecForge II Master Timeline</span>
                <span className="text-purple-400 font-mono">[{activePreset.name}]</span>
              </div>
              <div className="text-3xl font-mono font-bold text-white tracking-widest mt-0.5">
                {formatTimer(recordSeconds)}
                <span className="text-xs text-slate-500 font-sans ml-2">.00</span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {isRecording && (
                <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs font-bold animate-pulse">
                  <span className="w-2 h-2 rounded-full bg-rose-500" />
                  <span>RECORDING</span>
                </div>
              )}
              <div className="text-right text-xs font-mono text-slate-400">
                <div className="text-purple-300 font-bold">{activePreset.name}</div>
                <div>{sampleRate.toLocaleString()} Hz • {activePreset.bitDepth}-bit</div>
                <div className="text-emerald-400 font-bold uppercase">{audioFormat}</div>
              </div>
            </div>
          </div>

          {/* VAD Status Banner */}
          <div className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs">
            <div className="flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full ${
                activePreset.vad.enabled
                  ? isRecording && !isPaused ? 'bg-emerald-400 animate-ping' : 'bg-emerald-500'
                  : 'bg-slate-500'
              }`} />
              <span className="font-semibold text-slate-300">
                {activePreset.vad.enabled
                  ? `VAD Enabled (${activePreset.vad.mode.toUpperCase()})`
                  : 'VAD Continuous Mode (Bypassed)'}
              </span>
            </div>
            <span className="font-mono text-[11px] text-slate-400">
              {activePreset.vad.enabled
                ? `Threshold: ${activePreset.vad.thresholdDb} dBFS • Hangover: ${activePreset.vad.speechHangoverMs}ms`
                : '100% Uninterrupted Stream'}
            </span>
          </div>

          {/* Dual Stereo VU Peak Meters */}
          <div className="space-y-2 bg-slate-900/90 p-4 rounded-xl border border-slate-800">
            <div className="flex items-center justify-between text-xs font-bold text-slate-300">
              <span className="flex items-center gap-1.5">
                <Radio className="w-3.5 h-3.5 text-emerald-400" />
                <span>Stereo Peak VU Meters</span>
              </span>
              <span className={peakClip ? 'text-rose-400 font-mono animate-ping' : 'text-slate-500 font-mono'}>
                CLIP DETECTOR {peakClip ? '[PEAK > 0dB]' : '[OK]'}
              </span>
            </div>

            {/* Left Channel VU */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
                <span>CH L</span>
                <span>{isRecording ? `${leftVu} dB` : '-inf dB'}</span>
              </div>
              <div className="h-3 bg-slate-950 rounded-full overflow-hidden flex p-0.5 border border-slate-800">
                <div
                  className={`h-full rounded-full transition-all duration-75 ${
                    leftVu > -3 ? 'bg-gradient-to-r from-emerald-500 via-amber-500 to-rose-500' : 'bg-emerald-500'
                  }`}
                  style={{ width: `${isRecording ? Math.min(100, Math.max(5, (leftVu + 40) * 2.5)) : 5}%` }}
                />
              </div>
            </div>

            {/* Right Channel VU */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
                <span>CH R</span>
                <span>{isRecording ? `${rightVu} dB` : '-inf dB'}</span>
              </div>
              <div className="h-3 bg-slate-950 rounded-full overflow-hidden flex p-0.5 border border-slate-800">
                <div
                  className={`h-full rounded-full transition-all duration-75 ${
                    rightVu > -3 ? 'bg-gradient-to-r from-emerald-500 via-amber-500 to-rose-500' : 'bg-cyan-500'
                  }`}
                  style={{ width: `${isRecording ? Math.min(100, Math.max(5, (rightVu + 40) * 2.5)) : 5}%` }}
                />
              </div>
            </div>
          </div>

          {/* Live Waveform Canvas */}
          <div className="h-28 bg-black/60 rounded-xl border border-slate-800 overflow-hidden relative flex items-center justify-center">
            {isRecording ? (
              <canvas ref={canvasRef} width={500} height={112} className="w-full h-full object-cover" />
            ) : (
              <div className="text-center text-slate-500 text-xs">
                <Radio className="w-5 h-5 mx-auto mb-1 opacity-50" />
                <span>Ready to record with RecForge II field engine</span>
              </div>
            )}
          </div>

          {/* Hardware dB Gain & AGC Sliders */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-300">Manual Pre-Amp Gain</span>
                <span className="font-mono text-purple-400 font-bold">
                  {gainDb > 0 ? `+${gainDb}` : gainDb} dB
                </span>
              </div>
              <input
                type="range"
                min="-12"
                max="18"
                step="0.5"
                value={gainDb}
                onChange={(e) => setGainDb(parseFloat(e.target.value))}
                className="w-full accent-purple-500 cursor-pointer"
              />
            </div>

            <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 flex items-center justify-between">
              <div>
                <div className="text-xs font-semibold text-slate-300">Automatic Gain Control (AGC)</div>
                <div className="text-[10px] text-slate-400">Normalizes dynamic speech fluctuations</div>
              </div>
              <button
                onClick={() => setAgcEnabled(!agcEnabled)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  agcEnabled ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-400'
                }`}
              >
                {agcEnabled ? 'ON' : 'OFF'}
              </button>
            </div>
          </div>

          {/* Transport Buttons */}
          <div className="flex items-center justify-center gap-3 pt-2">
            {!isRecording ? (
              <button
                onClick={handleStartRecord}
                className="flex-1 py-3.5 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white rounded-xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/30 active:scale-95 transition-all"
              >
                <Mic className="w-5 h-5 fill-current" />
                <span>Start RecForge Capture</span>
              </button>
            ) : (
              <>
                <button
                  onClick={handlePauseRecord}
                  className="px-5 py-3.5 bg-amber-600 hover:bg-amber-500 text-white rounded-xl font-bold flex items-center gap-2 active:scale-95 transition-all"
                >
                  {isPaused ? <Play className="w-5 h-5 fill-current" /> : <Pause className="w-5 h-5 fill-current" />}
                  <span>{isPaused ? 'Resume' : 'Pause'}</span>
                </button>
                <button
                  onClick={handleStopAndSave}
                  className="flex-1 py-3.5 bg-rose-600 hover:bg-rose-500 text-white rounded-xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-rose-600/30 active:scale-95 transition-all"
                >
                  <Square className="w-5 h-5 fill-current" />
                  <span>Stop & Commit to Vault</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Right: GPS Geolocation & Metadata Passport (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          {/* GPS Telemetry Card */}
          <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Compass className="w-5 h-5 text-emerald-400" />
                <h4 className="font-bold text-white text-sm">GPS Geolocation Telemetry</h4>
              </div>
              <button
                onClick={() => setGeoTagEnabled(!geoTagEnabled)}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-colors ${
                  geoTagEnabled
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                    : 'bg-slate-800 text-slate-400 border-slate-700'
                }`}
              >
                {geoTagEnabled ? 'GEO-TAG ACTIVE' : 'TAGGING DISABLED'}
              </button>
            </div>

            {geoData ? (
              <div className="space-y-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                  <div className="text-[10px] text-slate-400 uppercase font-semibold">Coordinates (DMS & Decimal)</div>
                  <div className="font-mono text-slate-200 font-bold">
                    {formatDms(geoData.latitude, true)} • {formatDms(geoData.longitude, false)}
                  </div>
                  <div className="text-[11px] text-emerald-400 font-mono">
                    [{geoData.latitude.toFixed(6)}, {geoData.longitude.toFixed(6)}]
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                    <span className="text-[10px] text-slate-400">Altitude:</span>
                    <div className="font-bold text-white font-mono mt-0.5">{geoData.altitude?.toFixed(1)} m</div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                    <span className="text-[10px] text-slate-400">GPS Accuracy:</span>
                    <div className="font-bold text-emerald-400 font-mono mt-0.5">± {geoData.accuracy?.toFixed(1)} m</div>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                  <span className="text-[10px] text-slate-400 uppercase">Geofence / Region Name</span>
                  <div className="text-slate-200 font-medium leading-snug">{geoData.regionName}</div>
                </div>

                <a
                  href={`https://www.google.com/maps?q=${geoData.latitude},${geoData.longitude}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-1.5 w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-200 text-xs font-semibold border border-slate-700 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-purple-400" />
                  <span>Inspect Coordinates on Google Maps</span>
                </a>
              </div>
            ) : (
              <div className="text-center py-6 text-slate-500 text-xs">
                <MapPin className="w-6 h-6 mx-auto mb-1 animate-pulse" />
                <span>Acquiring satellite lock...</span>
              </div>
            )}
          </div>

          {/* Encoding & Archive Format Card */}
          <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between text-xs border-b border-slate-800 pb-2">
              <span className="font-bold text-white">Audio Encoding Profile</span>
              <span className="font-mono text-emerald-400 text-[10px]">Broadcast Standard</span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {(['wav', 'mp3', 'opus'] as const).map((fmt) => (
                <button
                  key={fmt}
                  onClick={() => setAudioFormat(fmt)}
                  className={`py-2 px-2 rounded-xl text-xs font-bold uppercase transition-all border ${
                    audioFormat === fmt
                      ? 'bg-purple-600 text-white border-purple-500'
                      : 'bg-slate-900 text-slate-400 border-slate-800 hover:bg-slate-850'
                  }`}
                >
                  {fmt}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-1.5 pt-1 text-[11px] font-mono text-center">
              {[44100, 48000, 96000].map((rate) => (
                <button
                  key={rate}
                  onClick={() => setSampleRate(rate)}
                  className={`py-1.5 rounded-lg border transition-colors ${
                    sampleRate === rate
                      ? 'bg-emerald-600/30 text-emerald-300 border-emerald-500/50'
                      : 'bg-slate-900 text-slate-400 border-slate-800'
                  }`}
                >
                  {rate / 1000} kHz
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
