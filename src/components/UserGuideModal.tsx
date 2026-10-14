import React, { useState, useEffect } from 'react';
import {
  X,
  Volume2,
  VolumeX,
  Play,
  Pause,
  Square,
  Globe,
  Search,
  Copy,
  Check,
  BookOpen,
  Sparkles,
  Info,
  ShieldAlert
} from 'lucide-react';
import { USER_GUIDE_TRANSLATIONS, TranslationGuide } from '../data/translations';
import { ttsEngine, TtsState } from '../utils/ttsEngine';

interface UserGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialLang?: string;
}

export const UserGuideModal: React.FC<UserGuideModalProps> = ({
  isOpen,
  onClose,
  initialLang = 'en'
}) => {
  const [selectedLang, setSelectedLang] = useState<string>(initialLang);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);
  const [ttsState, setTtsState] = useState<TtsState>({
    isSpeaking: false,
    isPaused: false,
    currentLanguage: 'en-US',
    voiceName: 'Default Voice'
  });
  const [speechRate, setSpeechRate] = useState<number>(1.0);

  useEffect(() => {
    setSelectedLang(initialLang);
  }, [initialLang]);

  useEffect(() => {
    const unsubscribe = ttsEngine.subscribe((state) => {
      setTtsState(state);
    });
    return () => {
      unsubscribe();
      ttsEngine.stop();
    };
  }, []);

  if (!isOpen) return null;

  const currentGuide: TranslationGuide =
    USER_GUIDE_TRANSLATIONS[selectedLang] || USER_GUIDE_TRANSLATIONS['en'];
  const isRtl = currentGuide.dir === 'rtl';

  const handleLanguageChange = (langCode: string) => {
    ttsEngine.stop();
    setSelectedLang(langCode);
  };

  const handleStartSpeaking = () => {
    const fullText = `${currentGuide.title}. ${currentGuide.subtitle}. ${currentGuide.quickSummary}. ${currentGuide.sections.map(s => `${s.heading}: ${s.content}`).join(' ')}`;
    ttsEngine.speakText(fullText, currentGuide.bcp47, { rate: speechRate });
  };

  const handleTogglePause = () => {
    if (ttsState.isPaused) {
      ttsEngine.resume();
    } else {
      ttsEngine.pause();
    }
  };

  const handleStopSpeaking = () => {
    ttsEngine.stop();
  };

  const handleRateChange = (rate: number) => {
    setSpeechRate(rate);
    ttsEngine.setRate(rate);
  };

  const handleCopy = () => {
    const fullText = `# ${currentGuide.title}\n## ${currentGuide.subtitle}\n\n${currentGuide.quickSummary}\n\n` +
      currentGuide.sections.map(s => `### ${s.heading}\n${s.content}\n`).join('\n');
    navigator.clipboard.writeText(fullText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const filteredSections = currentGuide.sections.filter(
    (sec) =>
      sec.heading.toLowerCase().includes(searchQuery.toLowerCase()) ||
      sec.content.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/80 backdrop-blur-md animate-fadeIn">
      <div
        className="relative w-full max-w-5xl max-h-[92vh] flex flex-col bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden"
        dir={isRtl ? 'rtl' : 'ltr'}
      >
        {/* Top Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 p-4 sm:p-6 border-b border-slate-800 bg-slate-900/95 sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-pink-500 via-purple-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-purple-500/20">
              <BookOpen className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-white tracking-tight">
                  KBT_CallRecorder User Guide
                </h2>
                <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30">
                  22 Languages
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Official Capstone Architecture Manual & Dual-Party Compliance Specification
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Language Dropdown */}
            <div className="relative flex items-center">
              <Globe className="w-4 h-4 text-purple-400 absolute left-3 pointer-events-none" />
              <select
                value={selectedLang}
                onChange={(e) => handleLanguageChange(e.target.value)}
                className="pl-9 pr-8 py-2 bg-slate-800 hover:bg-slate-750 text-slate-100 text-sm font-medium rounded-xl border border-purple-500/30 focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all appearance-none cursor-pointer shadow-inner"
              >
                {Object.values(USER_GUIDE_TRANSLATIONS).map((tr) => (
                  <option key={tr.code} value={tr.code}>
                    {tr.nativeName} ({tr.name})
                  </option>
                ))}
              </select>
            </div>

            {/* Copy Button */}
            <button
              onClick={handleCopy}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors border border-slate-700"
              title="Copy Guide Markdown"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            </button>

            {/* Close Button */}
            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-800 hover:bg-rose-500/20 hover:text-rose-300 text-slate-400 transition-colors border border-slate-700"
              title="Close Guide"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Multilingual Text-to-Speech (TTS) Control Bar */}
        <div className="px-4 sm:px-6 py-3 bg-gradient-to-r from-purple-950/40 via-indigo-950/30 to-slate-900 border-b border-purple-500/20 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <div className={`p-2 rounded-lg ${ttsState.isSpeaking ? 'bg-pink-500 text-white animate-pulse' : 'bg-slate-800 text-purple-400'}`}>
              {ttsState.isSpeaking ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </div>
            <div>
              <div className="font-semibold text-slate-200 flex items-center gap-1.5">
                <span>Text-to-Speech Engine</span>
                <span className="text-[10px] text-purple-400 font-mono">({currentGuide.bcp47})</span>
              </div>
              <div className="text-[11px] text-slate-400 truncate max-w-xs">
                Voice: {ttsState.voiceName}
              </div>
            </div>
          </div>

          {/* Voice Wave Animation when speaking */}
          {ttsState.isSpeaking && (
            <div className="flex items-center gap-1 px-3 py-1 rounded-full bg-pink-500/10 border border-pink-500/30">
              <span className="w-1 h-3 bg-pink-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
              <span className="w-1 h-5 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
              <span className="w-1 h-2 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              <span className="w-1 h-4 bg-pink-400 rounded-full animate-bounce" style={{ animationDelay: '450ms' }} />
              <span className="text-[11px] text-pink-300 font-medium ml-1">Narrating in {currentGuide.nativeName}...</span>
            </div>
          )}

          {/* Playback Controls */}
          <div className="flex items-center gap-2">
            {!ttsState.isSpeaking ? (
              <button
                onClick={handleStartSpeaking}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-medium transition-all shadow-md shadow-purple-600/30 active:scale-95"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Listen Guide (TTS)</span>
              </button>
            ) : (
              <>
                <button
                  onClick={handleTogglePause}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-medium transition-all"
                >
                  {ttsState.isPaused ? (
                    <>
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Resume</span>
                    </>
                  ) : (
                    <>
                      <Pause className="w-3.5 h-3.5 fill-current" />
                      <span>Pause</span>
                    </>
                  )}
                </button>
                <button
                  onClick={handleStopSpeaking}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600/80 hover:bg-rose-500 text-white font-medium transition-all"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                  <span>Stop</span>
                </button>
              </>
            )}

            {/* Speed selection */}
            <div className="hidden sm:flex items-center gap-1 ml-2 pl-2 border-l border-slate-700">
              <span className="text-[10px] text-slate-400 mr-1">Speed:</span>
              {[0.75, 1.0, 1.25, 1.5].map((rate) => (
                <button
                  key={rate}
                  onClick={() => handleRateChange(rate)}
                  className={`px-1.5 py-0.5 rounded text-[10px] font-semibold transition-colors ${
                    speechRate === rate
                      ? 'bg-purple-500 text-white'
                      : 'bg-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {rate}x
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Search & Filter Bar */}
        <div className="p-4 bg-slate-900/60 border-b border-slate-800/80 flex items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
            <input
              type="text"
              placeholder={`Search guide in ${currentGuide.name}...`}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-950/60 border border-slate-800 rounded-xl text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-purple-500"
            />
          </div>
          <div className="text-xs text-slate-400 hidden md:block">
            Showing {filteredSections.length} of {currentGuide.sections.length} chapters
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-8 space-y-6">
          {/* Main Title & Hero Banner */}
          <div className="p-6 rounded-2xl bg-gradient-to-br from-purple-900/30 via-slate-800/40 to-slate-900 border border-purple-500/20 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />
            <div className="flex items-start gap-4">
              <div className="p-3 rounded-xl bg-purple-500/20 border border-purple-500/30 text-purple-300">
                <Sparkles className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                  {currentGuide.title}
                </h1>
                <p className="text-sm sm:text-base text-purple-300/90 mt-1 font-medium">
                  {currentGuide.subtitle}
                </p>
                <p className="text-xs sm:text-sm text-slate-300 mt-3 leading-relaxed bg-slate-950/40 p-4 rounded-xl border border-slate-800">
                  {currentGuide.quickSummary}
                </p>
              </div>
            </div>
          </div>

          {/* Legal Compliance Notice Badge */}
          <div className="flex items-start gap-3 p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs sm:text-sm">
            <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-amber-300">Compliance First Warning: </span>
              In strict jurisdictions, recording conversations without both participants' consent is unlawful.
              KBT_CallRecorder embeds the mandatory 1400Hz intermittent audio tone injection (every 15s) and verbal disclosures, failing closed if consent tone injection fails.
            </div>
          </div>

          {/* Section Chapters */}
          <div className="space-y-4">
            {filteredSections.map((section, idx) => (
              <div
                key={idx}
                className="p-5 rounded-xl bg-slate-800/40 hover:bg-slate-800/60 border border-slate-800 hover:border-purple-500/30 transition-all group"
              >
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-6 h-6 rounded-lg bg-purple-500/20 flex items-center justify-center text-xs font-bold text-purple-300">
                    {idx + 1}
                  </div>
                  <h3 className="text-base sm:text-lg font-bold text-slate-100 group-hover:text-purple-300 transition-colors">
                    {section.heading}
                  </h3>
                </div>
                <p className="text-sm text-slate-300 leading-relaxed pl-8">
                  {section.content}
                </p>
              </div>
            ))}

            {filteredSections.length === 0 && (
              <div className="text-center py-12 text-slate-400">
                <Info className="w-8 h-8 mx-auto mb-2 text-slate-500" />
                <p>No chapters matched "{searchQuery}". Try a different keyword.</p>
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-900/90 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            <span>International Capstone Matrix Active • 22 Polyglot Stacks</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium transition-colors"
          >
            Close Guide
          </button>
        </div>
      </div>
    </div>
  );
};
