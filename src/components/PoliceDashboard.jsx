import React, { useState } from 'react';
import { Shield, AlertOctagon, CheckCircle2, XCircle, Sliders, Activity, Clock, Zap } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function PoliceDashboard({ 
  incidents = [], 
  intersections = [], 
  logs = [], 
  onRefresh, 
  onOpenSimulator, 
  onSelectIntersection 
}) {
  const { user } = useAuth();
  const [actionLoading, setActionLoading] = useState(null);

  const pendingIncidents = incidents.filter(i => i.status === 'pending');
  const confirmedIncidents = incidents.filter(i => i.status === 'confirmed');

  const handleConfirmIncident = async (id) => {
    setActionLoading(id);
    try {
      const res = await fetch(`/api/incidents/${id}/confirm`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ officerName: user?.name || 'Officer Sarah Davis' })
      });
      const data = await res.json();
      if (data.success && onRefresh) onRefresh();
    } catch (e) {
      console.error(e);
    } finally {
      setActionLoading(null);
    }
  };

  const handleDismissIncident = async (id) => {
    setActionLoading(id);
    try {
      const res = await fetch(`/api/incidents/${id}/dismiss`, {
        method: 'POST'
      });
      const data = await res.json();
      if (data.success && onRefresh) onRefresh();
    } catch (e) {
      console.error(e);
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Police Control Room Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 border border-indigo-500/30 rounded-2xl p-5 shadow-2xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-indigo-500/20 border border-indigo-500/40 flex items-center justify-center text-indigo-400 shrink-0">
            <Shield className="w-7 h-7" />
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-mono bg-indigo-500/20 text-indigo-300 px-2 py-0.5 rounded border border-indigo-500/30">
                PORTAL: CONTROL ROOM
              </span>
              <span className="text-xs text-slate-400 font-medium">Logged in as {user?.name}</span>
            </div>
            <h2 className="text-xl font-heading font-bold text-slate-100">
              Traffic Police Incident & Signal Control Desk
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={onOpenSimulator}
            className="flex items-center gap-2 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-lg shadow-red-600/20 transition-all"
          >
            <Zap className="w-4 h-4 fill-current" />
            <span>Simulate Sensor Accident</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Incoming Emergency Alert Queue (Left Column) */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-heading font-bold text-slate-100 flex items-center gap-2 text-base">
              <AlertOctagon className="w-5 h-5 text-red-400 animate-pulse" />
              Incoming Emergency Alert Queue ({pendingIncidents.length})
            </h3>
            <span className="text-xs text-slate-400 font-mono">Real-time WebSocket Feed</span>
          </div>

          {pendingIncidents.length === 0 ? (
            <div className="glass-panel p-8 rounded-2xl text-center border border-slate-800 space-y-2">
              <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
              <p className="text-sm font-semibold text-slate-200">No Pending Emergency Alerts</p>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                All reported incidents have been reviewed. Click "Simulate Sensor Accident" to trigger a demo alert.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {pendingIncidents.map((inc) => (
                <div 
                  key={inc.id} 
                  className="bg-slate-900/90 border border-red-500/40 rounded-2xl p-4 shadow-xl space-y-3 relative overflow-hidden backdrop-blur-md"
                >
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping" />
                      <span className="text-xs font-bold text-red-400 uppercase tracking-wider font-heading">
                        {inc.severity} Severity Alert
                      </span>
                    </div>
                    <span className="text-xs text-slate-400 font-mono">
                      Reported {new Date(inc.reported_at).toLocaleTimeString()}
                    </span>
                  </div>

                  <div>
                    <h4 className="font-bold text-slate-100 text-sm">{inc.intersection_name}</h4>
                    <p className="text-xs text-slate-300 mt-1 bg-slate-950/80 p-2.5 rounded-lg border border-slate-800 font-sans">
                      {inc.notes}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[11px] text-slate-400">
                      Auto-Action on Confirm: Nearby signals switch to <strong className="text-red-400">Incident-Override (Priority #2)</strong>
                    </span>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleDismissIncident(inc.id)}
                        disabled={actionLoading === inc.id}
                        className="flex items-center gap-1 bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-1.5 rounded-xl text-xs font-semibold border border-slate-700 transition-all"
                      >
                        <XCircle className="w-3.5 h-3.5 text-slate-400" />
                        <span>Reject</span>
                      </button>
                      <button
                        onClick={() => handleConfirmIncident(inc.id)}
                        disabled={actionLoading === inc.id}
                        className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-1.5 rounded-xl text-xs font-bold shadow-lg shadow-emerald-600/20 transition-all"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{actionLoading === inc.id ? 'Confirming...' : 'Confirm & Shift Signals'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Active Confirmed Incidents List */}
          {confirmedIncidents.length > 0 && (
            <div className="pt-4 space-y-3">
              <h3 className="font-heading font-bold text-slate-200 text-sm uppercase tracking-wider text-slate-400">
                Active Confirmed Incidents ({confirmedIncidents.length})
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {confirmedIncidents.map((inc) => (
                  <div key={inc.id} className="glass-panel p-3.5 rounded-xl border border-red-500/30 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-red-400 font-heading">CONFIRMED INCIDENT #{inc.id}</span>
                      <span className="text-[10px] text-slate-400 font-mono">By {inc.confirmed_by || 'Control Room'}</span>
                    </div>
                    <p className="text-xs font-semibold text-slate-200">{inc.intersection_name}</p>
                    <p className="text-[11px] text-slate-400 line-clamp-1">{inc.notes}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>

        {/* Real-time State Audit Log Stream (Right Column) */}
        <div className="space-y-4">
          <h3 className="font-heading font-bold text-slate-100 flex items-center gap-2 text-base">
            <Activity className="w-5 h-5 text-cyan-400" />
            Signal State Machine Audit Trail
          </h3>

          <div className="glass-panel p-4 rounded-2xl border border-slate-800 space-y-3 max-h-[500px] overflow-y-auto">
            {logs.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-6">No signal state transitions recorded yet.</p>
            ) : (
              logs.map((log) => (
                <div key={log.id} className="border-b border-slate-800/80 pb-2.5 last:border-0 last:pb-0 space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-200 font-heading">{log.intersection_name}</span>
                    <span className="text-[10px] text-slate-500 font-mono">
                      {new Date(log.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] bg-slate-800 text-cyan-300 font-mono px-1.5 py-0.5 rounded">
                      P{log.priority_level}
                    </span>
                    <span className="text-xs font-bold text-cyan-400 uppercase font-heading">
                      {log.state.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 line-clamp-2">{log.reason}</p>
                </div>
              ))
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
