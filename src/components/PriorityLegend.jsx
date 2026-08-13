import React from 'react';
import { Shield, AlertTriangle, HardHat, Clock, CheckCircle2 } from 'lucide-react';

const PRIORITY_ITEMS = [
  { level: 1, label: 'Manual-Police-Override', color: 'bg-purple-500', text: 'text-purple-400', border: 'border-purple-500/30', icon: Shield, desc: 'Police manually sets custom green/red durations' },
  { level: 2, label: 'Incident-Override', color: 'bg-red-500', text: 'text-red-400', border: 'border-red-500/30', icon: AlertTriangle, desc: 'Confirmed accident nearby — auto-switches timing' },
  { level: 3, label: 'Construction-Mode', color: 'bg-orange-500', text: 'text-orange-400', border: 'border-orange-500/30', icon: HardHat, desc: 'Active road construction permit date window' },
  { level: 4, label: 'Peak-Hour', color: 'bg-yellow-500', text: 'text-yellow-400', border: 'border-yellow-500/30', icon: Clock, desc: 'Scheduled peak traffic protocol (9-12 AM, 4-7 PM)' },
  { level: 5, label: 'Normal', color: 'bg-emerald-500', text: 'text-emerald-400', border: 'border-emerald-500/30', icon: CheckCircle2, desc: 'Default standard signal timing plan' },
];

export default function PriorityLegend() {
  return (
    <div className="glass-panel p-4 rounded-xl border border-slate-800 shadow-xl">
      <div className="flex items-center justify-between mb-3 border-b border-slate-800 pb-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Signal State Priority Machine (Highest #1 Wins)
        </h3>
        <span className="text-[10px] bg-cyan-500/10 text-cyan-400 px-2 py-0.5 rounded border border-cyan-500/20 font-mono">
          Rule Engine Active
        </span>
      </div>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-2">
        {PRIORITY_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <div 
              key={item.level} 
              className={`p-2.5 rounded-lg border ${item.border} bg-slate-900/60 flex flex-col justify-between hover:bg-slate-900 transition-all`}
            >
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-1.5">
                  <span className={`w-2.5 h-2.5 rounded-full ${item.color} animate-pulse`} />
                  <span className={`text-xs font-bold font-heading ${item.text}`}>
                    P{item.level}
                  </span>
                </div>
                <Icon className={`w-3.5 h-3.5 ${item.text}`} />
              </div>
              <div>
                <p className="text-[11px] font-semibold text-slate-200 truncate">
                  {item.label}
                </p>
                <p className="text-[10px] text-slate-400 leading-tight mt-0.5 line-clamp-2">
                  {item.desc}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
