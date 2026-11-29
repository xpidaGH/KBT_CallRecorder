import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Edit3, Loader2, Sparkles, Tag, X } from 'lucide-react';
import { CallRecordItem } from './LiveCallSimulator';
import { renderAppTypeIcon } from '../data/brandIcons';

interface BatchRenameModalProps {
  isOpen: boolean;
  selectedRecords: CallRecordItem[];
  getRecordTags: (rec: CallRecordItem) => string[];
  isSubmitting: boolean;
  onClose: () => void;
  onConfirmRename: (updates: { id: string; callerName: string }[]) => Promise<void> | void;
}

const TEMPLATE_PRESETS = [
  { label: 'Contact_Date_Index', value: '{Contact}_{Date}_{Index}' },
  { label: 'Date_Contact_Index', value: '{Date}_{Contact}_{Index}' },
  { label: 'Platform_Contact_Index', value: '{Platform}_{Contact}_{Index}' },
  { label: 'Case_Contact_Tag_Index', value: 'Case_{Contact}_{Tag}_{Index}' },
];

const TEMPLATE_TOKENS = [
  { token: '{Contact}', desc: 'Caller / contact name' },
  { token: '{Date}', desc: 'Normalized call date' },
  { token: '{Index}', desc: 'Sequential counter' },
  { token: '{Platform}', desc: 'Cellular / VoIP app' },
  { token: '{Tag}', desc: 'Primary category tag' },
  { token: '{Format}', desc: 'Audio codec (WAV/OPUS)' },
];

function resolveNormalizedDate(timestamp: string | undefined, mode: 'iso' | 'short'): string {
  const ts = (timestamp || '').trim();
  const lower = ts.toLowerCase();
  const now = new Date();

  const formatIso = (d: Date) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  if (mode === 'short') {
    const base = ts.split(',')[0]?.trim() || formatIso(now);
    return base.replace(/\s+/g, '');
  }

  if (lower.includes('today') || /^\d{1,2}:\d{2}(\s?(am|pm))?$/i.test(ts)) {
    return formatIso(now);
  }
  if (lower.includes('yesterday')) {
    const yest = new Date(now);
    yest.setDate(now.getDate() - 1);
    return formatIso(yest);
  }

  // Attempt to parse date strings like "Oct 14, 11:10 AM" or "11/28/2026, 5:27 PM"
  const datePart = ts.split(',')[0]?.trim() || ts;
  const parsed = new Date(`${datePart} ${now.getFullYear()}`);
  if (!Number.isNaN(parsed.getTime())) {
    return formatIso(parsed);
  }
  const directParsed = new Date(datePart);
  if (!Number.isNaN(directParsed.getTime())) {
    return formatIso(directParsed);
  }
  return formatIso(now);
}

export const BatchRenameModal: React.FC<BatchRenameModalProps> = ({
  isOpen,
  selectedRecords,
  getRecordTags,
  isSubmitting,
  onClose,
  onConfirmRename,
}) => {
  const [template, setTemplate] = useState<string>('{Contact}_{Date}_{Index}');
  const [startIndex, setStartIndex] = useState<number>(1);
  const [padDigits, setPadDigits] = useState<1 | 2 | 3>(2);
  const [dateStyle, setDateStyle] = useState<'iso' | 'short'>('iso');
  const [replaceSpaces, setReplaceSpaces] = useState<boolean>(true);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, isSubmitting, onClose]);

  const previews = useMemo(() => {
    return selectedRecords.map((rec, idx) => {
      const seqNum = Math.max(0, startIndex) + idx;
      const indexStr = String(seqNum).padStart(padDigits, '0');
      const rawContact = rec.callerName.replace(/\s*\((WhatsApp|Telegram|Skype|WeChat)\)$/i, '').trim() || rec.callerName;
      const cleanContact = replaceSpaces
        ? rawContact.replace(/[^a-zA-Z0-9._-]+/g, '_').replace(/^_+|_+$/g, '')
        : rawContact;
      const dateStr = resolveNormalizedDate(rec.timestamp, dateStyle);
      const platformStr = (rec.appType || 'call').toUpperCase();
      const tags = getRecordTags(rec);
      const primaryTag = tags[0] ? tags[0].replace(/\s+/g, '_') : 'Untagged';
      const formatStr = (rec.audioFormat || (rec.id.startsWith('RF2') ? 'wav' : 'opus')).toUpperCase();

      let nextName = template.trim();
      // Support both {Token} syntax and bare Contact / Date / Index keywords if user omitted braces
      nextName = nextName
        .replace(/\{contact\}/gi, cleanContact)
        .replace(/\{date\}/gi, dateStr)
        .replace(/\{index\}/gi, indexStr)
        .replace(/\{platform\}/gi, platformStr)
        .replace(/\{tag\}/gi, primaryTag)
        .replace(/\{format\}/gi, formatStr)
        .replace(/\{id\}/gi, rec.id)
        .replace(/\bContact\b/g, cleanContact)
        .replace(/\bDate\b/g, dateStr)
        .replace(/\bIndex\b/g, indexStr)
        .replace(/\bPlatform\b/g, platformStr)
        .replace(/\bTag\b/g, primaryTag)
        .replace(/\bFormat\b/g, formatStr);

      if (replaceSpaces) {
        nextName = nextName.replace(/\s+/g, '_');
      }

      return {
        id: rec.id,
        appType: rec.appType,
        originalName: rec.callerName,
        newName: nextName.slice(0, 120),
      };
    });
  }, [selectedRecords, template, startIndex, padDigits, dateStyle, replaceSpaces, getRecordTags]);

  if (!isOpen) return null;

  const isValid = template.trim().length > 0 && previews.length > 0 && previews.every((p) => p.newName.trim().length > 0);

  const handleInsertToken = (token: string) => {
    setTemplate((prev) => {
      if (!prev.trim()) return token;
      const needsSeparator = !prev.endsWith('_') && !prev.endsWith('-') && !prev.endsWith(' ');
      return `${prev}${needsSeparator ? '_' : ''}${token}`;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid || isSubmitting) return;
    await onConfirmRename(
      previews.map((p) => ({
        id: p.id,
        callerName: p.newName,
      }))
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn"
      onClick={() => !isSubmitting && onClose()}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="bg-slate-900 border border-purple-500/40 rounded-2xl p-6 max-w-2xl w-full shadow-2xl space-y-5 max-h-[90vh] flex flex-col"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-500/20 text-purple-300 flex items-center justify-center shrink-0 border border-purple-500/30">
              <Edit3 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <span>Batch Rename Selected Recordings</span>
                <span className="px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 text-[11px] font-mono">
                  {selectedRecords.length} selected
                </span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Standardize recording names using a reusable template (e.g. <code className="text-emerald-300">Contact_Date_Index</code>).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            title="Close batch rename modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="space-y-4 overflow-y-auto pr-1">
          {/* Template Input */}
          <div className="space-y-2">
            <label htmlFor="batch-rename-template" className="text-xs font-semibold text-slate-300 flex items-center justify-between">
              <span>Naming Template Pattern</span>
              <span className="text-[11px] font-mono text-slate-400">Tokens: {'{Contact}'}, {'{Date}'}, {'{Index}'}</span>
            </label>
            <input
              id="batch-rename-template"
              type="text"
              value={template}
              onChange={(e) => setTemplate(e.target.value)}
              placeholder="{Contact}_{Date}_{Index}"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm font-mono text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500/50"
            />

            {/* Insertable Token Chips */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[11px] text-slate-500 font-mono mr-1">Insert token:</span>
              {TEMPLATE_TOKENS.map((item) => (
                <button
                  key={item.token}
                  type="button"
                  onClick={() => handleInsertToken(item.token)}
                  className="px-2 py-1 rounded-lg bg-slate-950 hover:bg-purple-950/60 border border-slate-800 hover:border-purple-500/50 text-[11px] font-mono text-purple-300 transition-colors"
                  title={item.desc}
                >
                  +{item.token}
                </button>
              ))}
            </div>

            {/* Quick Template Presets */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[11px] text-slate-500 font-mono mr-1 flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-emerald-400" />
                <span>Presets:</span>
              </span>
              {TEMPLATE_PRESETS.map((preset) => (
                <button
                  key={preset.value}
                  type="button"
                  onClick={() => setTemplate(preset.value)}
                  className={`px-2 py-0.5 rounded-md text-[10px] font-mono border transition-colors ${
                    template === preset.value
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50 font-bold'
                      : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Formatting Options Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3 rounded-xl bg-slate-950/70 border border-slate-800 text-xs">
            <div className="space-y-1">
              <label htmlFor="rename-start-idx" className="text-[11px] text-slate-400 font-mono block">
                Start Index
              </label>
              <input
                id="rename-start-idx"
                type="number"
                min={0}
                max={9999}
                value={startIndex}
                onChange={(e) => setStartIndex(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-white focus:outline-none focus:border-purple-500"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="rename-pad-digits" className="text-[11px] text-slate-400 font-mono block">
                Index Padding
              </label>
              <select
                id="rename-pad-digits"
                value={padDigits}
                onChange={(e) => setPadDigits(Number(e.target.value) as 1 | 2 | 3)}
                className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-white focus:outline-none focus:border-purple-500"
              >
                <option value={1}>1, 2, 3 (No pad)</option>
                <option value={2}>01, 02, 03</option>
                <option value={3}>001, 002, 003</option>
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="rename-date-style" className="text-[11px] text-slate-400 font-mono block">
                Date Format
              </label>
              <select
                id="rename-date-style"
                value={dateStyle}
                onChange={(e) => setDateStyle(e.target.value as 'iso' | 'short')}
                className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-white focus:outline-none focus:border-purple-500"
              >
                <option value="iso">YYYY-MM-DD</option>
                <option value="short">Call Label Date</option>
              </select>
            </div>

            <div className="flex items-end pb-1">
              <label className="flex items-center gap-2 cursor-pointer text-[11px] text-slate-300 select-none">
                <input
                  type="checkbox"
                  checked={replaceSpaces}
                  onChange={(e) => setReplaceSpaces(e.target.checked)}
                  className="rounded border-slate-600 bg-slate-900 text-purple-600 focus:ring-purple-500"
                />
                <span>Spaces → _</span>
              </label>
            </div>
          </div>

          {/* Live Preview List */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-300 flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-emerald-400" />
                <span>Live Output Preview ({previews.length} items)</span>
              </span>
              <span className="text-[11px] text-slate-500 font-mono">Updates local vault & Cloud Firestore</span>
            </div>

            <div className="max-h-52 overflow-y-auto space-y-1.5 p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-xs">
              {previews.map((item, idx) => (
                <div
                  key={item.id}
                  className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 p-2 rounded-lg bg-slate-900/90 border border-slate-800/90"
                >
                  <div className="flex items-center gap-2 min-w-0 sm:w-[44%]">
                    <span className="text-[10px] font-mono text-slate-500 w-5 shrink-0">#{idx + 1}</span>
                    <span className="w-4 h-4 shrink-0 flex items-center justify-center">
                      {renderAppTypeIcon(item.appType, 'w-3.5 h-3.5')}
                    </span>
                    <span className="text-slate-400 truncate" title={item.originalName}>
                      {item.originalName}
                    </span>
                  </div>

                  <ArrowRight className="w-3.5 h-3.5 text-purple-400 shrink-0 hidden sm:block" />

                  <div className="min-w-0 sm:w-[50%] flex items-center justify-end">
                    <span className="font-mono text-emerald-300 font-semibold truncate px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20 max-w-full" title={item.newName}>
                      {item.newName || '(empty)'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-800">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-300 hover:text-white text-xs font-semibold transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!isValid || isSubmitting}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-purple-600/30 transition-all active:scale-95"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Renaming...</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>Rename {selectedRecords.length} Recording{selectedRecords.length === 1 ? '' : 's'}</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};
