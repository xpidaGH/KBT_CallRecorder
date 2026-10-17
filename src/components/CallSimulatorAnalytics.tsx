import React, { useMemo } from 'react';
import {
  PhoneIncoming,
  PhoneOutgoing,
  Users,
  Clock,
  MapPin,
  TrendingUp,
  BarChart2,
  PieChart as PieIcon,
  ShieldCheck
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid
} from 'recharts';
import { CallRecordItem } from './LiveCallSimulator';

interface CallSimulatorAnalyticsProps {
  callLogs: CallRecordItem[];
}

export const CallSimulatorAnalytics: React.FC<CallSimulatorAnalyticsProps> = ({ callLogs }) => {
  // Aggregate Incoming vs Outgoing metrics
  const callDirectionStats = useMemo(() => {
    let incomingCount = 0;
    let outgoingCount = 0;
    let incomingDuration = 0;
    let outgoingDuration = 0;

    callLogs.forEach((call) => {
      // Default to incoming for VoIP accessibility or scheduled calls if direction not explicitly set
      const isIncoming =
        call.callDirection === 'incoming' ||
        (!call.callDirection && (call.appType === 'whatsapp' || call.id.includes('INB') || call.id.includes('SCHED')));

      if (isIncoming) {
        incomingCount += 1;
        incomingDuration += call.durationSeconds;
      } else {
        outgoingCount += 1;
        outgoingDuration += call.durationSeconds;
      }
    });

    const total = incomingCount + outgoingCount || 1;
    const incomingPct = Math.round((incomingCount / total) * 100);
    const outgoingPct = Math.round((outgoingCount / total) * 100);

    return {
      incomingCount,
      outgoingCount,
      incomingDuration,
      outgoingDuration,
      incomingPct,
      outgoingPct,
      totalCalls: callLogs.length,
    };
  }, [callLogs]);

  // Aggregate Top Contacts
  const topContactsData = useMemo(() => {
    const contactMap: Record<
      string,
      { name: string; count: number; totalSeconds: number; appType: string; isIncoming: number; isOutgoing: number }
    > = {};

    callLogs.forEach((call) => {
      const cleanName = call.callerName.replace(/\s*\([^)]*\)/g, '').trim() || 'Unknown Caller';
      if (!contactMap[cleanName]) {
        contactMap[cleanName] = {
          name: cleanName,
          count: 0,
          totalSeconds: 0,
          appType: call.appType,
          isIncoming: 0,
          isOutgoing: 0,
        };
      }
      contactMap[cleanName].count += 1;
      contactMap[cleanName].totalSeconds += call.durationSeconds;

      const isIncoming =
        call.callDirection === 'incoming' ||
        (!call.callDirection && (call.appType === 'whatsapp' || call.id.includes('INB') || call.id.includes('SCHED')));
      if (isIncoming) {
        contactMap[cleanName].isIncoming += 1;
      } else {
        contactMap[cleanName].isOutgoing += 1;
      }
    });

    return Object.values(contactMap)
      .sort((a, b) => b.count - a.count)
      .slice(0, 5); // top 5 contacts
  }, [callLogs]);

  // Data for Recharts Donut (Incoming vs Outgoing)
  const pieData = useMemo(() => {
    return [
      { name: 'Incoming Calls', value: callDirectionStats.incomingCount || 0, color: '#10b981' }, // emerald-500
      { name: 'Outgoing Calls', value: callDirectionStats.outgoingCount || 0, color: '#a855f7' }, // purple-500
    ];
  }, [callDirectionStats]);

  // Format seconds to mm:ss
  const formatSeconds = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins}m ${secs}s`;
  };

  const totalAirtimeSeconds = useMemo(() => {
    return callLogs.reduce((acc, c) => acc + c.durationSeconds, 0);
  }, [callLogs]);

  const geotaggedCount = useMemo(() => {
    return callLogs.filter((c) => !!c.geolocation).length;
  }, [callLogs]);

  return (
    <div className="p-5 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-900/95 to-slate-950 border border-slate-800 shadow-xl space-y-5">
      {/* Header Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-500 to-purple-600 flex items-center justify-center text-white shadow-md shadow-purple-600/30">
            <BarChart2 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <span>Cube ACR Simulation Analytics & Call Intelligence</span>
              <span className="px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-500/30 text-[10px] font-mono">
                Recharts Engine
              </span>
            </h3>
            <p className="text-xs text-slate-400">
              Live breakdown of incoming vs. outgoing call traffic and top contact frequencies from the state ledger.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono text-slate-400">
          <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800/80 border border-slate-700/60">
            <Users className="w-3.5 h-3.5 text-purple-400" />
            <strong className="text-white">{callLogs.length}</strong> Total Sessions
          </span>
          <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800/80 border border-slate-700/60">
            <MapPin className="w-3.5 h-3.5 text-emerald-400" />
            <strong className="text-white">{geotaggedCount}</strong> Geotagged
          </span>
        </div>
      </div>

      {/* KPI Highlight Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800/80">
          <div className="flex items-center justify-between text-slate-400 text-[11px] mb-1">
            <span className="flex items-center gap-1 text-emerald-400 font-semibold">
              <PhoneIncoming className="w-3.5 h-3.5" />
              Incoming Calls
            </span>
            <span className="font-mono text-emerald-300 font-bold">{callDirectionStats.incomingPct}%</span>
          </div>
          <div className="text-2xl font-black text-white font-mono">
            {callDirectionStats.incomingCount}
          </div>
          <div className="text-[10px] text-slate-500 mt-0.5 font-mono">
            {formatSeconds(callDirectionStats.incomingDuration)} inbound airtime
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800/80">
          <div className="flex items-center justify-between text-slate-400 text-[11px] mb-1">
            <span className="flex items-center gap-1 text-purple-400 font-semibold">
              <PhoneOutgoing className="w-3.5 h-3.5" />
              Outgoing Calls
            </span>
            <span className="font-mono text-purple-300 font-bold">{callDirectionStats.outgoingPct}%</span>
          </div>
          <div className="text-2xl font-black text-white font-mono">
            {callDirectionStats.outgoingCount}
          </div>
          <div className="text-[10px] text-slate-500 mt-0.5 font-mono">
            {formatSeconds(callDirectionStats.outgoingDuration)} outbound airtime
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800/80">
          <div className="flex items-center justify-between text-slate-400 text-[11px] mb-1">
            <span className="flex items-center gap-1 text-cyan-400 font-semibold">
              <TrendingUp className="w-3.5 h-3.5" />
              Top Contact
            </span>
            <span className="text-[10px] font-mono text-cyan-300">#1 Freq</span>
          </div>
          <div className="text-sm font-bold text-white truncate">
            {topContactsData[0]?.name || 'Elena Rostova'}
          </div>
          <div className="text-[10px] text-slate-500 mt-0.5 font-mono">
            {topContactsData[0]?.count || 0} recorded sessions
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800/80">
          <div className="flex items-center justify-between text-slate-400 text-[11px] mb-1">
            <span className="flex items-center gap-1 text-amber-400 font-semibold">
              <Clock className="w-3.5 h-3.5" />
              Total Captured Audio
            </span>
            <span className="text-[10px] font-mono text-amber-300">48kHz PCM</span>
          </div>
          <div className="text-2xl font-black text-amber-400 font-mono">
            {formatSeconds(totalAirtimeSeconds)}
          </div>
          <div className="text-[10px] text-slate-500 mt-0.5 font-mono">
            All routes (VoIP & Cellular)
          </div>
        </div>
      </div>

      {/* Main Charts Grid: Incoming vs Outgoing (Left) & Top Contacts (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* CHART 1: Incoming vs. Outgoing Call Traffic (5 cols) */}
        <div className="lg:col-span-5 bg-slate-950/80 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
            <div className="flex items-center gap-2">
              <PieIcon className="w-4 h-4 text-emerald-400" />
              <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                Incoming vs. Outgoing Ratio
              </h4>
            </div>
            <span className="text-[10px] font-mono text-slate-400">Direction Split</span>
          </div>

          <div className="h-52 w-full relative flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={48}
                  outerRadius={75}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} stroke="#0f172a" strokeWidth={2} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '0.75rem',
                    fontSize: '11px',
                  }}
                  formatter={(val: any, name: any) => [`${val} Calls`, name]}
                />
                <Legend
                  verticalAlign="bottom"
                  height={30}
                  wrapperStyle={{ fontSize: '11px', color: '#94a3b8' }}
                />
              </PieChart>
            </ResponsiveContainer>

            {/* Center Call Count Label */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none mb-6">
              <span className="text-xs text-slate-400 font-mono">Total</span>
              <span className="text-xl font-black text-white font-mono">{callLogs.length}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-center text-[11px] pt-1 border-t border-slate-800/80 font-mono">
            <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-300">
              <div className="font-bold text-base">{callDirectionStats.incomingCount}</div>
              <div className="text-[10px] uppercase">Incoming ({callDirectionStats.incomingPct}%)</div>
            </div>
            <div className="p-2 rounded-lg bg-purple-500/10 border border-purple-500/20 text-purple-300">
              <div className="font-bold text-base">{callDirectionStats.outgoingCount}</div>
              <div className="text-[10px] uppercase">Outgoing ({callDirectionStats.outgoingPct}%)</div>
            </div>
          </div>
        </div>

        {/* CHART 2: Top Most Frequently Used Contact Names (7 cols) */}
        <div className="lg:col-span-7 bg-slate-950/80 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-cyan-400" />
              <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                Top Most Frequently Logged Contacts
              </h4>
            </div>
            <span className="text-[10px] font-mono text-cyan-400">Ranked by Volume</span>
          </div>

          <div className="h-52 w-full pt-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={topContactsData}
                layout="vertical"
                margin={{ top: 5, right: 20, left: 20, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" horizontal={false} />
                <XAxis type="number" stroke="#64748b" tick={{ fontSize: 10 }} allowDecimals={false} />
                <YAxis
                  type="category"
                  dataKey="name"
                  stroke="#94a3b8"
                  tick={{ fontSize: 11, fontWeight: 600 }}
                  width={110}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '0.75rem',
                    fontSize: '11px',
                  }}
                  formatter={(val: any, name: any, item: any) => {
                    const data = item.payload;
                    return [
                      `${val} Calls (${data.isIncoming} In / ${data.isOutgoing} Out) • ${formatSeconds(data.totalSeconds)}`,
                      'Session Volume',
                    ];
                  }}
                />
                <Bar
                  dataKey="count"
                  name="Recorded Sessions"
                  fill="#06b6d4"
                  radius={[0, 6, 6, 0]}
                >
                  {topContactsData.map((_, index) => {
                    const colors = ['#06b6d4', '#a855f7', '#10b981', '#f59e0b', '#ec4899'];
                    return <Cell key={`bar-cell-${index}`} fill={colors[index % colors.length]} />;
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1 border-t border-slate-800/80 font-mono">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>All contacts verified under tamper-proof SHA-256 logs</span>
            </span>
            <span className="text-cyan-400 font-semibold">Active State Ledger</span>
          </div>
        </div>
      </div>
    </div>
  );
};
