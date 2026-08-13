import React from 'react';
import { Navigation, ShieldCheck, MapPin, AlertCircle, Clock, Info } from 'lucide-react';
import RerouteBanner from './RerouteBanner';
import MapDashboard from './MapDashboard';

export default function CitizenDashboard({ 
  intersections = [], 
  incidents = [], 
  constructionReports = [], 
  onSelectIntersection 
}) {
  const activeIncidentsCount = incidents.filter(i => i.status === 'confirmed').length;
  const activeConstructionCount = constructionReports.length;

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-cyan-950/40 to-slate-900 border border-cyan-500/30 rounded-2xl p-5 shadow-2xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-cyan-500/20 border border-cyan-500/40 flex items-center justify-center text-cyan-400 shrink-0">
            <Navigation className="w-7 h-7" />
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-mono bg-cyan-500/20 text-cyan-300 px-2 py-0.5 rounded border border-cyan-500/30">
                PORTAL: CITIZEN TRAFFIC NAVIGATOR
              </span>
            </div>
            <h2 className="text-xl font-heading font-bold text-slate-100">
              Live City Traffic & Alternate Route Guidance
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800 flex items-center gap-3 text-xs">
            <div>
              <span className="text-slate-400 block text-[10px]">Active Hazards</span>
              <strong className="text-red-400 font-heading">{activeIncidentsCount} Incidents</strong>
            </div>
            <div className="w-px h-6 bg-slate-800" />
            <div>
              <span className="text-slate-400 block text-[10px]">Construction Work</span>
              <strong className="text-orange-400 font-heading">{activeConstructionCount} Zones</strong>
            </div>
          </div>
        </div>
      </div>

      {/* Reroute Banner */}
      <RerouteBanner 
        intersections={intersections} 
        incidents={incidents} 
        constructionReports={constructionReports} 
      />

      {/* Map Dashboard */}
      <MapDashboard 
        intersections={intersections} 
        incidents={incidents} 
        constructionReports={constructionReports} 
        onSelectIntersection={onSelectIntersection}
      />
    </div>
  );
}
