import React, { useState } from 'react';
import { Download, Monitor, Smartphone, Globe, Layers, CheckCircle2, Copy, Sparkles, ExternalLink } from 'lucide-react';

export type BrandLogoVariant = 'desktop-titlebar' | 'mobile-appbar' | 'web-header' | 'large-showcase';

interface KbtBrandLogoProps {
  variant?: BrandLogoVariant;
  className?: string;
  showGlow?: boolean;
  interactive?: boolean;
}

export const KbtBrandLogo: React.FC<KbtBrandLogoProps> = ({
  variant = 'web-header',
  className = '',
  showGlow = true,
  interactive = false
}) => {
  const [isOpenShowcase, setIsOpenShowcase] = useState(false);
  const [copiedText, setCopiedText] = useState<string | null>(null);

  const logoSrc = '/assets/kbt-logo-transparent.png';

  // Sizing and styling mappings based on use case
  const getContainerStyle = () => {
    switch (variant) {
      case 'desktop-titlebar':
        // Desktop (Windows/macOS) Title Bar size: 18x18 to 22x22
        return 'w-5 h-5 p-0.5 rounded-md border border-lime-500/30 shadow-xs shadow-lime-500/20';
      case 'mobile-appbar':
        // Mobile App Bar (iOS/Android): 26x26 to 30x30
        return 'w-7 h-7 p-1 mask-squircle border border-yellow-400/30 shadow-sm shadow-lime-500/30';
      case 'web-header':
        // Web Header Bar (Web Browsers / Web Apps): 38x38 to 42x42
        return 'w-10 h-10 p-1.5 mask-squircle border border-yellow-400/30 shadow-md shadow-lime-500/25';
      case 'large-showcase':
      default:
        // High-res preview
        return 'w-24 h-24 p-3.5 mask-squircle border border-yellow-400/40 shadow-xl shadow-lime-500/40';
    }
  };

  const getDropShadowStyle = () => {
    return showGlow
      ? 'filter drop-shadow-[0_0_8px_rgba(163,230,53,0.55)]'
      : '';
  };

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(label);
    setTimeout(() => setCopiedText(null), 2500);
  };

  return (
    <>
      <div
        onClick={interactive ? () => setIsOpenShowcase(true) : undefined}
        className={`relative inline-flex items-center justify-center bg-gradient-to-br from-zinc-900 to-black select-none shrink-0 ${getContainerStyle()} ${
          interactive ? 'cursor-pointer hover:scale-105 transition-transform' : ''
        } ${className}`}
        title={interactive ? 'Click to inspect Multi-Platform Brand Logo & Title Bar Assets' : 'KBT App Logo'}
      >
        <img
          src={logoSrc}
          alt="KBT App Logo (Tech Green/Yellow Spider)"
          className={`w-full h-full object-contain ${getDropShadowStyle()}`}
          onError={(e) => {
            // Fallback to local image path if relative public asset delay
            (e.target as HTMLImageElement).src = '/src/assets/images/kbt_logo_transparent_1793493157652.jpg';
          }}
        />
      </div>

      {/* MULTI-PLATFORM ASSET & TITLE BAR SHOWCASE MODAL */}
      {isOpenShowcase && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
          <div className="bg-slate-900 border border-lime-500/30 rounded-2xl p-6 max-w-3xl w-full shadow-2xl max-h-[90vh] overflow-y-auto space-y-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 mask-squircle bg-gradient-to-br from-zinc-900 to-black p-1.5 border border-yellow-400/40 flex items-center justify-center shadow-lg shadow-lime-500/30">
                  <img src={logoSrc} alt="KBT Logo" className="w-full h-full object-contain filter drop-shadow-[0_0_8px_rgba(163,230,53,0.6)]" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <span>KBT Multi-Platform Brand & Icon Matrix</span>
                    <span className="px-2 py-0.5 rounded-full bg-lime-500/10 text-lime-400 border border-lime-500/30 text-[10px] font-mono">
                      Integration Guide v9.9.9
                    </span>
                  </h3>
                  <p className="text-xs text-slate-400">
                    Production squircle masks, dimensions, and title bar framing across Desktop, Mobile, and Web
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpenShowcase(false)}
                className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition-colors"
              >
                ✕
              </button>
            </div>

            {/* 3 CORE USE CASE SIZES DISPLAY */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* 1. Desktop Title Bar */}
              <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-200">
                    <Monitor className="w-4 h-4 text-cyan-400" />
                    <span>Desktop Title Bar</span>
                  </div>
                  <span className="text-[10px] font-mono text-cyan-300 bg-cyan-950/60 px-2 py-0.5 rounded border border-cyan-500/30">
                    20×20 px
                  </span>
                </div>

                {/* Windows 11 Title Bar Frame Mockup */}
                <div className="rounded-lg bg-slate-900 border border-slate-700 overflow-hidden shadow-inner">
                  <div className="bg-slate-800/90 px-3 py-1.5 flex items-center justify-between border-b border-slate-700">
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 p-0.5 mask-squircle bg-zinc-900 border border-lime-400/40 flex items-center justify-center">
                        <img src={logoSrc} alt="Title bar icon" className="w-full h-full object-contain filter drop-shadow-[0_0_4px_rgba(163,230,53,0.7)]" />
                      </div>
                      <span className="text-[10px] font-mono text-slate-300 truncate max-w-[90px]">KBT CallRecorder</span>
                    </div>
                    <div className="flex items-center gap-2 text-[9px] text-slate-400 font-mono">
                      <span>—</span>
                      <span>▢</span>
                      <span className="text-rose-400">✕</span>
                    </div>
                  </div>
                  <div className="p-2.5 text-[10px] text-slate-400 font-mono">
                    Tauri v2 • Windows .ico / macOS .icns
                  </div>
                </div>

                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Precision sized for Windows 11 and macOS top title frames with high-DPI subpixel anti-aliasing.
                </p>
              </div>

              {/* 2. Mobile App Bar */}
              <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-200">
                    <Smartphone className="w-4 h-4 text-emerald-400" />
                    <span>Mobile App Bar</span>
                  </div>
                  <span className="text-[10px] font-mono text-emerald-300 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-500/30">
                    28×28 px
                  </span>
                </div>

                {/* Mobile App Bar Mockup */}
                <div className="rounded-lg bg-slate-900 border border-slate-700 overflow-hidden shadow-inner">
                  <div className="bg-slate-950 px-3 py-2 flex items-center justify-between border-b border-slate-800">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 p-0.5 mask-squircle bg-zinc-900 border border-yellow-400/40 flex items-center justify-center shadow-xs shadow-lime-500/40">
                        <img src={logoSrc} alt="Mobile App Bar logo" className="w-full h-full object-contain filter drop-shadow-[0_0_6px_rgba(163,230,53,0.7)]" />
                      </div>
                      <span className="text-[11px] font-bold text-white">CallRecorder</span>
                    </div>
                    <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  </div>
                  <div className="p-2.5 text-[10px] text-slate-400 font-mono">
                    iOS Dynamic Island / Android 14 Adaptive
                  </div>
                </div>

                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Smooth superellipse squircle conforming to authentic Apple and Google Material guidelines.
                </p>
              </div>

              {/* 3. Web Header Bar */}
              <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-200">
                    <Globe className="w-4 h-4 text-purple-400" />
                    <span>Web Header Bar</span>
                  </div>
                  <span className="text-[10px] font-mono text-purple-300 bg-purple-950/60 px-2 py-0.5 rounded border border-purple-500/30">
                    40×40 px
                  </span>
                </div>

                {/* Web Header Mockup */}
                <div className="rounded-lg bg-slate-900 border border-slate-700 overflow-hidden shadow-inner">
                  <div className="bg-slate-900/90 px-3 py-2 flex items-center gap-2.5 border-b border-slate-800">
                    <div className="w-8 h-8 p-1 mask-squircle bg-gradient-to-br from-zinc-900 to-black border border-yellow-400/30 flex items-center justify-center shadow-md shadow-lime-500/30">
                      <img src={logoSrc} alt="Web Header Logo" className="w-full h-full object-contain filter drop-shadow-[0_0_8px_rgba(163,230,53,0.6)]" />
                    </div>
                    <div>
                      <div className="text-[11px] font-black text-white leading-none">KBT_CallRecorder</div>
                      <div className="text-[9px] text-slate-400 font-mono mt-0.5">Vite + React SPA</div>
                    </div>
                  </div>
                  <div className="p-2.5 text-[10px] text-slate-400 font-mono">
                    PWA 192×192 / 512×512 Manifest
                  </div>
                </div>

                <p className="text-[11px] text-slate-400 leading-relaxed">
                  High-contrast brand mark with neon lime acoustic spider emblem and dual-party compliance accents.
                </p>
              </div>
            </div>

            {/* TAILWIND SQUIRCLE MASK CODE SNIPPET (From integration guide) */}
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-300">
                  <Layers className="w-4 h-4 text-lime-400" />
                  <span>Integrated Tailwind CSS Superellipse Squircle Utility</span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(
                      `.mask-squircle {\n  mask-image: url('data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path fill="black" d="M 0,50 C 0,4 4,0 50,0 C 96,0 100,4 100,50 C 100,96 96,100 50,100 C 4,100 0,96 0,50 Z"/></svg>');\n  mask-size: 100% 100%;\n}`,
                      'tailwind-squircle'
                    )
                  }
                  className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-300 font-mono transition-colors"
                >
                  {copiedText === 'tailwind-squircle' ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy CSS</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="text-[11px] font-mono text-lime-300/90 bg-slate-900/90 p-3 rounded-lg overflow-x-auto border border-slate-800">
{`/* Applied in src/index.css via @layer utilities */
.mask-squircle {
  mask-image: url('data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path fill="black" d="M 0,50 C 0,4 4,0 50,0 C 96,0 100,4 100,50 C 100,96 96,100 50,100 C 4,100 0,96 0,50 Z"/></svg>');
  mask-size: 100% 100%;
  -webkit-mask-image: url('data:image/svg+xml;utf8,...');
}`}
              </pre>
            </div>

            {/* TAURI ICON GENERATION WORKFLOW COMMAND */}
            <div className="p-3.5 rounded-xl bg-gradient-to-r from-purple-950/40 to-slate-900 border border-purple-500/30 flex items-center justify-between gap-3 text-xs">
              <div>
                <span className="font-bold text-white block">Tauri Production Icon Generator</span>
                <span className="text-[11px] text-slate-400 font-mono">
                  npm run tauri icon ./public/assets/kbt-logo-transparent.png
                </span>
              </div>
              <a
                href="/assets/kbt-logo-transparent.png"
                download="kbt-logo-transparent.png"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-lime-600 hover:bg-lime-500 text-slate-950 font-bold text-xs transition-colors shrink-0 shadow-sm"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Save Master PNG</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
