import React, { useState, useEffect } from 'react';
import { io } from 'socket.io-client';
import { Activity, Gauge, Zap, AlertTriangle, ShieldCheck, Volume2, VolumeX } from 'lucide-react';

import { useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import PriorityLegend from './components/PriorityLegend';
import MapDashboard from './components/MapDashboard';
import PoliceDashboard from './components/PoliceDashboard';
import SupervisorDashboard from './components/SupervisorDashboard';
import CitizenDashboard from './components/CitizenDashboard';
import AdminDashboard from './components/AdminDashboard';
import IntersectionDetailModal from './components/IntersectionDetailModal';
import AccidentSimulatorModal from './components/AccidentSimulatorModal';
import WhatsAppSimModal from './components/WhatsAppSimModal';
import AuthModal from './components/AuthModal';

// Audio Synthesizer helper for Voice Telemetry
function speakAlert(text, soundEnabled = true) {
  if (soundEnabled && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel(); // Cancel prior audio
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    window.speechSynthesis.speak(utterance);
  }
}

export default function App() {
  const { user } = useAuth();
  
  const [intersections, setIntersections] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [constructionReports, setConstructionReports] = useState([]);
  const [logs, setLogs] = useState([]);
  const [peakHourStatus, setPeakHourStatus] = useState({ active: false, window: 'OFF_PEAK' });
  const [socketConnected, setSocketConnected] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  
  // Modals & Active Selections
  const [selectedIntersection, setSelectedIntersection] = useState(null);
  const [showAccidentSimulator, setShowAccidentSimulator] = useState(false);

  // Initialize Socket.io connection
  useEffect(() => {
    const socket = io({
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 10
    });

    socket.on('connect', () => {
      setSocketConnected(true);
    });

    socket.on('disconnect', () => {
      setSocketConnected(false);
    });

    socket.on('state_update', (data) => {
      if (data.intersections) setIntersections(data.intersections);
      if (data.peakHourStatus) setPeakHourStatus(data.peakHourStatus);
      fetchData();
    });

    socket.on('new_incident_alert', (incident) => {
      speakAlert(`Alert: Accident reported at ${incident.intersection_name}. Dispatching alert to Control Room.`, soundEnabled);
      fetchData();
    });

    return () => {
      socket.disconnect();
    };
  }, [soundEnabled]);

  const fetchData = async () => {
    try {
      const [intRes, incRes, constRes, logRes] = await Promise.all([
        fetch('/api/intersections'),
        fetch('/api/incidents'),
        fetch('/api/construction'),
        fetch('/api/admin/logs')
      ]);

      const intData = await intRes.json();
      const incData = await incRes.json();
      const constData = await constRes.json();
      const logData = await logRes.json();

      if (intData.intersections) setIntersections(intData.intersections);
      if (intData.peakHourStatus) setPeakHourStatus(intData.peakHourStatus);
      setIncidents(incData);
      setConstructionReports(constData);
      setLogs(logData);
    } catch (err) {
      console.error('Fetch data error:', err);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSetPeakHour = async (windowName) => {
    try {
      const res = await fetch('/api/simulation/peak-hour', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ window: windowName })
      });
      const data = await res.json();
      if (data.peakHourStatus) setPeakHourStatus(data.peakHourStatus);
      speakAlert(`Peak hour simulation updated to ${windowName.replace('_', ' ')}`, soundEnabled);
      fetchData();
    } catch (e) {
      console.error(e);
    }
  };

  const currentRole = user?.role || 'citizen';

  // Dynamic Corridor Speed Telemetry
  const confirmedIncidentsCount = incidents.filter(i => i.status === 'confirmed').length;
  const pendingIncidentsCount = incidents.filter(i => i.status === 'pending').length;
  const avgSpeed = confirmedIncidentsCount > 0 ? 14 : (peakHourStatus?.active ? 28 : 52);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-cyan-500 selection:text-white">
      {/* Top Navbar */}
      <Navbar 
        socketConnected={socketConnected}
        peakHourStatus={peakHourStatus}
        onSetPeakHour={handleSetPeakHour}
        onOpenSimulator={() => setShowAccidentSimulator(true)}
      />

      {/* Real-Time Live Telemetry Header Bar */}
      <div className="bg-slate-900 border-b border-slate-800 py-2.5 px-4">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3 text-xs">
          
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Gauge className={`w-4 h-4 ${avgSpeed < 20 ? 'text-red-400 animate-pulse' : 'text-emerald-400'}`} />
              <span className="text-slate-400">Corridor Flow Speed:</span>
              <strong className={`font-heading font-extrabold text-sm ${avgSpeed < 20 ? 'text-red-400' : 'text-emerald-400'}`}>
                {avgSpeed} km/h
              </strong>
            </div>

            <div className="hidden sm:flex items-center gap-2 border-l border-slate-800 pl-4">
              <span className="text-slate-400">Congestion Index:</span>
              <span className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold uppercase ${
                confirmedIncidentsCount > 0 ? 'bg-red-500/20 text-red-400 border border-red-500/30' : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
              }`}>
                {confirmedIncidentsCount > 0 ? 'HIGH (INCIDENT DELAYS)' : 'STABLE'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {pendingIncidentsCount > 0 && (
              <button
                onClick={() => speakAlert(`Attention! ${pendingIncidentsCount} emergency alert pending confirmation in control room.`, soundEnabled)}
                className="flex items-center gap-1.5 bg-red-500/20 text-red-400 px-3 py-1 rounded-lg border border-red-500/30 font-bold animate-pulse"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>{pendingIncidentsCount} PENDING ALERT</span>
              </button>
            )}

            {/* Voice Telemetry Audio Toggle */}
            <button
              onClick={() => setSoundEnabled(!soundEnabled)}
              className="flex items-center gap-1.5 text-slate-400 hover:text-white bg-slate-950 px-2.5 py-1 rounded-lg border border-slate-800"
              title="Toggle Voice Telemetry Announcements"
            >
              {soundEnabled ? <Volume2 className="w-3.5 h-3.5 text-cyan-400" /> : <VolumeX className="w-3.5 h-3.5 text-slate-500" />}
              <span className="text-[11px]">{soundEnabled ? 'Voice Alerts ON' : 'Muted'}</span>
            </button>
          </div>

        </div>
      </div>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 space-y-6">
        
        {/* Signal State Priority Hierarchy Bar */}
        <PriorityLegend />

        {/* Role-Based Portal View Rendering */}
        {currentRole === 'citizen' && (
          <CitizenDashboard 
            intersections={intersections}
            incidents={incidents}
            constructionReports={constructionReports}
            onSelectIntersection={setSelectedIntersection}
          />
        )}

        {currentRole === 'police' && (
          <div className="space-y-6">
            <PoliceDashboard 
              incidents={incidents}
              intersections={intersections}
              logs={logs}
              onRefresh={fetchData}
              onOpenSimulator={() => setShowAccidentSimulator(true)}
              onSelectIntersection={setSelectedIntersection}
            />
            <div className="space-y-2">
              <h3 className="font-heading font-bold text-slate-100 text-base">
                Live Intersection Spatial Map & Animated Signal Overrides
              </h3>
              <MapDashboard 
                intersections={intersections}
                incidents={incidents}
                constructionReports={constructionReports}
                onSelectIntersection={setSelectedIntersection}
              />
            </div>
          </div>
        )}

        {currentRole === 'supervisor' && (
          <div className="space-y-6">
            <SupervisorDashboard 
              constructionReports={constructionReports}
              intersections={intersections}
              onRefresh={fetchData}
            />
            <div className="space-y-2">
              <h3 className="font-heading font-bold text-slate-100 text-base">
                Construction Work Zone Map Coverage
              </h3>
              <MapDashboard 
                intersections={intersections}
                incidents={incidents}
                constructionReports={constructionReports}
                onSelectIntersection={setSelectedIntersection}
              />
            </div>
          </div>
        )}

        {currentRole === 'admin' && (
          <div className="space-y-6">
            <AdminDashboard 
              intersections={intersections}
              incidents={incidents}
              constructionReports={constructionReports}
              logs={logs}
              onRefresh={fetchData}
            />
            <div className="space-y-2">
              <h3 className="font-heading font-bold text-slate-100 text-base">
                Global Infrastructure Map View
              </h3>
              <MapDashboard 
                intersections={intersections}
                incidents={incidents}
                constructionReports={constructionReports}
                onSelectIntersection={setSelectedIntersection}
              />
            </div>
          </div>
        )}

      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800 bg-slate-950 py-4 text-center text-xs text-slate-500 font-mono">
        FlowGuard Platform © 2026 — Real-Time Signal Priority & Traffic Telemetry Engine
      </footer>

      {/* Modals & Overlays */}
      {selectedIntersection && (
        <IntersectionDetailModal 
          intersection={selectedIntersection}
          onClose={() => setSelectedIntersection(null)}
          onRefresh={fetchData}
        />
      )}

      {showAccidentSimulator && (
        <AccidentSimulatorModal 
          intersections={intersections}
          onClose={() => setShowAccidentSimulator(false)}
        />
      )}

      <WhatsAppSimModal />
      <AuthModal />
    </div>
  );
}
