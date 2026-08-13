const express = require('express');
const http = require('http');
const cors = require('cors');
const path = require('path');
const jwt = require('jsonwebtoken');
const { Server } = require('socket.io');
const cron = require('node-cron');

const { isNativeSqlite, dbInstance, fallbackStore } = require('./db');
const { seedDatabase } = require('./seedData');
const whatsappService = require('./services/whatsappService');
const {
  resolveAllIntersectionStates,
  setSimulatedPeakHour,
  getSimulatedPeakHour,
  PRIORITY_LEVELS
} = require('./stateEngine');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

const JWT_SECRET = process.env.JWT_SECRET || 'flowguard_hackathon_secret_key_2026';
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Set SocketIO reference in whatsapp service
whatsappService.setSocketIO(io);

// Seed Initial Data
seedDatabase();

// Run initial priority resolution pass
resolveAllIntersectionStates();

// Helper to broadcast updated intersection states over WebSockets
function broadcastStateUpdate() {
  const updatedStates = resolveAllIntersectionStates();
  io.emit('state_update', {
    intersections: updatedStates,
    peakHourStatus: getSimulatedPeakHour(),
    timestamp: new Date().toISOString()
  });
}

// Socket.io Connection
io.on('connection', (socket) => {
  console.log(`[Socket.io] Client connected: ${socket.id}`);
  
  // Send immediate state snapshot on connect
  socket.emit('state_update', {
    intersections: resolveAllIntersectionStates(),
    peakHourStatus: getSimulatedPeakHour(),
    timestamp: new Date().toISOString()
  });

  socket.on('disconnect', () => {
    console.log(`[Socket.io] Client disconnected: ${socket.id}`);
  });
});

// Middleware for JWT Auth Verification
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Access token required' });

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ error: 'Invalid token' });
    req.user = user;
    next();
  });
}

// ----------------------------------------------------
// AUTHENTICATION & WHATSAPP OTP ENDPOINTS
// ----------------------------------------------------

app.post('/api/auth/request-otp', async (req, res) => {
  try {
    const { name, whatsappNumber } = req.body;
    if (!whatsappNumber) {
      return res.status(400).json({ error: 'WhatsApp number is required' });
    }

    const cleanNum = whatsappNumber.trim();
    const otp = whatsappService.generateOTP();
    const otpHash = whatsappService.hashOTP(otp);
    const expiresAt = new Date(Date.now() + 5 * 60000).toISOString();

    if (isNativeSqlite) {
      dbInstance.prepare(`
        INSERT INTO otp_requests (whatsapp_number, otp_code, expires_at)
        VALUES (?, ?, ?)
      `).run(cleanNum, otpHash, expiresAt);
    } else {
      fallbackStore.data.otp_requests.unshift({
        id: Date.now(),
        whatsapp_number: cleanNum,
        otp_code: otpHash,
        expires_at: expiresAt,
        verified: 0
      });
      fallbackStore.save();
    }

    const waPayload = await whatsappService.sendOTP(name, cleanNum, otp);

    return res.json({
      success: true,
      message: `OTP sent to WhatsApp number ${cleanNum}`,
      simulatedOtp: otp,
      waPayload: waPayload
    });
  } catch (err) {
    console.error('Request OTP error:', err);
    res.status(500).json({ error: 'Failed to request WhatsApp OTP' });
  }
});

app.post('/api/auth/verify-otp', (req, res) => {
  try {
    const { whatsappNumber, otp, name } = req.body;
    if (!whatsappNumber || !otp) {
      return res.status(400).json({ error: 'WhatsApp number and OTP are required' });
    }

    const cleanNum = whatsappNumber.trim();
    const otpHash = whatsappService.hashOTP(otp.trim());
    const now = new Date().toISOString();

    let validOtp = false;
    if (isNativeSqlite) {
      const match = dbInstance.prepare(`
        SELECT * FROM otp_requests 
        WHERE whatsapp_number = ? AND otp_code = ? AND verified = 0 AND expires_at > ?
        ORDER BY id DESC LIMIT 1
      `).get(cleanNum, otpHash, now);

      if (match) {
        validOtp = true;
        dbInstance.prepare('UPDATE otp_requests SET verified = 1 WHERE id = ?').run(match.id);
      }
    } else {
      const matchIndex = fallbackStore.data.otp_requests.findIndex(
        r => r.whatsapp_number === cleanNum && r.otp_code === otpHash && r.verified === 0 && r.expires_at > now
      );
      if (matchIndex !== -1) {
        validOtp = true;
        fallbackStore.data.otp_requests[matchIndex].verified = 1;
        fallbackStore.save();
      }
    }

    if (!validOtp) {
      return res.status(400).json({ error: 'Invalid or expired OTP code' });
    }

    let user = null;
    if (isNativeSqlite) {
      user = dbInstance.prepare('SELECT * FROM users WHERE whatsapp_number = ?').get(cleanNum);
      if (!user) {
        const userName = name || `User (${cleanNum.slice(-4)})`;
        const result = dbInstance.prepare('INSERT INTO users (name, whatsapp_number, role) VALUES (?, ?, ?)').run(userName, cleanNum, 'citizen');
        user = dbInstance.prepare('SELECT * FROM users WHERE id = ?').get(result.lastInsertRowid);
      }
    } else {
      user = fallbackStore.data.users.find(u => u.whatsapp_number === cleanNum);
      if (!user) {
        user = {
          id: Date.now(),
          name: name || `User (${cleanNum.slice(-4)})`,
          whatsapp_number: cleanNum,
          role: 'citizen',
          created_at: now
        };
        fallbackStore.data.users.push(user);
        fallbackStore.save();
      }
    }

    const token = jwt.sign(
      { id: user.id, name: user.name, whatsapp_number: user.whatsapp_number, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.json({
      success: true,
      user,
      token
    });
  } catch (err) {
    console.error('Verify OTP error:', err);
    res.status(500).json({ error: 'Failed to verify OTP' });
  }
});

// ----------------------------------------------------
// INTERSECTION & SIGNAL ENGINE ENDPOINTS
// ----------------------------------------------------

app.get('/api/intersections', (req, res) => {
  const states = resolveAllIntersectionStates();
  res.json({
    intersections: states,
    peakHourStatus: getSimulatedPeakHour(),
    priorityLevels: PRIORITY_LEVELS
  });
});

app.post('/api/intersections/:id/override', (req, res) => {
  try {
    const intersectionId = parseInt(req.params.id);
    const { greenSec, redSec, policeId, policeName } = req.body;

    const gSec = parseInt(greenSec) || 60;
    const rSec = parseInt(redSec) || 30;

    if (isNativeSqlite) {
      dbInstance.prepare('UPDATE manual_overrides SET active = 0 WHERE intersection_id = ?').run(intersectionId);
      dbInstance.prepare(`
        INSERT INTO manual_overrides (intersection_id, police_id, police_name, green_sec, red_sec, active)
        VALUES (?, ?, ?, ?, ?, 1)
      `).run(intersectionId, policeId || 1, policeName || 'Officer Control Room', gSec, rSec);
    } else {
      fallbackStore.data.manual_overrides.forEach(m => {
        if (m.intersection_id === intersectionId) m.active = 0;
      });
      fallbackStore.data.manual_overrides.unshift({
        id: Date.now(),
        intersection_id: intersectionId,
        police_id: policeId || 1,
        police_name: policeName || 'Officer Control Room',
        green_sec: gSec,
        red_sec: rSec,
        active: 1,
        created_at: new Date().toISOString()
      });
      fallbackStore.save();
    }

    broadcastStateUpdate();
    res.json({ success: true, message: `Manual Police Override activated for Intersection #${intersectionId}` });
  } catch (err) {
    console.error('Override error:', err);
    res.status(500).json({ error: 'Failed to set manual override' });
  }
});

app.post('/api/intersections/:id/clear-override', (req, res) => {
  try {
    const intersectionId = parseInt(req.params.id);

    if (isNativeSqlite) {
      dbInstance.prepare('UPDATE manual_overrides SET active = 0 WHERE intersection_id = ?').run(intersectionId);
    } else {
      fallbackStore.data.manual_overrides.forEach(m => {
        if (m.intersection_id === intersectionId) m.active = 0;
      });
      fallbackStore.save();
    }

    broadcastStateUpdate();
    res.json({ success: true, message: `Manual Override cleared for Intersection #${intersectionId}` });
  } catch (err) {
    console.error('Clear override error:', err);
    res.status(500).json({ error: 'Failed to clear override' });
  }
});

// ----------------------------------------------------
// ACCIDENT & INCIDENT ENDPOINTS
// ----------------------------------------------------

app.get('/api/incidents', (req, res) => {
  let list = [];
  if (isNativeSqlite) {
    list = dbInstance.prepare(`
      SELECT i.*, int.name as intersection_name 
      FROM incidents i
      LEFT JOIN intersections int ON i.intersection_id = int.id
      ORDER BY i.id DESC
    `).all();
  } else {
    list = fallbackStore.data.incidents.map(inc => {
      const parentInt = fallbackStore.data.intersections.find(x => x.id === inc.intersection_id);
      return { ...inc, intersection_name: parentInt ? parentInt.name : 'Unknown Intersection' };
    });
  }
  res.json(list);
});

app.post('/api/incidents/trigger', (req, res) => {
  try {
    const { intersectionId, severity, notes, lat, lng } = req.body;
    const intId = parseInt(intersectionId);
    
    let intObj = null;
    if (isNativeSqlite) {
      intObj = dbInstance.prepare('SELECT * FROM intersections WHERE id = ?').get(intId);
    } else {
      intObj = fallbackStore.data.intersections.find(i => i.id === intId);
    }

    const incidentLat = lat || (intObj ? intObj.lat : 18.5204);
    const incidentLng = lng || (intObj ? intObj.lng : 73.8567);
    const sev = severity || 'high';
    const noteText = notes || 'Automated acoustic crash sensor & speed drop alert triggered';
    const now = new Date().toISOString();

    let newId = Date.now();
    if (isNativeSqlite) {
      const result = dbInstance.prepare(`
        INSERT INTO incidents (intersection_id, lat, lng, severity, status, notes, reported_at)
        VALUES (?, ?, ?, ?, 'pending', ?, ?)
      `).run(intId, incidentLat, incidentLng, sev, noteText, now);
      newId = result.lastInsertRowid;
    } else {
      const newRecord = {
        id: newId,
        intersection_id: intId,
        lat: incidentLat,
        lng: incidentLng,
        severity: sev,
        status: 'pending',
        notes: noteText,
        reported_at: now
      };
      fallbackStore.data.incidents.unshift(newRecord);
      fallbackStore.save();
    }

    const alertPayload = {
      id: newId,
      intersection_id: intId,
      intersection_name: intObj ? intObj.name : `Intersection #${intId}`,
      severity: sev,
      notes: noteText,
      lat: incidentLat,
      lng: incidentLng,
      reported_at: now,
      status: 'pending'
    };

    io.emit('new_incident_alert', alertPayload);
    broadcastStateUpdate();

    res.json({ success: true, incident: alertPayload, message: 'Accident alert dispatched to Police Control Room' });
  } catch (err) {
    console.error('Trigger incident error:', err);
    res.status(500).json({ error: 'Failed to trigger incident' });
  }
});

app.post('/api/incidents/:id/confirm', (req, res) => {
  try {
    const incidentId = parseInt(req.params.id);
    const { officerName } = req.body;
    const now = new Date().toISOString();

    if (isNativeSqlite) {
      dbInstance.prepare(`
        UPDATE incidents 
        SET status = 'confirmed', confirmed_at = ?, confirmed_by = ?
        WHERE id = ?
      `).run(now, officerName || 'Police Control Room', incidentId);
    } else {
      const idx = fallbackStore.data.incidents.findIndex(i => i.id === incidentId);
      if (idx !== -1) {
        fallbackStore.data.incidents[idx].status = 'confirmed';
        fallbackStore.data.incidents[idx].confirmed_at = now;
        fallbackStore.data.incidents[idx].confirmed_by = officerName || 'Police Control Room';
        fallbackStore.save();
      }
    }

    broadcastStateUpdate();
    res.json({ success: true, message: `Incident #${incidentId} confirmed. Signal overrides applied to nearby intersections.` });
  } catch (err) {
    console.error('Confirm incident error:', err);
    res.status(500).json({ error: 'Failed to confirm incident' });
  }
});

app.post('/api/incidents/:id/dismiss', (req, res) => {
  try {
    const incidentId = parseInt(req.params.id);

    if (isNativeSqlite) {
      dbInstance.prepare("UPDATE incidents SET status = 'dismissed' WHERE id = ?").run(incidentId);
    } else {
      const idx = fallbackStore.data.incidents.findIndex(i => i.id === incidentId);
      if (idx !== -1) {
        fallbackStore.data.incidents[idx].status = 'dismissed';
        fallbackStore.save();
      }
    }

    broadcastStateUpdate();
    res.json({ success: true, message: `Incident #${incidentId} dismissed.` });
  } catch (err) {
    console.error('Dismiss incident error:', err);
    res.status(500).json({ error: 'Failed to dismiss incident' });
  }
});

// ----------------------------------------------------
// CONSTRUCTION MODULE ENDPOINTS
// ----------------------------------------------------

app.get('/api/construction', (req, res) => {
  let list = [];
  if (isNativeSqlite) {
    list = dbInstance.prepare('SELECT * FROM construction_reports ORDER BY id DESC').all();
  } else {
    list = fallbackStore.data.construction_reports;
  }
  res.json(list);
});

app.post('/api/construction/report', (req, res) => {
  try {
    const { locationName, lat, lng, size, startDate, endDate, description, supervisorId } = req.body;
    if (!locationName || !startDate || !endDate) {
      return res.status(400).json({ error: 'Location name, start date and end date are required' });
    }

    const reportLat = parseFloat(lat) || 18.5240;
    const reportLng = parseFloat(lng) || 73.8520;
    const rSize = size || 'small';
    const desc = description || 'Scheduled street & utility construction work';

    if (isNativeSqlite) {
      dbInstance.prepare(`
        INSERT INTO construction_reports (supervisor_id, location_name, lat, lng, size, start_date, end_date, description, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'active')
      `).run(supervisorId || 2, locationName, reportLat, reportLng, rSize, startDate, endDate, desc);
    } else {
      fallbackStore.data.construction_reports.unshift({
        id: Date.now(),
        supervisor_id: supervisorId || 2,
        location_name: locationName,
        lat: reportLat,
        lng: reportLng,
        size: rSize,
        start_date: startDate,
        end_date: endDate,
        description: desc,
        status: 'active',
        created_at: new Date().toISOString()
      });
      fallbackStore.save();
    }

    broadcastStateUpdate();
    res.json({ success: true, message: `Construction work permit recorded for ${locationName}` });
  } catch (err) {
    console.error('Construction report error:', err);
    res.status(500).json({ error: 'Failed to submit construction report' });
  }
});

// ----------------------------------------------------
// SIMULATOR & FAST-FORWARD TIMING ENDPOINTS
// ----------------------------------------------------

app.post('/api/simulation/peak-hour', (req, res) => {
  const { window } = req.body;
  setSimulatedPeakHour(window || 'OFF_PEAK');
  broadcastStateUpdate();
  res.json({ success: true, peakHourStatus: getSimulatedPeakHour() });
});

// ----------------------------------------------------
// ADMIN & AUDIT TRAIL ENDPOINTS
// ----------------------------------------------------

app.get('/api/admin/users', (req, res) => {
  let list = [];
  if (isNativeSqlite) {
    list = dbInstance.prepare('SELECT * FROM users ORDER BY id ASC').all();
  } else {
    list = fallbackStore.data.users;
  }
  res.json(list);
});

app.put('/api/admin/users/:id/role', (req, res) => {
  try {
    const userId = parseInt(req.params.id);
    const { role } = req.body;
    if (!['citizen', 'supervisor', 'police', 'admin'].includes(role)) {
      return res.status(400).json({ error: 'Invalid role' });
    }

    if (isNativeSqlite) {
      dbInstance.prepare('UPDATE users SET role = ? WHERE id = ?').run(role, userId);
    } else {
      const idx = fallbackStore.data.users.findIndex(u => u.id === userId);
      if (idx !== -1) {
        fallbackStore.data.users[idx].role = role;
        fallbackStore.save();
      }
    }

    res.json({ success: true, message: `User #${userId} role updated to ${role}` });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update user role' });
  }
});

app.get('/api/admin/logs', (req, res) => {
  let logs = [];
  if (isNativeSqlite) {
    logs = dbInstance.prepare(`
      SELECT l.*, int.name as intersection_name, int.code as intersection_code
      FROM signal_state_log l
      LEFT JOIN intersections int ON l.intersection_id = int.id
      ORDER BY l.id DESC LIMIT 50
    `).all();
  } else {
    logs = fallbackStore.data.signal_state_log.slice(0, 50).map(l => {
      const parent = fallbackStore.data.intersections.find(x => x.id === l.intersection_id);
      return {
        ...l,
        intersection_name: parent ? parent.name : 'Intersection',
        intersection_code: parent ? parent.code : `INT-${l.intersection_id}`
      };
    });
  }
  res.json(logs);
});

app.get('/api/whatsapp/logs', (req, res) => {
  res.json(whatsappService.getSimulatedLogs());
});

// ----------------------------------------------------
// FRONTEND STATIC FILES & SPA FALLBACK
// ----------------------------------------------------

// Serve built React app from 'dist' directory
app.use(express.static(path.join(__dirname, '../dist')));

// Fallback all non-API routes to index.html for React SPA
app.use((req, res, next) => {
  if (req.path.startsWith('/api') || req.path.startsWith('/socket.io')) {
    return next();
  }
  res.sendFile(path.join(__dirname, '../dist/index.html'));
});

// Cron Scheduler: Background check for peak hour and construction dates every 60 seconds
cron.schedule('* * * * *', () => {
  console.log('[Scheduler] Evaluating periodic traffic signal states & priority machine...');
  broadcastStateUpdate();
});

server.listen(PORT, () => {
  console.log(`\n======================================================`);
  console.log(` FlowGuard Server running on http://localhost:${PORT}`);
  console.log(` WebSocket & Static Web App active on http://localhost:${PORT}`);
  console.log(`======================================================\n`);
});
