import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Shield, AlertTriangle, HardHat, Clock, CheckCircle2, Navigation, Car, AlertOctagon } from 'lucide-react';

const STATE_COLORS = {
  manual_override: '#a855f7',
  incident_override: '#ef4444',
  construction_mode: '#f97316',
  peak_hour: '#eab308',
  normal: '#22c55e'
};

// Road connections between intersections (for polyline roads & vehicle movement paths)
const ROAD_NETWORKS = [
  { from: [18.5204, 73.8567], to: [18.5280, 73.8640], name: 'Tech Park Expressway' },
  { from: [18.5204, 73.8567], to: [18.5140, 73.8490], name: 'Metro Corridor' },
  { from: [18.5204, 73.8567], to: [18.5240, 73.8420], name: 'Hospital Emergency Route' },
  { from: [18.5280, 73.8640], to: [18.5320, 73.8520], name: 'Harbor Link' },
  { from: [18.5140, 73.8490], to: [18.5080, 73.8680], name: 'University Blvd' }
];

// Create Realistic 3-Lens Animated Traffic Light Marker
const createTrafficLightIcon = (stateKey, code, phase, countdownSec) => {
  const isGreenPhase = phase === 'GREEN';
  const isYellowPhase = phase === 'AMBER';
  const isRedPhase = phase === 'RED';

  const mainColor = STATE_COLORS[stateKey] || STATE_COLORS.normal;

  const html = `
    <div class="relative flex flex-col items-center group cursor-pointer">
      <!-- State Priority Badge -->
      <div class="mb-1 text-[9px] font-extrabold px-1.5 py-0.5 rounded font-mono shadow-md uppercase tracking-wider text-slate-950" style="background-color: ${mainColor}">
        ${code} • ${countdownSec}s
      </div>

      <!-- Traffic Light Pole Container -->
      <div class="w-7 h-16 bg-slate-950 border-2 border-slate-700 rounded-xl flex flex-col items-center justify-around py-1 shadow-2xl backdrop-blur-md">
        <!-- Red Lens -->
        <div class="w-4 h-4 rounded-full transition-all duration-300 ${isRedPhase ? 'bg-red-500 shadow-[0_0_12px_#ef4444] scale-110' : 'bg-red-950/40 opacity-40'}"></div>
        <!-- Yellow Lens -->
        <div class="w-4 h-4 rounded-full transition-all duration-300 ${isYellowPhase ? 'bg-yellow-400 shadow-[0_0_12px_#eab308] scale-110' : 'bg-yellow-950/40 opacity-40'}"></div>
        <!-- Green Lens -->
        <div class="w-4 h-4 rounded-full transition-all duration-300 ${isGreenPhase ? 'bg-emerald-400 shadow-[0_0_12px_#22c55e] scale-110' : 'bg-emerald-950/40 opacity-40'}"></div>
      </div>

      <!-- Base Light Stem -->
      <div class="w-1.5 h-3 bg-slate-700"></div>
    </div>
  `;

  return L.divIcon({
    html: html,
    className: 'custom-traffic-light-pole',
    iconSize: [40, 70],
    iconAnchor: [20, 50],
    popupAnchor: [0, -50]
  });
};

// Create Animated Vehicle Marker
const createVehicleIcon = (type = 'car', isStopped = false) => {
  const color = type === 'ambulance' ? '#ef4444' : type === 'police' ? '#a855f7' : '#38bdf8';
  const html = `
    <div class="relative flex items-center justify-center transition-all duration-500">
      <div class="w-5 h-5 rounded-full bg-slate-950 border-2 flex items-center justify-center shadow-lg ${isStopped ? 'animate-bounce' : 'animate-pulse'}" style="border-color: ${color}; color: ${color}">
        <svg class="w-3 h-3" viewBox="0 0 24 24" fill="currentColor">
          <path d="M18.92 6.01C18.72 5.42 18.16 5 17.5 5h-11c-.66 0-1.21.42-1.42 1.01L3 12v8c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1h12v1c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-8l-2.08-5.99zM6.85 7h10.29l1.04 3H5.81l1.04-3zM19 17H5v-4h14v4z"/>
        </svg>
      </div>
    </div>
  `;
  return L.divIcon({
    html,
    className: 'custom-animated-vehicle',
    iconSize: [20, 20],
    iconAnchor: [10, 10]
  });
};

function MapCenterController({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center) map.setView(center, 14);
  }, [center, map]);
  return null;
}

export default function MapDashboard({ 
  intersections = [], 
  incidents = [], 
  constructionReports = [], 
  onSelectIntersection 
}) {
  const centerLat = 18.5204;
  const centerLng = 73.8567;

  // Live Traffic Signal Phase & Countdown Timer State
  const [signalTimers, setSignalTimers] = useState({});
  const [vehicles, setVehicles] = useState([
    { id: 1, type: 'car', progress: 0.1, roadIndex: 0 },
    { id: 2, type: 'car', progress: 0.6, roadIndex: 1 },
    { id: 3, type: 'ambulance', progress: 0.3, roadIndex: 2 },
    { id: 4, type: 'car', progress: 0.8, roadIndex: 3 }
  ]);

  // Master 1-second ticking countdown timer for traffic lights
  useEffect(() => {
    const timer = setInterval(() => {
      setSignalTimers((prev) => {
        const nextTimers = { ...prev };
        intersections.forEach((int) => {
          const current = prev[int.id] || { 
            phase: 'GREEN', 
            countdown: int.effective_green_sec || 45 
          };

          if (current.countdown <= 1) {
            // Cycle phase: GREEN -> AMBER (3s) -> RED -> GREEN
            if (current.phase === 'GREEN') {
              nextTimers[int.id] = { phase: 'AMBER', countdown: 3 };
            } else if (current.phase === 'AMBER') {
              nextTimers[int.id] = { phase: 'RED', countdown: int.effective_red_sec || 35 };
            } else {
              nextTimers[int.id] = { phase: 'GREEN', countdown: int.effective_green_sec || 45 };
            }
          } else {
            nextTimers[int.id] = { ...current, countdown: current.countdown - 1 };
          }
        });
        return nextTimers;
      });

      // Animate Vehicles along road paths
      setVehicles((prev) =>
        prev.map((v) => {
          const road = ROAD_NETWORKS[v.roadIndex];
          let nextProgress = v.progress + 0.04;
          if (nextProgress > 1) nextProgress = 0;
          return { ...v, progress: nextProgress };
        })
      );
    }, 1000);

    return () => clearInterval(timer);
  }, [intersections]);

  // Helper to interpolate coordinates along polyline road path
  const getVehiclePos = (roadIndex, progress) => {
    const road = ROAD_NETWORKS[roadIndex % ROAD_NETWORKS.length];
    const lat = road.from[0] + (road.to[0] - road.from[0]) * progress;
    const lng = road.from[1] + (road.to[1] - road.from[1]) * progress;
    return [lat, lng];
  };

  return (
    <div className="relative w-full h-[620px] rounded-2xl overflow-hidden border border-slate-800 shadow-2xl">
      <MapContainer
        center={[centerLat, centerLng]}
        zoom={14}
        scrollWheelZoom={true}
        className="w-full h-full"
      >
        <MapCenterController center={[centerLat, centerLng]} />
        
        {/* CartoDB Dark Matter Tile Layer */}
        <TileLayer
          attribution='&copy; <a href="https://carto.com/">CARTO</a> &copy; <a href="https://www.openstreetmap.org/">OpenStreetMap</a>'
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          maxZoom={19}
        />

        {/* Polyline Road Network Connections */}
        {ROAD_NETWORKS.map((road, idx) => (
          <Polyline
            key={`road_${idx}`}
            positions={[road.from, road.to]}
            pathOptions={{
              color: '#38bdf8',
              weight: 4,
              opacity: 0.35,
              dashArray: '8, 8'
            }}
          />
        ))}

        {/* Animated Moving Vehicles */}
        {vehicles.map((v) => (
          <Marker
            key={`v_${v.id}`}
            position={getVehiclePos(v.roadIndex, v.progress)}
            icon={createVehicleIcon(v.type)}
          />
        ))}

        {/* Construction Work Zones */}
        {constructionReports.map((c) => (
          <Circle
            key={`const_${c.id}`}
            center={[c.lat, c.lng]}
            radius={800}
            pathOptions={{
              color: '#f97316',
              fillColor: '#f97316',
              fillOpacity: 0.18,
              dashArray: '6, 8',
              weight: 2
            }}
          >
            <Popup>
              <div className="p-1 space-y-1 text-xs">
                <span className="font-bold text-orange-400 font-heading">🚧 Active Construction Permit</span>
                <p className="font-semibold text-slate-200">{c.location_name}</p>
                <p className="text-[11px] text-slate-400">{c.description}</p>
              </div>
            </Popup>
          </Circle>
        ))}

        {/* Incident Danger Zone Circles */}
        {incidents.filter(i => i.status === 'confirmed').map((inc) => (
          <Circle
            key={`inc_${inc.id}`}
            center={[inc.lat, inc.lng]}
            radius={650}
            pathOptions={{
              color: '#ef4444',
              fillColor: '#ef4444',
              fillOpacity: 0.3,
              weight: 3
            }}
          />
        ))}

        {/* Dynamic Traffic Signal Markers with Ticking Countdown Lenses */}
        {intersections.map((int) => {
          const timerState = signalTimers[int.id] || { phase: 'GREEN', countdown: int.effective_green_sec || 45 };
          const icon = createTrafficLightIcon(int.current_state, int.code, timerState.phase, timerState.countdown);

          return (
            <Marker
              key={int.id}
              position={[int.lat, int.lng]}
              icon={icon}
              eventHandlers={{
                click: () => onSelectIntersection && onSelectIntersection(int)
              }}
            >
              <Popup>
                <div className="p-1 space-y-2 text-xs min-w-[240px]">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-1">
                    <span className="font-mono text-[10px] bg-slate-800 text-slate-300 px-1.5 py-0.5 rounded">
                      {int.code}
                    </span>
                    <span 
                      className={`text-[10px] font-extrabold px-2 py-0.5 rounded ${
                        timerState.phase === 'GREEN' ? 'bg-emerald-500 text-slate-950' :
                        timerState.phase === 'AMBER' ? 'bg-yellow-400 text-slate-950' : 'bg-red-500 text-white'
                      }`}
                    >
                      {timerState.phase} ({timerState.countdown}s)
                    </span>
                  </div>

                  <h4 className="font-bold text-slate-100 font-heading text-sm">{int.name}</h4>
                  <p className="text-[11px] text-slate-300 bg-slate-900 p-2 rounded border border-slate-800">
                    {int.current_state_reason}
                  </p>

                  <button
                    onClick={() => onSelectIntersection && onSelectIntersection(int)}
                    className="w-full mt-2 py-1.5 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold text-[11px] rounded-lg transition-all shadow-md"
                  >
                    Open Control & Override Panel
                  </button>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>

      {/* Live Spatial Telemetry Overlay */}
      <div className="absolute top-4 left-4 z-[1000] glass-panel p-3 rounded-xl border border-slate-800 text-xs shadow-xl space-y-1">
        <div className="flex items-center gap-2 text-slate-200 font-bold font-heading">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
          <span>Real-Time Traffic Light Controller</span>
        </div>
        <p className="text-[11px] text-cyan-400 font-mono">
          ⚡ 6 Signals Synchronized • Live Ticking Timers
        </p>
      </div>
    </div>
  );
}
