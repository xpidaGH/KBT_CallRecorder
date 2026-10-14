import React, { useState } from 'react';
import {
  MapPin,
  Search,
  Globe2,
  Sparkles,
  ExternalLink,
  Loader2,
  ShieldCheck,
  Building2,
  Navigation
} from 'lucide-react';

export const MapsGroundingExplorer: React.FC = () => {
  const [query, setQuery] = useState<string>('Telecommunications regulatory authorities and call recording compliance offices in California');
  const [result, setResult] = useState<string | null>(null);
  const [groundingMetadata, setGroundingMetadata] = useState<any>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const presets = [
    { label: 'California (Two-Party Strict)', location: 'California, US', query: 'California Public Utilities Commission and two-party call recording compliance offices in San Francisco and Los Angeles' },
    { label: 'Germany (BNetzA GDPR)', location: 'Berlin, Germany', query: 'Federal Network Agency (Bundesnetzagentur) telecommunications compliance offices in Berlin and Bonn' },
    { label: 'UK (Ofcom One-Party/RIP)', location: 'London, UK', query: 'Ofcom telecommunications regulatory headquarters and telephone recording guidelines in London' },
    { label: 'Japan (MIC Telecom)', location: 'Tokyo, Japan', query: 'Ministry of Internal Affairs and Communications (MIC) telecommunications bureaus in Tokyo' },
    { label: 'Australia (ACMA Surveillance)', location: 'Sydney, Australia', query: 'Australian Communications and Media Authority (ACMA) offices in Sydney and Melbourne' },
  ];

  const handleSearch = async (customQuery?: string) => {
    const q = customQuery || query;
    setIsLoading(true);
    setError(null);
    setResult(null);
    setGroundingMetadata(null);

    try {
      const res = await fetch('/api/gemini/maps-grounding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Maps grounding query failed');
      }

      setResult(data.result);
      setGroundingMetadata(data.groundingMetadata);
    } catch (err: any) {
      console.error('Maps Grounding Error:', err);
      setError(err.message || 'Failed to fetch Maps grounded data');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400">
              <MapPin className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-white">
              Global Telecom & Jurisdiction Maps Grounding
            </h3>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Grounded real-time regulatory authorities & physical telecom locations powered by{' '}
            <code className="text-emerald-300 font-mono font-semibold">gemini-3.8-flash</code> with{' '}
            <code className="text-purple-300 font-mono">googleMaps</code> tool
          </p>
        </div>

        <div className="px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-mono">
          Tool: googleMaps
        </div>
      </div>

      {/* Quick Location Presets */}
      <div className="space-y-2">
        <label className="text-xs font-semibold text-slate-400">Regional Compliance Presets:</label>
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {presets.map((p, idx) => (
            <button
              key={idx}
              onClick={() => {
                setQuery(p.query);
                handleSearch(p.query);
              }}
              className="px-3 py-1.5 rounded-xl bg-slate-950/80 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 text-xs whitespace-nowrap transition-colors flex items-center gap-1.5"
            >
              <Navigation className="w-3 h-3 text-emerald-400" />
              <span>{p.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Query Bar */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            placeholder="Search telecom regulatory authority, legal aid, or city recording jurisdiction..."
            className="w-full pl-10 pr-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500"
          />
        </div>
        <button
          onClick={() => handleSearch()}
          disabled={isLoading}
          className="px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-2 shadow-lg shadow-emerald-600/30 transition-all active:scale-95"
        >
          {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          <span>Query Maps</span>
        </button>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
          {error}
        </div>
      )}

      {/* Results View */}
      <div className="p-5 rounded-2xl bg-slate-950/70 border border-slate-800 min-h-[220px]">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-12 text-slate-400 gap-2">
            <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
            <p className="text-xs">Querying Google Maps grounding and telecommunications registry...</p>
          </div>
        ) : result ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
              <span className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                <Building2 className="w-4 h-4" />
                <span>Grounded Location Intelligence</span>
              </span>
              <span className="text-[10px] text-slate-400 font-mono">gemini-3.8-flash (googleMaps)</span>
            </div>
            <div className="text-xs text-slate-200 leading-relaxed whitespace-pre-wrap">
              {result}
            </div>
          </div>
        ) : (
          <div className="text-center py-10 text-slate-500 text-xs">
            <Globe2 className="w-8 h-8 mx-auto mb-2 text-slate-600" />
            <p>Select a preset or search any jurisdiction to ground telecommunication authority locations and recording compliance.</p>
          </div>
        )}
      </div>
    </div>
  );
};
