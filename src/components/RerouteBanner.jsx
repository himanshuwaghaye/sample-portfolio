import React from 'react';
import { Navigation, AlertTriangle, ArrowRight, ShieldAlert, CheckCircle2, Clock } from 'lucide-react';

export default function RerouteBanner({ intersections, incidents, constructionReports }) {
  // Find affected intersections (Incident Override or Construction Mode)
  const affectedNodes = intersections.filter(i => 
    i.current_state === 'incident_override' || i.current_state === 'construction_mode'
  );

  const clearNodes = intersections.filter(i => 
    i.current_state === 'normal' || i.current_state === 'peak_hour'
  );

  if (affectedNodes.length === 0) {
    return (
      <div className="bg-emerald-950/40 border border-emerald-500/30 rounded-2xl p-4 flex items-center justify-between text-emerald-300">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/20 flex items-center justify-center text-emerald-400">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <h4 className="font-heading font-bold text-sm text-slate-100">All Corridors Clear</h4>
            <p className="text-xs text-slate-300">No major incident detours active. Standard signal plans running smoothly.</p>
          </div>
        </div>
        <span className="text-xs bg-emerald-500/20 text-emerald-400 font-mono px-2.5 py-1 rounded-lg border border-emerald-500/30">
          Optimal Flow
        </span>
      </div>
    );
  }

  const primaryImpact = affectedNodes[0];
  const suggestedDetour = clearNodes[0] || { name: 'Express Bypass Corridor (Int-005)' };

  return (
    <div className="bg-slate-900/90 border border-amber-500/40 rounded-2xl p-5 shadow-2xl space-y-3 relative overflow-hidden backdrop-blur-md">
      <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/10 rounded-full blur-3xl -z-10" />

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="flex h-3 w-3 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-amber-500"></span>
          </span>
          <h3 className="font-heading font-bold text-slate-100 text-sm uppercase tracking-wider flex items-center gap-2">
            Active Citizen Advisory & Traffic Reroute
          </h3>
        </div>
        <span className="text-xs bg-amber-500/20 text-amber-300 font-bold px-2.5 py-1 rounded-lg border border-amber-500/30 flex items-center gap-1">
          <Clock className="w-3.5 h-3.5" />
          +12 to +18 mins delay
        </span>
      </div>

      <div className="bg-slate-950/80 p-3.5 rounded-xl border border-slate-800 space-y-2">
        <div className="flex items-start gap-2.5 text-xs text-amber-300 font-semibold">
          <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
          <div>
            <span>Impacted Zone: </span>
            <strong className="text-slate-100">{primaryImpact.name}</strong>
            <p className="text-[11px] text-slate-400 font-normal mt-0.5">
              Reason: {primaryImpact.current_state_reason}
            </p>
          </div>
        </div>

        <div className="border-t border-slate-800 pt-2.5 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <Navigation className="w-4 h-4 text-cyan-400" />
            <span className="text-slate-300">Recommended Detour:</span>
            <span className="font-bold text-cyan-400 font-heading">
              Via {suggestedDetour.name}
            </span>
          </div>
          <div className="flex items-center gap-1 text-[11px] text-cyan-400 font-semibold">
            <span>View Detour Path</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </div>
        </div>
      </div>
    </div>
  );
}
