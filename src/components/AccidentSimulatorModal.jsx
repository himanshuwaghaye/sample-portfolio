import React, { useState } from 'react';
import { AlertOctagon, Zap, ShieldAlert, CheckCircle2, Radio, Activity } from 'lucide-react';

export default function AccidentSimulatorModal({ intersections, onClose }) {
  const [selectedInt, setSelectedInt] = useState(intersections[0]?.id || 1);
  const [severity, setSeverity] = useState('high');
  const [notes, setNotes] = useState('Speed-drop sensor detected sudden decelerations from 65mph to 0mph');
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  const handleTriggerAccident = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setSuccessMsg('');

    try {
      const target = intersections.find(i => i.id === parseInt(selectedInt));
      const res = await fetch('/api/incidents/trigger', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          intersectionId: parseInt(selectedInt),
          severity,
          notes,
          lat: target ? target.lat : 18.5204,
          lng: target ? target.lng : 73.8567
        })
      });
      const data = await res.json();
      if (data.success) {
        setSuccessMsg(`Incident alert dispatched to Police Control Room! Target: Intersection #${selectedInt}`);
        setTimeout(() => {
          setSuccessMsg('');
          if (onClose) onClose();
        }, 2200);
      }
    } catch (err) {
      console.error('Trigger error:', err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-red-500/30 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-5">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-500/20 border border-red-500/40 flex items-center justify-center text-red-400">
              <AlertOctagon className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <h3 className="text-lg font-heading font-bold text-slate-100 flex items-center gap-2">
                Simulate Incident / Crash Sensor
                <span className="text-xs bg-red-500/20 text-red-400 px-2 py-0.5 rounded border border-red-500/30">
                  Demo Trigger
                </span>
              </h3>
              <p className="text-xs text-slate-400">Dispatch live accident alert to Police & test signal auto-override</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
          >
            ✕
          </button>
        </div>

        {successMsg ? (
          <div className="bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 p-4 rounded-xl flex items-center gap-3 text-sm">
            <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />
            <span>{successMsg}</span>
          </div>
        ) : (
          <form onSubmit={handleTriggerAccident} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Target Intersection Location
              </label>
              <select
                value={selectedInt}
                onChange={(e) => setSelectedInt(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-sm text-slate-100 focus:outline-none focus:border-red-500"
              >
                {intersections.map((int) => (
                  <option key={int.id} value={int.id}>
                    {int.name} ({int.code}) — Currently {int.current_state.toUpperCase()}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Severity Rating
              </label>
              <div className="grid grid-cols-3 gap-2">
                {['low', 'medium', 'high'].map((sev) => (
                  <button
                    type="button"
                    key={sev}
                    onClick={() => setSeverity(sev)}
                    className={`py-2 text-xs font-bold uppercase rounded-xl border transition-all ${
                      severity === sev 
                        ? 'bg-red-500/20 border-red-500 text-red-300 shadow-lg shadow-red-500/10'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    {sev}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Sensor Telemetry / Report Description
              </label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-xs text-slate-200 focus:outline-none focus:border-red-500"
                placeholder="Sensor details..."
              />
            </div>

            <div className="pt-2 flex justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex items-center gap-2 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-lg shadow-red-600/30 transition-all disabled:opacity-50"
              >
                <Zap className="w-4 h-4 fill-current" />
                <span>{submitting ? 'Dispatching...' : 'Trigger Incident Alert'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
