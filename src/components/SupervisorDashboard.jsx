import React, { useState } from 'react';
import { HardHat, Calendar, PlusCircle, CheckCircle2, MapPin, Layers } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function SupervisorDashboard({ 
  constructionReports = [], 
  intersections = [], 
  onRefresh 
}) {
  const { user } = useAuth();
  const [locationName, setLocationName] = useState('Metro Line 3 Flyover Expansion');
  const [selectedInt, setSelectedInt] = useState(intersections[0]?.id || 1);
  const [size, setSize] = useState('large');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0]);
  const [description, setDescription] = useState('Laying underground fiber conduit & lane closure.');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');

  const handleCreateReport = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setMessage('');

    try {
      const targetInt = intersections.find(i => i.id === parseInt(selectedInt));
      const res = await fetch('/api/construction/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          locationName,
          lat: targetInt ? targetInt.lat : 18.5240,
          lng: targetInt ? targetInt.lng : 73.8520,
          size,
          startDate,
          endDate,
          description,
          supervisorId: user?.id || 2
        })
      });
      const data = await res.json();
      if (data.success) {
        setMessage(`Construction permit recorded! Nearby signals will auto-switch to Construction-Mode (Priority #3) during ${startDate} to ${endDate}.`);
        if (onRefresh) onRefresh();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-orange-950/40 to-slate-900 border border-orange-500/30 rounded-2xl p-5 shadow-2xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-orange-500/20 border border-orange-500/40 flex items-center justify-center text-orange-400 shrink-0">
            <HardHat className="w-7 h-7" />
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-mono bg-orange-500/20 text-orange-300 px-2 py-0.5 rounded border border-orange-500/30">
                PORTAL: SITE SUPERVISOR / BUILDER
              </span>
              <span className="text-xs text-slate-400 font-medium">Logged in as {user?.name}</span>
            </div>
            <h2 className="text-xl font-heading font-bold text-slate-100">
              Construction Zone & Work Permit Management
            </h2>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Submit Work Permit Form (Left Column) */}
        <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
            <PlusCircle className="w-5 h-5 text-orange-400" />
            <h3 className="font-heading font-bold text-slate-100 text-base">
              Submit Construction Report
            </h3>
          </div>

          {message && (
            <div className="bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 p-3 rounded-xl text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{message}</span>
            </div>
          )}

          <form onSubmit={handleCreateReport} className="space-y-4 text-xs">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Project / Site Name</label>
              <input
                type="text"
                required
                value={locationName}
                onChange={(e) => setLocationName(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-slate-100 focus:outline-none focus:border-orange-500"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Nearest Intersection Anchor</label>
              <select
                value={selectedInt}
                onChange={(e) => setSelectedInt(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-slate-100 focus:outline-none focus:border-orange-500"
              >
                {intersections.map((int) => (
                  <option key={int.id} value={int.id}>
                    {int.name} ({int.code})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Impact Radius & Size</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setSize('small')}
                  className={`py-2 rounded-xl font-bold uppercase border ${
                    size === 'small' ? 'bg-orange-500/20 border-orange-500 text-orange-300' : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  Small (Single Lane)
                </button>
                <button
                  type="button"
                  onClick={() => setSize('large')}
                  className={`py-2 rounded-xl font-bold uppercase border ${
                    size === 'large' ? 'bg-orange-500/20 border-orange-500 text-orange-300' : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  Large (Major Corridor)
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Start Date</label>
                <input
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2 text-slate-100 focus:outline-none focus:border-orange-500"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">End Date</label>
                <input
                  type="date"
                  required
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2 text-slate-100 focus:outline-none focus:border-orange-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Description / Notes</label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2 text-slate-200 focus:outline-none focus:border-orange-500"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-orange-600/20 transition-all flex items-center justify-center gap-2"
            >
              <HardHat className="w-4 h-4" />
              <span>{submitting ? 'Recording Permit...' : 'Submit Permit & Trigger Construction Mode'}</span>
            </button>
          </form>
        </div>

        {/* Active Construction Permits List (Right 2 Columns) */}
        <div className="lg:col-span-2 space-y-4">
          <h3 className="font-heading font-bold text-slate-100 text-base flex items-center gap-2">
            <Layers className="w-5 h-5 text-orange-400" />
            Active & Scheduled Construction Work Orders ({constructionReports.length})
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {constructionReports.map((report) => (
              <div 
                key={report.id}
                className="glass-panel p-4 rounded-2xl border border-orange-500/30 space-y-3 shadow-xl"
              >
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <span className="text-xs font-bold text-orange-400 font-heading uppercase tracking-wider flex items-center gap-1.5">
                    <HardHat className="w-3.5 h-3.5" />
                    PERMIT #{report.id} ({report.size.toUpperCase()})
                  </span>
                  <span className="text-[10px] bg-orange-500/20 text-orange-300 px-2 py-0.5 rounded font-mono border border-orange-500/30">
                    ACTIVE DATE WINDOW
                  </span>
                </div>

                <div>
                  <h4 className="font-bold text-slate-100 text-sm">{report.location_name}</h4>
                  <p className="text-xs text-slate-400 mt-0.5 line-clamp-2">{report.description}</p>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-400 bg-slate-950/80 p-2 rounded-lg border border-slate-800 font-mono">
                  <div className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-orange-400" />
                    <span>{report.start_date} → {report.end_date}</span>
                  </div>
                  <span className="text-emerald-400 font-bold">Auto Signal Sync</span>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
