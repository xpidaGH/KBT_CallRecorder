import React, { useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Play,
  Trophy,
  Flame,
  Zap,
  BarChart3,
  Layers,
  Sparkles,
  Award
} from 'lucide-react';

interface TaskItem {
  id: string;
  title: string;
  languages: string[];
  description: string;
  isCompleted: boolean;
}

interface MilestoneData {
  number: 1 | 2 | 3;
  title: string;
  icon: typeof Flame;
  badgeColor: string;
  target: string;
  languages: string;
  tasks: TaskItem[];
}

export const MilestonesLab: React.FC = () => {
  const [activeMilestone, setActiveMilestone] = useState<1 | 2 | 3>(1);
  const [completedTasks, setCompletedTasks] = useState<Record<string, boolean>>({
    'm1-1': true,
    'm1-2': true,
    'm2-1': true,
    'm2-3': true,
    'm3-1': true,
    'm3-3': true,
  });

  const milestones: MilestoneData[] = [
    {
      number: 1,
      title: 'Low-Level Audio Ingestion & OS Hooking',
      icon: Flame,
      badgeColor: 'text-pink-400 bg-pink-500/10 border-pink-500/30',
      target: 'Capture clean raw PCM streams from both cellular lines and background third-party VoIP engines.',
      languages: 'C, C++, Rust, Kotlin, Dart, Bash, PowerShell',
      tasks: [
        {
          id: 'm1-1',
          title: 'C++ AAudio Low-Latency Pipeline',
          languages: ['C++'],
          description: 'Build a C++ module utilizing Android AAudio to create low-latency audio capture pipelines with exclusive hardware sharing.',
          isCompleted: !!completedTasks['m1-1']
        },
        {
          id: 'm1-2',
          title: 'Rust Zero-Copy Memory Ring Buffer',
          languages: ['Rust'],
          description: 'Implement a thread-safe Rust ring-buffer memory layer reading raw PCM bytes over FFI boundaries without allocations.',
          isCompleted: !!completedTasks['m1-2']
        },
        {
          id: 'm1-3',
          title: 'Kotlin Accessibility VoIP Interception',
          languages: ['Kotlin'],
          description: 'Write an Android Accessibility Service watching com.whatsapp to dynamically parse on-screen node layouts and identify callers.',
          isCompleted: !!completedTasks['m1-3']
        },
        {
          id: 'm1-4',
          title: 'Flutter Cross-Platform MethodChannels',
          languages: ['Dart / Flutter'],
          description: 'Write a Flutter application layer bridging platform channels down to native modules and checking runtime permissions.',
          isCompleted: !!completedTasks['m1-4']
        },
        {
          id: 'm1-5',
          title: 'Bash & PowerShell AVD Test Harness',
          languages: ['Bash', 'PowerShell'],
          description: 'Develop shell diagnostic toolsets to inject mock audio inputs into an AVD sandbox and profile system memory usage.',
          isCompleted: !!completedTasks['m1-5']
        }
      ]
    },
    {
      number: 2,
      title: 'Signaling, Mixing & Processing Pipeline',
      icon: Zap,
      badgeColor: 'text-amber-400 bg-amber-500/10 border-amber-500/30',
      target: 'Orchestrate multi-channel streams, inject compliance alerts, and mix audio down cleanly.',
      languages: 'Java, C#, TypeScript, JavaScript, PHP',
      tasks: [
        {
          id: 'm2-1',
          title: 'TypeScript gRPC Real-Time Gateway',
          languages: ['TypeScript'],
          description: 'Build a strict-typed gRPC/WebSocket microservice acting as a signaling gateway mapping call sessions to devices.',
          isCompleted: !!completedTasks['m2-1']
        },
        {
          id: 'm2-2',
          title: 'Java 21 Project Loom Virtual Threads Mixer',
          languages: ['Java'],
          description: 'Write a high-concurrency Java processing engine using Virtual Threads merging inbound and outbound tracks into stereo WAV.',
          isCompleted: !!completedTasks['m2-2']
        },
        {
          id: 'm2-3',
          title: 'C# 1400Hz Dual-Party Beep Injector',
          languages: ['C#'],
          description: 'Configure a .NET 10 TPL engine injecting a 1400Hz beep frequency into outgoing audio streams every 15 seconds.',
          isCompleted: !!completedTasks['m2-3']
        },
        {
          id: 'm2-4',
          title: 'JavaScript Web Audio API Channel Isolator',
          languages: ['JavaScript'],
          description: 'Build a Web Audio API dashboard allowing administrators to isolate Left (local) or Right (remote) channels.',
          isCompleted: !!completedTasks['m2-4']
        },
        {
          id: 'm2-5',
          title: 'PHP Cryptographic Storage Token Issuer',
          languages: ['PHP'],
          description: 'Write a PHP HMAC-SHA256 authentication webhook issuing signed tokens for chunked upload operations.',
          isCompleted: !!completedTasks['m2-5']
        }
      ]
    },
    {
      number: 3,
      title: 'Scale Ingestion, Analytics & Compliance Auditing',
      icon: BarChart3,
      badgeColor: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
      target: 'Process bulk uploads, extract deep analytics, transcribe text, and create unalterable legal audit trails.',
      languages: 'Go, Ruby, Python, SQL, R, Scala, MATLAB, COBOL',
      tasks: [
        {
          id: 'm3-1',
          title: 'Go Distributed S3 Chunk Streamer',
          languages: ['Go'],
          description: 'Build a high-performance Go ingestion service streaming chunked audio payloads directly to S3 cloud storage.',
          isCompleted: !!completedTasks['m3-1']
        },
        {
          id: 'm3-2',
          title: 'Ruby Sidekiq Post-Call Coordinator',
          languages: ['Ruby'],
          description: 'Develop an event-driven Ruby Sidekiq architecture coordinating post-recording delivery receipts and notifications.',
          isCompleted: !!completedTasks['m3-2']
        },
        {
          id: 'm3-3',
          title: 'Python Whisper AI Diarization Pipeline',
          languages: ['Python'],
          description: 'Deploy a deep learning pipeline converting recordings into text and performing automated speaker diarization.',
          isCompleted: !!completedTasks['m3-3']
        },
        {
          id: 'm3-4',
          title: 'Scala Pekko Bulk Compliance Filter',
          languages: ['Scala'],
          description: 'Write a Scala streaming pipeline utilizing Pekko streams to flag calls missing the required notification beep.',
          isCompleted: !!completedTasks['m3-4']
        },
        {
          id: 'm3-5',
          title: 'SQL Time-Series Immutable Consent Ledger',
          languages: ['SQL'],
          description: 'Build a time-series relational schema logging exact consent timestamps and participant geofencing metadata.',
          isCompleted: !!completedTasks['m3-5']
        },
        {
          id: 'm3-6',
          title: 'R & MATLAB Telephony Jitter & AEC Simulation',
          languages: ['R', 'MATLAB'],
          description: 'Run digital signal processing metrics analyzing jitter, packet loss, and acoustic echo cancellation (AEC).',
          isCompleted: !!completedTasks['m3-6']
        },
        {
          id: 'm3-7',
          title: 'COBOL / Assembly EBCDIC Financial Audit Routine',
          languages: ['COBOL'],
          description: 'Implement an isolated COBOL logic block validating wiretap consent against legacy banking EBCDIC files.',
          isCompleted: !!completedTasks['m3-7']
        }
      ]
    }
  ];

  const currentMilestone = milestones.find((m) => m.number === activeMilestone)!;

  const toggleTask = (taskId: string) => {
    setCompletedTasks((prev) => ({
      ...prev,
      [taskId]: !prev[taskId]
    }));
  };

  const totalTasks = milestones.flatMap((m) => m.tasks).length;
  const totalCompleted = Object.values(completedTasks).filter(Boolean).length;
  const progressPercent = Math.round((totalCompleted / totalTasks) * 100);

  return (
    <div className="space-y-6">
      {/* Header & Overall Student Progress */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-purple-950/40 via-indigo-950/30 to-slate-900 border border-purple-500/20 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-400" />
            <h3 className="text-xl font-bold text-white">Capstone Milestones Curriculum</h3>
          </div>
          <p className="text-xs text-slate-300 mt-1 max-w-xl">
            Track student project progress across low-level OS capture, high-throughput pipeline mixing, and legal compliance auditing.
          </p>
        </div>

        <div className="flex items-center gap-4 bg-slate-950/60 p-3 rounded-xl border border-slate-800">
          <div>
            <div className="text-xs text-slate-400 font-medium">Curriculum Completion</div>
            <div className="text-lg font-bold text-purple-300">
              {totalCompleted} / {totalTasks} Tasks ({progressPercent}%)
            </div>
          </div>
          <div className="w-16 h-16 relative flex items-center justify-center">
            <svg className="w-16 h-16 transform -rotate-90">
              <circle cx="32" cy="32" r="26" stroke="rgba(255,255,255,0.1)" strokeWidth="5" fill="none" />
              <circle
                cx="32"
                cy="32"
                r="26"
                stroke="#a855f7"
                strokeWidth="5"
                fill="none"
                strokeDasharray="163.36"
                strokeDashoffset={163.36 - (163.36 * progressPercent) / 100}
                className="transition-all duration-700"
              />
            </svg>
            <span className="absolute text-xs font-bold text-white">{progressPercent}%</span>
          </div>
        </div>
      </div>

      {/* Milestone Tabs */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {milestones.map((m) => {
          const Icon = m.icon;
          const isSel = activeMilestone === m.number;
          const completedInMilestone = m.tasks.filter((t) => completedTasks[t.id]).length;
          return (
            <button
              key={m.number}
              onClick={() => setActiveMilestone(m.number)}
              className={`p-4 rounded-xl border text-left transition-all ${
                isSel
                  ? 'bg-purple-900/30 border-purple-500 shadow-lg shadow-purple-950/40 ring-1 ring-purple-500'
                  : 'bg-slate-900 border-slate-800 hover:bg-slate-850'
              }`}
            >
              <div className="flex items-center justify-between text-xs mb-2">
                <span className={`px-2 py-0.5 rounded-full font-bold border ${m.badgeColor}`}>
                  Milestone #{m.number}
                </span>
                <span className="text-slate-400 font-mono text-[11px]">
                  {completedInMilestone}/{m.tasks.length} done
                </span>
              </div>
              <h4 className="font-bold text-white text-sm mb-1">{m.title}</h4>
              <p className="text-[11px] text-slate-400 line-clamp-1">{m.languages}</p>
            </button>
          );
        })}
      </div>

      {/* Active Milestone Card & Tasks */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl space-y-6">
        <div className="border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2 mb-1">
            <currentMilestone.icon className="w-5 h-5 text-purple-400" />
            <h4 className="text-lg font-bold text-white">
              Milestone {currentMilestone.number}: {currentMilestone.title}
            </h4>
          </div>
          <p className="text-xs text-purple-300 font-mono mb-2">
            Target: {currentMilestone.target}
          </p>
          <div className="text-xs text-slate-400">
            Assigned Languages: <span className="text-slate-200 font-medium">{currentMilestone.languages}</span>
          </div>
        </div>

        {/* Task List */}
        <div className="space-y-3">
          {currentMilestone.tasks.map((task) => (
            <div
              key={task.id}
              onClick={() => toggleTask(task.id)}
              className={`p-4 rounded-xl border cursor-pointer transition-all flex items-start gap-3 ${
                completedTasks[task.id]
                  ? 'bg-slate-950/80 border-emerald-500/30 hover:border-emerald-500/50'
                  : 'bg-slate-950/40 border-slate-800 hover:border-purple-500/40'
              }`}
            >
              <button className="mt-0.5 shrink-0 text-slate-400 hover:text-white">
                {completedTasks[task.id] ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 fill-emerald-500/20" />
                ) : (
                  <Circle className="w-5 h-5 text-slate-600" />
                )}
              </button>

              <div className="flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                  <h5 className={`text-sm font-bold ${completedTasks[task.id] ? 'text-slate-200 line-through opacity-80' : 'text-white'}`}>
                    {task.title}
                  </h5>
                  <div className="flex items-center gap-1">
                    {task.languages.map((l) => (
                      <span key={l} className="px-2 py-0.5 rounded bg-purple-500/10 text-purple-300 text-[10px] font-mono border border-purple-500/20">
                        {l}
                      </span>
                    ))}
                  </div>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  {task.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
