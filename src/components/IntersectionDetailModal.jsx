import React, { useState } from 'react';
import { Shield, Clock, HardHat, AlertTriangle, CheckCircle2, Sliders, RefreshCcw, Layers } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const STATE_CONFIGS = {
  manual_override: { label: 'Manual-Police-Override', priority: 1, color: 'bg-purple-500', text: 'text-purple-400', border: 'border-purple-500/30' },
  incident_override: { label: 'Incident-Override', priority: 2, color: 'bg-red-500', text: 'text-red-400', border: 'border-red-500/30' },
  construction_mode: { label: 'Construction-Mode', priority: 3, color: 'bg-orange-500', text: 'text-orange-400', border: 'border-orange-500/30' },
  peak_hour: { label: 'Peak-Hour', priority: 4, color: 'bg-yellow-500', text: 'text-yellow-400', border: 'border-yellow-500/30' },
  normal: { label: 'Normal', priority: 5, color: 'bg-emerald-500', text: 'text-emerald-400', border: 'border-emerald-500/30' }
};

export default function IntersectionDetailModal({ intersection, onClose, onRefresh }) {
  const { user } = useAuth();
  const [greenSec, setGreenSec] = useState(intersection.effective_green_sec || 60);
  const [redSec, setRedSec] = useState(intersection.effective_red_sec || 30);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  if (!intersection) return null;

  const currentConfig = STATE_CONFIGS[intersection.current_state] || STATE_CONFIGS.normal;
  const waitingStates = JSON.parse(intersection.waiting_states || '[]');

  const handleApplyPoliceOverride = async () => {
    setLoading(true);
    setMessage('');
    try {
      const res = await fetch(`/api/intersections/${intersection.id}/override`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          greenSec,
          redSec,
          policeId: user?.id || 1,
          policeName: user?.name || 'Officer Control Room'
        })
      });
      const data = await res.json();
      if (data.success) {
        setMessage('Manual Police Override applied! Signal state updated to Priority #1');
        if (onRefresh) onRefresh();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleClearOverride = async () => {
    setLoading(true);
    setMessage('');
    try {
      const res = await fetch(`/api/intersections/${intersection.id}/clear-override`, {
        method: 'POST'
      });
      const data = await res.json();
      if (data.success) {
        setMessage('Manual Override cleared! Reverted to highest waiting priority');
        if (onRefresh) onRefresh();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-xl w-full p-6 shadow-2xl space-y-5 overflow-y-auto max-h-[90vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-mono bg-slate-800 text-slate-300 px-2 py-0.5 rounded">
                {intersection.code}
              </span>
              <span className={`text-xs font-bold px-2 py-0.5 rounded ${currentConfig.color} text-slate-950 font-heading`}>
                Priority #{currentConfig.priority}
              </span>
            </div>
            <h2 className="text-lg font-heading font-bold text-slate-100">
              {intersection.name}
            </h2>
          </div>
          <button 
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
          >
            ✕
          </button>
        </div>

        {/* Message Banner */}
        {message && (
          <div className="bg-cyan-950/60 border border-cyan-500/40 text-cyan-300 p-3 rounded-xl text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />
            <span>{message}</span>
          </div>
        )}

        {/* Active State Card */}
        <div className={`p-4 rounded-xl border ${currentConfig.border} bg-slate-950/80 space-y-3`}>
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">
              Effective Signal State
            </span>
            <div className="flex items-center gap-1.5">
              <span className={`w-2.5 h-2.5 rounded-full ${currentConfig.color} animate-pulse`} />
              <span className={`text-xs font-bold font-heading ${currentConfig.text}`}>
                {currentConfig.label}
              </span>
            </div>
          </div>

          <p className="text-xs text-slate-200 bg-slate-900/80 p-2.5 rounded-lg border border-slate-800">
            {intersection.current_state_reason}
          </p>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <div className="bg-emerald-950/20 border border-emerald-500/20 p-2.5 rounded-lg text-center">
              <span className="text-[10px] text-emerald-400 uppercase font-semibold">Green Light Duration</span>
              <p className="text-lg font-bold font-heading text-emerald-300">{intersection.effective_green_sec}s</p>
            </div>
            <div className="bg-red-950/20 border border-red-500/20 p-2.5 rounded-lg text-center">
              <span className="text-[10px] text-red-400 uppercase font-semibold">Red Light Duration</span>
              <p className="text-lg font-bold font-heading text-red-300">{intersection.effective_red_sec}s</p>
            </div>
          </div>
        </div>

        {/* Priority Resolution Stack / Waiting Queue */}
        <div className="space-y-2">
          <h4 className="text-xs font-semibold text-slate-400 flex items-center gap-1.5 uppercase tracking-wider">
            <Layers className="w-3.5 h-3.5 text-cyan-400" />
            State Resolution Stack (Waiting Low-Priority Queue)
          </h4>
          
          <div className="space-y-1.5">
            {waitingStates.length === 0 ? (
              <p className="text-xs text-slate-500 italic p-2 bg-slate-950 rounded-lg">
                No waiting states. Intersection operating directly on base schedule.
              </p>
            ) : (
              waitingStates.map((ws, i) => {
                const cfg = STATE_CONFIGS[ws.key] || STATE_CONFIGS.normal;
                return (
                  <div key={i} className="flex items-center justify-between p-2 rounded-lg bg-slate-950/60 border border-slate-800 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded font-mono">
                        P{ws.priority}
                      </span>
                      <span className={`font-semibold ${cfg.text}`}>{cfg.label}</span>
                    </div>
                    <span className="text-[10px] text-slate-500 truncate max-w-[200px]">{ws.reason}</span>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Manual Police Override Controls */}
        {(user?.role === 'police' || user?.role === 'admin') && (
          <div className="border-t border-slate-800 pt-4 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-200 flex items-center gap-1.5 uppercase tracking-wider">
                <Sliders className="w-4 h-4 text-purple-400" />
                Police Override Control Panel (Priority #1)
              </h4>
              {intersection.current_state === 'manual_override' && (
                <button
                  onClick={handleClearOverride}
                  disabled={loading}
                  className="flex items-center gap-1 text-[11px] bg-slate-800 hover:bg-slate-700 text-slate-300 px-2.5 py-1 rounded-lg border border-slate-700"
                >
                  <RefreshCcw className="w-3 h-3" />
                  Clear Override
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4 bg-slate-950 p-3 rounded-xl border border-slate-800">
              <div>
                <label className="text-xs text-slate-300 font-semibold block mb-1">
                  Green Duration: <strong className="text-emerald-400">{greenSec}s</strong>
                </label>
                <input
                  type="range"
                  min="10"
                  max="120"
                  step="5"
                  value={greenSec}
                  onChange={(e) => setGreenSec(parseInt(e.target.value))}
                  className="w-full accent-emerald-500 cursor-pointer"
                />
              </div>

              <div>
                <label className="text-xs text-slate-300 font-semibold block mb-1">
                  Red Duration: <strong className="text-red-400">{redSec}s</strong>
                </label>
                <input
                  type="range"
                  min="10"
                  max="120"
                  step="5"
                  value={redSec}
                  onChange={(e) => setRedSec(parseInt(e.target.value))}
                  className="w-full accent-red-500 cursor-pointer"
                />
              </div>
            </div>

            <button
              onClick={handleApplyPoliceOverride}
              disabled={loading}
              className="w-full py-2.5 bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-purple-600/20 transition-all flex items-center justify-center gap-2"
            >
              <Shield className="w-4 h-4" />
              <span>{loading ? 'Applying Override...' : 'Apply Police Manual Override (Priority #1)'}</span>
            </button>
          </div>
        )}

      </div>
    </div>
  );
}
