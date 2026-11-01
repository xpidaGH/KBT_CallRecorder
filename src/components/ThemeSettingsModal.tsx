import React, { useEffect } from 'react';
import {
  Palette,
  X,
  Check,
  Sparkles,
  BookOpen,
  Terminal,
  Heart,
  Moon,
  Zap,
  Sliders,
  CheckCircle2
} from 'lucide-react';

export type UiThemeId = 'editorial' | 'technical' | 'warm' | 'dark' | 'vibrant';

export interface ThemeConfig {
  id: UiThemeId;
  name: string;
  subtitle: string;
  icon: React.ReactNode;
  fontBadge: string;
  densityBadge: string;
  paletteBadge: string;
  description: string;
  colors: {
    bg: string;
    card: string;
    border: string;
    accent: string;
    text: string;
  };
  sampleText: string;
}

export const THEME_CONFIGS: ThemeConfig[] = [
  {
    id: 'editorial',
    name: 'Editorial & Refined',
    subtitle: 'Literary elegance with classical serif typography & warm stone paper',
    icon: <BookOpen className="w-5 h-5 text-amber-700" />,
    fontBadge: 'Lora & Playfair Serif',
    densityBadge: 'Generous Whitespace',
    paletteBadge: 'Clean Light & Warm Bronze',
    description: 'Serif fonts, generous whitespace, clean light background, and editorial clarity inspired by modern architectural journals.',
    colors: {
      bg: '#f7f5f0',
      card: '#ffffff',
      border: '#dcd4c5',
      accent: '#92400e',
      text: '#1c1917'
    },
    sampleText: 'Forensic Audio Ingestion & Diarized Telephony Ledger'
  },
  {
    id: 'technical',
    name: 'Technical & Systematic',
    subtitle: 'Cybernetic matrix aesthetic with monospace fonts & wireframe grid borders',
    icon: <Terminal className="w-5 h-5 text-emerald-400" />,
    fontBadge: 'JetBrains & Fira Mono',
    densityBadge: 'High-Density Grid',
    paletteBadge: 'Terminal Emerald Matrix',
    description: 'Monospace fonts, high-density telemetry, visible green wireframe borders, and oscilloscope data visualization.',
    colors: {
      bg: '#030a08',
      card: '#081613',
      border: '#10b981',
      accent: '#10b981',
      text: '#ecfdf5'
    },
    sampleText: 'FFT_48000Hz_PCM_I16 // SYNC_BURST: OK'
  },
  {
    id: 'warm',
    name: 'Warm & Approachable',
    subtitle: 'Friendly pastels, soft peach curves & rounded pill geometry',
    icon: <Heart className="w-5 h-5 text-orange-500" />,
    fontBadge: 'Inter Sans Rounded',
    densityBadge: 'Soft Spacing',
    paletteBadge: 'Pastel Sunset Peach',
    description: 'Pastel cards, rounded pill buttons, soft corners, warm terracotta accents, and a friendly human-centric presence.',
    colors: {
      bg: '#fff7ed',
      card: '#ffffff',
      border: '#fed7aa',
      accent: '#f97316',
      text: '#292524'
    },
    sampleText: 'Clear recording notes, contacts & friendly playback'
  },
  {
    id: 'dark',
    name: 'Elegant Dark',
    subtitle: 'Sleek obsidian dark mode with tailored high-contrast electric accents',
    icon: <Moon className="w-5 h-5 text-violet-400" />,
    fontBadge: 'Inter Crisp Sans',
    densityBadge: 'Balanced Studio',
    paletteBadge: 'Obsidian & Electric Violet',
    description: 'Sleek dark mode with tailored high-contrast accents, deep obsidian surfaces, and electric violet highlights.',
    colors: {
      bg: '#07090e',
      card: '#0e1320',
      border: '#6366f1',
      accent: '#8b5cf6',
      text: '#f8fafc'
    },
    sampleText: 'Deep Obsidian Studio • Studio Headroom VU Metering'
  },
  {
    id: 'vibrant',
    name: 'Vibrant Palette',
    subtitle: 'High-energy, bold color schemes with electric magenta & cyan radiance',
    icon: <Zap className="w-5 h-5 text-pink-400" />,
    fontBadge: 'Vivid Sans Display',
    densityBadge: 'Dynamic Density',
    paletteBadge: 'Electric Magenta & Cyan',
    description: 'High-energy, bold color schemes, neon contrast, and vivid gradients for maximum impact and visual excitement.',
    colors: {
      bg: '#10052a',
      card: '#1a0840',
      border: '#ec4899',
      accent: '#ec4899',
      text: '#ffffff'
    },
    sampleText: 'Dynamic Acoustic Waveforms & Multilingual Real-Time Audio'
  }
];

interface ThemeSettingsModalProps {
  isOpen: boolean;
  activeTheme: UiThemeId;
  onSelectTheme: (themeId: UiThemeId) => void;
  onClose: () => void;
}

export const ThemeSettingsModal: React.FC<ThemeSettingsModalProps> = ({
  isOpen,
  activeTheme,
  onSelectTheme,
  onClose
}) => {
  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn"
      role="dialog"
      aria-modal="true"
      aria-labelledby="theme-modal-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-slate-900 border border-purple-500/30 rounded-3xl p-6 sm:p-7 max-w-2xl w-full shadow-2xl max-h-[90vh] overflow-y-auto space-y-6 animate-scaleUp"
      >
        {/* Modal Header */}
        <div className="flex items-start justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-purple-600 via-pink-500 to-amber-500 flex items-center justify-center text-white shadow-lg shadow-purple-500/25">
              <Palette className="w-5 h-5" />
            </div>
            <div>
              <h3 id="theme-modal-title" className="text-lg font-bold text-white flex items-center gap-2">
                <span>UI Theme Variations</span>
                <span className="px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-300 border border-purple-500/30 text-[10px] font-mono">
                  5 Styles
                </span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Select your preferred visual layout. Changes apply instantly and persist across sessions.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
            title="Close theme settings"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 5 Distinct UI Theme Variations List */}
        <div className="space-y-3.5">
          {THEME_CONFIGS.map((t) => {
            const isSelected = activeTheme === t.id;
            return (
              <div
                key={t.id}
                onClick={() => onSelectTheme(t.id)}
                className={`p-4 rounded-2xl border transition-all cursor-pointer relative group flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  isSelected
                    ? 'bg-purple-950/40 border-purple-500 ring-2 ring-purple-500/50 shadow-lg shadow-purple-950/40'
                    : 'bg-slate-950/70 border-slate-800 hover:border-slate-700 hover:bg-slate-850/60'
                }`}
              >
                {/* Theme Details & Badges */}
                <div className="flex items-start gap-3.5 min-w-0 flex-1">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border"
                    style={{
                      backgroundColor: t.colors.bg,
                      borderColor: t.colors.border
                    }}
                  >
                    {t.icon}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold text-white text-sm group-hover:text-purple-300 transition-colors">
                        {t.name}
                      </h4>
                      {isSelected && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-purple-500 text-white text-[10px] font-bold font-mono">
                          <Check className="w-3 h-3" />
                          <span>Active</span>
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5 line-clamp-1">{t.subtitle}</p>

                    {/* Metadata pills */}
                    <div className="flex flex-wrap items-center gap-1.5 mt-2 text-[10px] font-mono">
                      <span className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-slate-300">
                        {t.fontBadge}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-slate-400">
                        {t.densityBadge}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-slate-400">
                        {t.paletteBadge}
                      </span>
                    </div>

                    {/* Live typography & style sample */}
                    <div
                      className="mt-2.5 p-2 rounded-lg border text-[11px] leading-snug truncate"
                      style={{
                        backgroundColor: t.colors.card,
                        borderColor: t.colors.border,
                        color: t.colors.text,
                        fontFamily:
                          t.id === 'editorial'
                            ? "'Lora', serif"
                            : t.id === 'technical'
                            ? "'JetBrains Mono', monospace"
                            : 'inherit'
                      }}
                    >
                      {t.sampleText}
                    </div>
                  </div>
                </div>

                {/* Color Palette Swatches & Selection Control */}
                <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-2 shrink-0 border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-800/80">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="w-4 h-4 rounded-full border border-black/40 shadow-xs"
                      style={{ backgroundColor: t.colors.bg }}
                      title={`Background: ${t.colors.bg}`}
                    />
                    <span
                      className="w-4 h-4 rounded-full border border-black/40 shadow-xs"
                      style={{ backgroundColor: t.colors.card }}
                      title={`Surface: ${t.colors.card}`}
                    />
                    <span
                      className="w-4 h-4 rounded-full border border-black/40 shadow-xs"
                      style={{ backgroundColor: t.colors.accent }}
                      title={`Accent: ${t.colors.accent}`}
                    />
                    <span
                      className="w-4 h-4 rounded-full border border-black/40 shadow-xs"
                      style={{ backgroundColor: t.colors.text }}
                      title={`Text: ${t.colors.text}`}
                    />
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectTheme(t.id);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm ${
                      isSelected
                        ? 'bg-purple-600 text-white shadow-purple-600/30'
                        : 'bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white'
                    }`}
                  >
                    {isSelected ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Selected</span>
                      </>
                    ) : (
                      <span>Apply Theme</span>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-between border-t border-slate-800 pt-4 text-xs">
          <span className="text-slate-400 font-mono">
            Active Theme: <strong className="text-purple-300 uppercase">{activeTheme}</strong>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white font-semibold transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
