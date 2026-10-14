import React, { useState } from 'react';
import {
  Code2,
  Terminal,
  Play,
  Copy,
  Check,
  Layers,
  Cpu,
  ShieldCheck,
  Sparkles,
  Download,
  Flame,
  ArrowRight
} from 'lucide-react';
import { ALL_LANGUAGES, ARCHITECTURAL_LAYERS, HYBRID_MULTI_LANG_TEMPLATE, LanguageModule } from '../data/languagesMatrix';

export const CodeStudioExplorer: React.FC = () => {
  const [selectedLayerIndex, setSelectedLayerIndex] = useState<number>(0);
  const [selectedLangId, setSelectedLangId] = useState<string>('rust');
  const [activeTab, setActiveTab] = useState<'languages' | 'hybrid-bridge'>('languages');
  const [copied, setCopied] = useState<boolean>(false);
  const [benchmarkLogs, setBenchmarkLogs] = useState<{ [id: string]: string }>({});
  const [isRunningBenchmark, setIsRunningBenchmark] = useState<boolean>(false);

  const currentLayer = ARCHITECTURAL_LAYERS[selectedLayerIndex];
  const layerLanguages = ALL_LANGUAGES.filter((l) => l.layer === currentLayer.name);
  const activeLanguage: LanguageModule = ALL_LANGUAGES.find((l) => l.id === selectedLangId) || ALL_LANGUAGES[0];

  const handleCopyCode = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleRunBenchmark = () => {
    setIsRunningBenchmark(true);
    setBenchmarkLogs((prev) => ({
      ...prev,
      [activeLanguage.id]: `[SPAWNING CONTAINER] Compiling ${activeLanguage.filename}...\n[INFO] Initializing runtime sandbox & memory monitors...\n`
    }));

    setTimeout(() => {
      setBenchmarkLogs((prev) => ({
        ...prev,
        [activeLanguage.id]: (prev[activeLanguage.id] || '') + activeLanguage.benchmarkOutput
      }));
      setIsRunningBenchmark(false);
    }, 700);
  };

  return (
    <div className="space-y-6">
      {/* Top Architecture Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-slate-900 border border-slate-800">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-purple-500/20 text-purple-300">
            <Cpu className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-white text-base">22-Language Polyglot Capstone Matrix</h3>
            <p className="text-xs text-slate-400">
              Explore production-grade implementations mapped across the 4 architectural layers
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
          <button
            onClick={() => setActiveTab('languages')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
              activeTab === 'languages'
                ? 'bg-purple-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            22 Languages Explorer
          </button>
          <button
            onClick={() => setActiveTab('hybrid-bridge')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition-all flex items-center gap-1.5 ${
              activeTab === 'hybrid-bridge'
                ? 'bg-pink-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Flame className="w-3.5 h-3.5 text-pink-300" />
            <span>Hybrid FFI Bridge (Rust ↔ Java)</span>
          </button>
        </div>
      </div>

      {activeTab === 'languages' ? (
        <div className="space-y-6">
          {/* Layer Selector Chips */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {ARCHITECTURAL_LAYERS.map((layer, idx) => (
              <button
                key={layer.name}
                onClick={() => {
                  setSelectedLayerIndex(idx);
                  const firstInLayer = ALL_LANGUAGES.find((l) => l.layer === layer.name);
                  if (firstInLayer) setSelectedLangId(firstInLayer.id);
                }}
                className={`p-3.5 rounded-xl border text-left transition-all ${
                  selectedLayerIndex === idx
                    ? `bg-gradient-to-br ${layer.color} shadow-lg ring-1 ring-purple-500/50`
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:bg-slate-850'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-bold mb-1">
                  <span>{layer.badge}</span>
                  <span className="text-[10px] opacity-75 font-mono">
                    {ALL_LANGUAGES.filter((l) => l.layer === layer.name).length} Stacks
                  </span>
                </div>
                <h4 className="font-bold text-white text-sm mb-1">{layer.name}</h4>
                <p className="text-[11px] text-slate-400 leading-snug line-clamp-2">
                  {layer.description}
                </p>
              </button>
            ))}
          </div>

          {/* Languages in Current Layer */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {layerLanguages.map((lang) => (
              <button
                key={lang.id}
                onClick={() => setSelectedLangId(lang.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border ${
                  selectedLangId === lang.id
                    ? 'bg-purple-600 text-white border-purple-500 shadow-md shadow-purple-600/30'
                    : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span>{lang.name}</span>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-black/30">
                    M{lang.milestone}
                  </span>
                </div>
              </button>
            ))}
          </div>

          {/* Code Viewer & Benchmark Deck */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Code Panel (7 cols) */}
            <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl flex flex-col">
              <div className="p-4 bg-slate-950/80 border-b border-slate-800 flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white text-sm">{activeLanguage.filename}</span>
                    <span className="px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 text-[10px] font-mono">
                      {activeLanguage.name}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">{activeLanguage.role}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleCopyCode(activeLanguage.codeSnippet)}
                    className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors border border-slate-700"
                    title="Copy Source Code"
                  >
                    {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Code Pre Container */}
              <div className="p-4 bg-slate-950 overflow-x-auto flex-1 font-mono text-xs leading-relaxed text-slate-300 max-h-[460px]">
                <pre>{activeLanguage.codeSnippet}</pre>
              </div>
            </div>

            {/* Test & Benchmark Runner Panel (5 cols) */}
            <div className="lg:col-span-5 space-y-4">
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-white text-sm flex items-center gap-2">
                    <Terminal className="w-4 h-4 text-purple-400" />
                    <span>Virtual Test & Benchmark Runner</span>
                  </h4>
                  <button
                    onClick={handleRunBenchmark}
                    disabled={isRunningBenchmark}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white text-xs font-semibold shadow-md shadow-purple-600/30 transition-all active:scale-95"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>{isRunningBenchmark ? 'Running...' : 'Run Test'}</span>
                  </button>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-950 font-mono text-xs text-emerald-400 border border-slate-800/80 min-h-[220px] max-h-[300px] overflow-y-auto whitespace-pre-wrap">
                  {benchmarkLogs[activeLanguage.id] || (
                    <span className="text-slate-500">
                      Click 'Run Test' above to execute the virtual container benchmark for {activeLanguage.name} ({activeLanguage.filename}).
                    </span>
                  )}
                </div>

                {/* Milestone Badge info */}
                <div className="p-3 rounded-xl bg-slate-800/40 border border-slate-800 text-xs text-slate-300 space-y-1">
                  <div className="font-semibold text-purple-300">
                    Capstone Milestone #{activeLanguage.milestone} Task
                  </div>
                  <p className="text-slate-400 text-[11px] leading-snug">
                    Category: {activeLanguage.category}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* HYBRID BRIDGE TEMPLATE VIEW */
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
          <div className="border-b border-slate-800 pb-4">
            <div className="flex items-center gap-2 mb-2">
              <span className="px-2.5 py-0.5 rounded-full bg-pink-500/20 text-pink-300 border border-pink-500/30 text-xs font-bold uppercase">
                Core Challenge
              </span>
              <h3 className="text-xl font-bold text-white">
                {HYBRID_MULTI_LANG_TEMPLATE.title}
              </h3>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">
              {HYBRID_MULTI_LANG_TEMPLATE.description}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Rust Ring Buffer */}
            <div className="bg-slate-950 rounded-xl border border-slate-800 p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-amber-400 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-amber-400" />
                  <span>Rust Zero-Copy FFI Export</span>
                </span>
                <span className="text-slate-500 font-mono">kbt_ring_buffer.rs</span>
              </div>
              <pre className="font-mono text-xs text-slate-300 overflow-x-auto p-3 rounded-lg bg-slate-900 border border-slate-800">
                {HYBRID_MULTI_LANG_TEMPLATE.rustCode}
              </pre>
            </div>

            {/* Java Virtual Threads */}
            <div className="bg-slate-950 rounded-xl border border-slate-800 p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-cyan-400 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-cyan-400" />
                  <span>Java 22+ Project Loom Mixer</span>
                </span>
                <span className="text-slate-500 font-mono">AudioMixerEngine.java</span>
              </div>
              <pre className="font-mono text-xs text-slate-300 overflow-x-auto p-3 rounded-lg bg-slate-900 border border-slate-800">
                {HYBRID_MULTI_LANG_TEMPLATE.javaCode}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
