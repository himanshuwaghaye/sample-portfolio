const { isNativeSqlite, dbInstance, fallbackStore } = require('./db');

// State Priority Constants
const PRIORITY_LEVELS = {
  MANUAL_OVERRIDE: { priority: 1, key: 'manual_override', label: 'Manual-Police-Override', color: '#a855f7' }, // Purple
  INCIDENT_OVERRIDE: { priority: 2, key: 'incident_override', label: 'Incident-Override', color: '#ef4444' }, // Red
  CONSTRUCTION_MODE: { priority: 3, key: 'construction_mode', label: 'Construction-Mode', color: '#f97316' }, // Orange
  PEAK_HOUR: { priority: 4, key: 'peak_hour', label: 'Peak-Hour', color: '#eab308' }, // Yellow
  NORMAL: { priority: 5, key: 'normal', label: 'Normal', color: '#22c55e' } // Green
};

// Global simulated peak-hour override toggle (for hackathon fast-forward testing)
let simulatedPeakHourActive = false;
let simulatedPeakHourWindow = 'OFF_PEAK'; // 'MORNING_PEAK', 'EVENING_PEAK', 'OFF_PEAK'

function setSimulatedPeakHour(windowName) {
  simulatedPeakHourWindow = windowName;
  simulatedPeakHourActive = (windowName === 'MORNING_PEAK' || windowName === 'EVENING_PEAK');
}

function getSimulatedPeakHour() {
  return { active: simulatedPeakHourActive, window: simulatedPeakHourWindow };
}

// Calculate distance between two lat/lng points in KM (Haversine Formula)
function getDistanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371; // Radius of the Earth in km
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Check if current system time falls in Peak-Hour (9-12 AM or 4-7 PM)
function isRealTimePeakHour() {
  const now = new Date();
  const hours = now.getHours();
  // Morning peak: 9:00 - 11:59 (9 to 11)
  // Evening peak: 16:00 - 18:59 (16 to 18)
  const isMorning = hours >= 9 && hours < 12;
  const isEvening = hours >= 16 && hours < 19;
  return isMorning || isEvening;
}

// Data query helpers abstracted across native SQLite & JSON fallback store
function getIntersections() {
  if (isNativeSqlite) {
    return dbInstance.prepare('SELECT * FROM intersections').all();
  }
  return fallbackStore.data.intersections;
}

function getActiveIncidents() {
  if (isNativeSqlite) {
    return dbInstance.prepare("SELECT * FROM incidents WHERE status = 'confirmed'").all();
  }
  return fallbackStore.data.incidents.filter(i => i.status === 'confirmed');
}

function getActiveConstructionReports() {
  const today = new Date().toISOString().split('T')[0];
  if (isNativeSqlite) {
    return dbInstance.prepare("SELECT * FROM construction_reports WHERE status = 'active' AND start_date <= ? AND end_date >= ?").all(today, today);
  }
  return fallbackStore.data.construction_reports.filter(r => r.status === 'active' && r.start_date <= today && r.end_date >= today);
}

function getActiveManualOverrides() {
  if (isNativeSqlite) {
    return dbInstance.prepare("SELECT * FROM manual_overrides WHERE active = 1").all();
  }
  return fallbackStore.data.manual_overrides.filter(m => m.active === 1);
}

function updateIntersectionStateInDb(id, state, reason, waitingStates, greenSec, redSec) {
  const waitingJson = JSON.stringify(waitingStates);
  const now = new Date().toISOString();

  if (isNativeSqlite) {
    dbInstance.prepare(`
      UPDATE intersections 
      SET current_state = ?, current_state_reason = ?, waiting_states = ?, effective_green_sec = ?, effective_red_sec = ?, updated_at = ?
      WHERE id = ?
    `).run(state, reason, waitingJson, greenSec, redSec, now, id);

    // Log state change
    const pLevel = PRIORITY_LEVELS[state.toUpperCase()] ? PRIORITY_LEVELS[state.toUpperCase()].priority : 5;
    dbInstance.prepare(`
      INSERT INTO signal_state_log (intersection_id, state, reason, priority_level, timestamp)
      VALUES (?, ?, ?, ?, ?)
    `).run(id, state, reason, pLevel, now);
  } else {
    const idx = fallbackStore.data.intersections.findIndex(i => i.id === id);
    if (idx !== -1) {
      fallbackStore.data.intersections[idx].current_state = state;
      fallbackStore.data.intersections[idx].current_state_reason = reason;
      fallbackStore.data.intersections[idx].waiting_states = waitingJson;
      fallbackStore.data.intersections[idx].effective_green_sec = greenSec;
      fallbackStore.data.intersections[idx].effective_red_sec = redSec;
      fallbackStore.data.intersections[idx].updated_at = now;
    }
    const pLevel = PRIORITY_LEVELS[state.toUpperCase()] ? PRIORITY_LEVELS[state.toUpperCase()].priority : 5;
    fallbackStore.data.signal_state_log.unshift({
      id: Date.now() + Math.floor(Math.random() * 1000),
      intersection_id: id,
      state: state,
      reason: reason,
      priority_level: pLevel,
      timestamp: now
    });
    fallbackStore.save();
  }
}

/**
 * Main Priority Resolution Engine Algorithm
 * Evaluates every intersection against the 5 priority levels.
 * Returns array of updated intersections.
 */
function resolveAllIntersectionStates() {
  const intersections = getIntersections();
  const manualOverrides = getActiveManualOverrides();
  const incidents = getActiveIncidents();
  const constructionReports = getActiveConstructionReports();
  const isPeakHour = simulatedPeakHourActive || isRealTimePeakHour();

  const updatedList = [];

  for (const intersection of intersections) {
    const candidateStates = [];

    // Priority 1: Check Manual Police Override
    const manualOverride = manualOverrides.find(m => m.intersection_id === intersection.id);
    if (manualOverride) {
      candidateStates.push({
        priority: 1,
        key: 'manual_override',
        reason: `Manual Override by Police (Green: ${manualOverride.green_sec}s, Red: ${manualOverride.red_sec}s)`,
        green_sec: manualOverride.green_sec,
        red_sec: manualOverride.red_sec
      });
    }

    // Priority 2: Check Active Confirmed Incidents (at intersection or within 1.5 km radius)
    const nearbyIncident = incidents.find(inc => {
      if (inc.intersection_id === intersection.id) return true;
      const dist = getDistanceKm(intersection.lat, intersection.lng, inc.lat, inc.lng);
      return dist <= 1.5;
    });

    if (nearbyIncident) {
      const greenSec = nearbyIncident.severity === 'high' ? 90 : 75;
      const redSec = nearbyIncident.severity === 'high' ? 20 : 30;
      candidateStates.push({
        priority: 2,
        key: 'incident_override',
        reason: `Confirmed ${nearbyIncident.severity.toUpperCase()} severity incident nearby (Signal optimized for emergency clearance)`,
        green_sec: greenSec,
        red_sec: redSec
      });
    }

    // Priority 3: Check Active Construction Reports (within 2 km radius)
    const nearbyConstruction = constructionReports.find(c => {
      const dist = getDistanceKm(intersection.lat, intersection.lng, c.lat, c.lng);
      return dist <= 2.0;
    });

    if (nearbyConstruction) {
      const greenSec = nearbyConstruction.size === 'large' ? 60 : 50;
      const redSec = nearbyConstruction.size === 'large' ? 40 : 45;
      candidateStates.push({
        priority: 3,
        key: 'construction_mode',
        reason: `Construction Zone nearby: "${nearbyConstruction.location_name}" (${nearbyConstruction.size.toUpperCase()} lane block)`,
        green_sec: greenSec,
        red_sec: redSec
      });
    }

    // Priority 4: Check Peak Hour Window
    if (isPeakHour) {
      const peakName = simulatedPeakHourWindow !== 'OFF_PEAK' ? simulatedPeakHourWindow.replace('_', ' ') : 'Scheduled Peak Window (9-12 AM / 4-7 PM)';
      candidateStates.push({
        priority: 4,
        key: 'peak_hour',
        reason: `Active Peak-Hour Protocol: ${peakName} (Green: 65s, Red: 35s)`,
        green_sec: 65,
        red_sec: 35
      });
    }

    // Priority 5: Normal Mode (Default)
    candidateStates.push({
      priority: 5,
      key: 'normal',
      reason: 'Normal Regular Schedule',
      green_sec: intersection.default_green_sec || 45,
      red_sec: intersection.default_red_sec || 45
    });

    // Sort by priority ascending (1 highest -> 5 lowest)
    candidateStates.sort((a, b) => a.priority - b.priority);

    const winningState = candidateStates[0];
    const waitingStates = candidateStates.slice(1).map(s => ({
      key: s.key,
      priority: s.priority,
      reason: s.reason
    }));

    // Update in DB if changed or baseline sync
    updateIntersectionStateInDb(
      intersection.id,
      winningState.key,
      winningState.reason,
      waitingStates,
      winningState.green_sec,
      winningState.red_sec
    );

    updatedList.push({
      ...intersection,
      current_state: winningState.key,
      current_state_reason: winningState.reason,
      waiting_states: JSON.stringify(waitingStates),
      effective_green_sec: winningState.green_sec,
      effective_red_sec: winningState.red_sec
    });
  }

  return updatedList;
}

module.exports = {
  PRIORITY_LEVELS,
  resolveAllIntersectionStates,
  setSimulatedPeakHour,
  getSimulatedPeakHour,
  getDistanceKm
};
