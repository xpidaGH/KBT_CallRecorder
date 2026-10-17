import React, { useState, useEffect } from 'react';
import {
  Sliders,
  Sparkles,
  Plus,
  Trash2,
  Check,
  Music,
  Mic,
  Radio,
  FileCheck,
  Headphones,
  Settings,
  ChevronDown,
  ChevronUp,
  X,
  Volume2,
  Activity,
  Layers,
  Save
} from 'lucide-react';
import {
  RecordingPreset,
  DEFAULT_RECORDING_PRESETS,
  AVAILABLE_SAMPLE_RATES,
  AVAILABLE_BIT_DEPTHS,
  VAD_SENSITIVITY_MODES
} from '../data/recordingPresets';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { collection, doc, setDoc, deleteDoc, onSnapshot } from 'firebase/firestore';

interface RecordingPresetsManagerProps {
  activePresetId: string;
  onSelectPreset: (preset: RecordingPreset) => void;
  currentSettings?: {
    sampleRate: number;
    bitDepth?: number;
    audioFormat?: 'wav' | 'mp3' | 'opus';
    gainDb?: number;
    agcEnabled?: boolean;
    vadThresholdDb?: number;
    vadEnabled?: boolean;
  };
}

export const RecordingPresetsManager: React.FC<RecordingPresetsManagerProps> = ({
  activePresetId,
  onSelectPreset,
  currentSettings,
}) => {
  const [presets, setPresets] = useState<RecordingPreset[]>(() => {
    try {
      const saved = localStorage.getItem('kbt_custom_presets');
      if (saved) {
        const parsed = JSON.parse(saved);
        return [...DEFAULT_RECORDING_PRESETS, ...parsed];
      }
    } catch (e) {
      console.warn('Failed to parse cached presets', e);
    }
    return DEFAULT_RECORDING_PRESETS;
  });

  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [isDetailsExpanded, setIsDetailsExpanded] = useState<boolean>(false);

  // Form State for creating custom preset
  const [formName, setFormName] = useState<string>('');
  const [formCategory, setFormCategory] = useState<RecordingPreset['category']>('custom');
  const [formDescription, setFormDescription] = useState<string>('');
  const [formSampleRate, setFormSampleRate] = useState<number>(currentSettings?.sampleRate || 48000);
  const [formBitDepth, setFormBitDepth] = useState<16 | 24 | 32>(24);
  const [formAudioFormat, setFormAudioFormat] = useState<'wav' | 'mp3' | 'opus'>(currentSettings?.audioFormat || 'wav');
  const [formVadEnabled, setFormVadEnabled] = useState<boolean>(currentSettings?.vadEnabled ?? true);
  const [formVadThreshold, setFormVadThreshold] = useState<number>(currentSettings?.vadThresholdDb || -32);
  const [formVadMode, setFormVadMode] = useState<'aggressive' | 'moderate' | 'gentle' | 'off'>('moderate');
  const [formGainDb, setFormGainDb] = useState<number>(currentSettings?.gainDb || 4.0);
  const [formAgc, setFormAgc] = useState<boolean>(currentSettings?.agcEnabled ?? true);

  // Sync custom presets with Firestore if user is logged in
  useEffect(() => {
    const user = auth.currentUser;
    if (!user) return;

    try {
      const presetsRef = collection(db, 'users', user.uid, 'recording_presets');
      const unsubscribe = onSnapshot(
        presetsRef,
        (snapshot) => {
          const cloudCustomPresets: RecordingPreset[] = [];
          snapshot.forEach((docSnap) => {
            cloudCustomPresets.push(docSnap.data() as RecordingPreset);
          });

          if (cloudCustomPresets.length > 0) {
            setPresets((prev) => {
              const builtIns = prev.filter((p) => p.isBuiltIn);
              const merged = [...builtIns];
              cloudCustomPresets.forEach((cp) => {
                if (!merged.some((p) => p.id === cp.id)) {
                  merged.push(cp);
                }
              });
              return merged;
            });
          }
        },
        (error) => {
          handleFirestoreError(error, OperationType.LIST, 'users/recording_presets');
        }
      );

      return () => unsubscribe();
    } catch (err) {
      console.warn('Firestore preset listener initialization skipped:', err);
    }
  }, []);

  const activePreset = presets.find((p) => p.id === activePresetId) || presets[0];

  const getPresetIcon = (cat: RecordingPreset['category']) => {
    switch (cat) {
      case 'podcast':
        return <Headphones className="w-4 h-4" />;
      case 'voicememo':
        return <Mic className="w-4 h-4" />;
      case 'music':
        return <Music className="w-4 h-4" />;
      case 'interview':
        return <Radio className="w-4 h-4" />;
      case 'courtroom':
        return <FileCheck className="w-4 h-4" />;
      default:
        return <Sliders className="w-4 h-4" />;
    }
  };

  const handleSaveCustomPreset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) return;

    const newPreset: RecordingPreset = {
      id: `custom-${Date.now().toString(36)}`,
      name: formName.trim(),
      category: formCategory,
      description: formDescription.trim() || `Custom DSP preset (${formSampleRate}Hz • ${formBitDepth}-bit • VAD ${formVadEnabled ? formVadThreshold + 'dB' : 'Off'})`,
      sampleRate: formSampleRate,
      bitDepth: formBitDepth,
      audioFormat: formAudioFormat,
      channels: formCategory === 'voicememo' ? 1 : 2,
      gainDb: formGainDb,
      agcEnabled: formAgc,
      noiseSuppression: formVadEnabled,
      vad: {
        enabled: formVadEnabled,
        thresholdDb: formVadThreshold,
        silenceTimeoutMs: formVadMode === 'aggressive' ? 800 : formVadMode === 'gentle' ? 1500 : 1200,
        speechHangoverMs: formVadMode === 'aggressive' ? 200 : formVadMode === 'gentle' ? 400 : 350,
        mode: formVadMode,
        energySmoothing: 0.85,
      },
      isBuiltIn: false,
      color: '#38bdf8', // sky-400
      bgGradient: 'from-sky-950/40 via-sky-900/20 to-slate-900',
      tag: `${formSampleRate / 1000}kHz • ${formBitDepth}-bit • ${formVadEnabled ? `VAD ${formVadThreshold}dB` : 'VAD Off'}`,
      recommendedFor: 'Custom User Workflow',
      createdAt: new Date().toLocaleTimeString(),
    };

    const updatedPresets = [...presets, newPreset];
    setPresets(updatedPresets);

    // Save custom ones to localStorage
    const customs = updatedPresets.filter((p) => !p.isBuiltIn);
    try {
      localStorage.setItem('kbt_custom_presets', JSON.stringify(customs));
    } catch (err) {
      console.warn('Failed to cache custom presets to localStorage', err);
    }

    // Save to Firestore if authenticated
    const user = auth.currentUser;
    if (user) {
      try {
        const docRef = doc(db, 'users', user.uid, 'recording_presets', newPreset.id);
        await setDoc(docRef, { ...newPreset, userId: user.uid });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/recording_presets/${newPreset.id}`);
      }
    }

    onSelectPreset(newPreset);
    setIsCreateModalOpen(false);
    setFormName('');
    setFormDescription('');
  };

  const handleDeleteCustomPreset = async (presetId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = presets.filter((p) => p.id !== presetId);
    setPresets(updated);

    const customs = updated.filter((p) => !p.isBuiltIn);
    try {
      localStorage.setItem('kbt_custom_presets', JSON.stringify(customs));
    } catch (err) {
      console.warn('Failed to update localStorage', err);
    }

    const user = auth.currentUser;
    if (user) {
      try {
        const docRef = doc(db, 'users', user.uid, 'recording_presets', presetId);
        await deleteDoc(docRef);
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/recording_presets/${presetId}`);
      }
    }

    if (activePresetId === presetId) {
      onSelectPreset(presets[0]);
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-lg space-y-4">
      {/* Top Header: Title, Active Badge & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-purple-500/20 border border-purple-500/30 flex items-center justify-center text-purple-400">
            <Sliders className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-white tracking-wide">Recording Presets & DSP Profiles</h3>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-purple-500/10 text-purple-300 border border-purple-500/30">
                1-Click Environment Switch
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Instantly configure sample rate, 24/32-bit quantization, and Voice Activity Detection (VAD)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsDetailsExpanded(!isDetailsExpanded)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium border border-slate-700 transition-colors"
          >
            <Activity className="w-3.5 h-3.5 text-purple-400" />
            <span>{isDetailsExpanded ? 'Hide Specs' : 'View Preset Specs'}</span>
            {isDetailsExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold shadow-sm shadow-purple-600/30 transition-all active:scale-95"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Custom Preset</span>
          </button>
        </div>
      </div>

      {/* Preset Cards Selector Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-2.5">
        {presets.map((preset) => {
          const isSelected = preset.id === activePresetId;
          return (
            <div
              key={preset.id}
              onClick={() => onSelectPreset(preset)}
              className={`group relative p-3 rounded-xl border text-left cursor-pointer transition-all ${
                isSelected
                  ? 'bg-slate-800/90 border-purple-500 shadow-md shadow-purple-600/20 ring-1 ring-purple-500/40'
                  : 'bg-slate-950/60 border-slate-800/80 hover:bg-slate-800/50 hover:border-slate-700 text-slate-300'
              }`}
            >
              {/* Category Icon & Name */}
              <div className="flex items-center justify-between gap-1.5 mb-1.5">
                <div className="flex items-center gap-2">
                  <div
                    className={`p-1.5 rounded-lg text-white ${
                      isSelected ? 'bg-purple-600 shadow-sm' : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {getPresetIcon(preset.category)}
                  </div>
                  <span className={`text-xs font-bold ${isSelected ? 'text-white' : 'text-slate-200'}`}>
                    {preset.name}
                  </span>
                </div>

                {isSelected ? (
                  <span className="w-4 h-4 rounded-full bg-emerald-500 text-white flex items-center justify-center text-[10px]">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </span>
                ) : !preset.isBuiltIn ? (
                  <button
                    onClick={(e) => handleDeleteCustomPreset(preset.id, e)}
                    className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-red-500/20 text-red-400 transition-opacity"
                    title="Delete custom preset"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                ) : null}
              </div>

              {/* Tag Pill */}
              <div className="font-mono text-[10px] text-slate-400 mb-1">
                {preset.tag}
              </div>

              {/* Description */}
              <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">
                {preset.description}
              </p>

              {/* Micro VAD Indicator */}
              <div className="mt-2.5 pt-2 border-t border-slate-800/60 flex items-center justify-between text-[10px]">
                <span className="text-slate-400">VAD Mode:</span>
                <span className={`font-semibold ${preset.vad.enabled ? 'text-emerald-400' : 'text-slate-400'}`}>
                  {preset.vad.enabled ? `${preset.vad.mode.toUpperCase()} (${preset.vad.thresholdDb}dB)` : 'CONTINUOUS'}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Expanded Spec Breakdown Drawer */}
      {isDetailsExpanded && activePreset && (
        <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-3 animate-fadeIn">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-xs font-bold text-white">Active Profile Parameters: {activePreset.name}</span>
            </div>
            <span className="text-[11px] font-mono text-purple-300 bg-purple-500/10 px-2 py-0.5 rounded border border-purple-500/20">
              {activePreset.recommendedFor}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3 text-xs">
            <div className="bg-slate-900/90 p-2.5 rounded-lg border border-slate-800">
              <div className="text-[10px] text-slate-400 uppercase font-mono">Sample Rate</div>
              <div className="text-sm font-bold text-emerald-400 font-mono mt-0.5">{activePreset.sampleRate.toLocaleString()} Hz</div>
              <div className="text-[10px] text-slate-400">Nyquist limit: {activePreset.sampleRate / 2000} kHz</div>
            </div>

            <div className="bg-slate-900/90 p-2.5 rounded-lg border border-slate-800">
              <div className="text-[10px] text-slate-400 uppercase font-mono">Bit Depth</div>
              <div className="text-sm font-bold text-sky-400 font-mono mt-0.5">{activePreset.bitDepth}-bit PCM</div>
              <div className="text-[10px] text-slate-400">
                {activePreset.bitDepth === 32 ? '32-bit Float Dynamic' : `${activePreset.bitDepth * 6} dB SNR`}
              </div>
            </div>

            <div className="bg-slate-900/90 p-2.5 rounded-lg border border-slate-800">
              <div className="text-[10px] text-slate-400 uppercase font-mono">Audio Format</div>
              <div className="text-sm font-bold text-purple-400 font-mono mt-0.5 uppercase">{activePreset.audioFormat}</div>
              <div className="text-[10px] text-slate-400">{activePreset.channels === 2 ? 'Stereo (Dual Track)' : 'Mono Track'}</div>
            </div>

            <div className="bg-slate-900/90 p-2.5 rounded-lg border border-slate-800">
              <div className="text-[10px] text-slate-400 uppercase font-mono">VAD Threshold</div>
              <div className="text-sm font-bold text-amber-400 font-mono mt-0.5">
                {activePreset.vad.enabled ? `${activePreset.vad.thresholdDb} dBFS` : 'Bypassed'}
              </div>
              <div className="text-[10px] text-slate-400">
                {activePreset.vad.enabled ? `Hangover: ${activePreset.vad.speechHangoverMs}ms` : 'Continuous recording'}
              </div>
            </div>

            <div className="bg-slate-900/90 p-2.5 rounded-lg border border-slate-800">
              <div className="text-[10px] text-slate-400 uppercase font-mono">Input Preamp Gain</div>
              <div className="text-sm font-bold text-pink-400 font-mono mt-0.5">+{activePreset.gainDb.toFixed(1)} dB</div>
              <div className="text-[10px] text-slate-400">{activePreset.agcEnabled ? 'AGC Leveler On' : 'Fixed Linear Gain'}</div>
            </div>

            <div className="bg-slate-900/90 p-2.5 rounded-lg border border-slate-800">
              <div className="text-[10px] text-slate-400 uppercase font-mono">Spectral Cleaner</div>
              <div className="text-sm font-bold text-indigo-400 font-mono mt-0.5">
                {activePreset.noiseSuppression ? 'Active' : 'Pass-Through'}
              </div>
              <div className="text-[10px] text-slate-400">Spectral Subtraction</div>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Create Custom Preset */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fadeIn">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl space-y-4">
            <div className="px-6 pt-5 pb-3 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-purple-400" />
                <h3 className="text-base font-bold text-white">Create Custom Recording Preset</h3>
              </div>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCustomPreset} className="px-6 pb-6 space-y-4 text-xs">
              {/* Preset Name & Category */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-medium mb-1">Preset Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. ASMR High Gain / Courtroom"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-500 focus:outline-none focus:border-purple-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-medium mb-1">Environment Category</label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-purple-500"
                  >
                    <option value="podcast">Podcasting</option>
                    <option value="voicememo">Voice Memo</option>
                    <option value="music">High-Fidelity Music</option>
                    <option value="interview">Interview Studio</option>
                    <option value="courtroom">Courtroom Compliance</option>
                    <option value="custom">Custom Audio Lab</option>
                  </select>
                </div>
              </div>

              {/* Sample Rate & Bit Depth */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-medium mb-1">Sample Rate (Hz)</label>
                  <select
                    value={formSampleRate}
                    onChange={(e) => setFormSampleRate(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-purple-500"
                  >
                    {AVAILABLE_SAMPLE_RATES.map((sr) => (
                      <option key={sr.value} value={sr.value}>
                        {sr.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-medium mb-1">Quantization / Bit Depth</label>
                  <select
                    value={formBitDepth}
                    onChange={(e) => setFormBitDepth(Number(e.target.value) as any)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-purple-500"
                  >
                    {AVAILABLE_BIT_DEPTHS.map((bd) => (
                      <option key={bd.value} value={bd.value}>
                        {bd.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Format & Preamp Gain */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-medium mb-1">Output Audio Container</label>
                  <select
                    value={formAudioFormat}
                    onChange={(e) => setFormAudioFormat(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-purple-500"
                  >
                    <option value="wav">WAV (Linear Uncompressed PCM)</option>
                    <option value="mp3">MP3 (MPEG Layer 3 with ID3v2 Tags)</option>
                    <option value="opus">Opus (Low Latency Web Audio)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-medium mb-1">
                    Preamp Gain: +{formGainDb.toFixed(1)} dB
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="18"
                    step="0.5"
                    value={formGainDb}
                    onChange={(e) => setFormGainDb(Number(e.target.value))}
                    className="w-full accent-purple-500"
                  />
                </div>
              </div>

              {/* VAD Settings Box */}
              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Volume2 className="w-4 h-4 text-emerald-400" />
                    <span className="font-semibold text-slate-200">Voice Activity Detection (VAD)</span>
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <span className="text-[11px] text-slate-400">{formVadEnabled ? 'Enabled' : 'Bypassed'}</span>
                    <input
                      type="checkbox"
                      checked={formVadEnabled}
                      onChange={(e) => setFormVadEnabled(e.target.checked)}
                      className="accent-purple-500 rounded"
                    />
                  </label>
                </div>

                {formVadEnabled && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-800/80">
                    <div>
                      <label className="block text-slate-400 text-[11px] mb-1">
                        Threshold: {formVadThreshold} dBFS
                      </label>
                      <input
                        type="range"
                        min="-55"
                        max="-15"
                        step="1"
                        value={formVadThreshold}
                        onChange={(e) => setFormVadThreshold(Number(e.target.value))}
                        className="w-full accent-emerald-500"
                      />
                      <span className="text-[10px] text-slate-500">Lower = more sensitive to soft voices</span>
                    </div>

                    <div>
                      <label className="block text-slate-400 text-[11px] mb-1">VAD Sensitivity Mode</label>
                      <select
                        value={formVadMode}
                        onChange={(e) => setFormVadMode(e.target.value as any)}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-white text-xs"
                      >
                        {VAD_SENSITIVITY_MODES.filter((m) => m.value !== 'off').map((mode) => (
                          <option key={mode.value} value={mode.value}>
                            {mode.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}
              </div>

              {/* Description */}
              <div>
                <label className="block text-slate-300 font-medium mb-1">Notes / Description (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Tuned for acoustic nylon guitar with high headroom"
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-500 focus:outline-none focus:border-purple-500"
                />
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold shadow-md shadow-purple-600/30"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Preset</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
