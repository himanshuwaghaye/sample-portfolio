const { isNativeSqlite, dbInstance, fallbackStore } = require('./db');

const initialUsers = [
  { id: 1, name: 'Officer Sarah Davis', whatsapp_number: '+15550192831', role: 'police' },
  { id: 2, name: 'Marcus Vance (Site Manager)', whatsapp_number: '+15550192832', role: 'supervisor' },
  { id: 3, name: 'Alex Rivera (Citizen)', whatsapp_number: '+15550192833', role: 'citizen' },
  { id: 4, name: 'Admin Control Center', whatsapp_number: '+15550192834', role: 'admin' }
];

const initialIntersections = [
  { id: 1, name: 'Central Square Junction (Main & 4th)', code: 'INT-001', lat: 18.5204, lng: 73.8567, default_green_sec: 45, default_red_sec: 45 },
  { id: 2, name: 'Tech Park Expressway Crossing', code: 'INT-002', lat: 18.5280, lng: 73.8640, default_green_sec: 50, default_red_sec: 40 },
  { id: 3, name: 'Metro Flyover Circle', code: 'INT-003', lat: 18.5140, lng: 73.8490, default_green_sec: 40, default_red_sec: 50 },
  { id: 4, name: 'Harbor Gateway & 8th Ave', code: 'INT-004', lat: 18.5320, lng: 73.8520, default_green_sec: 45, default_red_sec: 45 },
  { id: 5, name: 'University Boulevard North', code: 'INT-005', lat: 18.5080, lng: 73.8680, default_green_sec: 60, default_red_sec: 30 },
  { id: 6, name: 'Civic Hospital Emergency Route', code: 'INT-006', lat: 18.5240, lng: 73.8420, default_green_sec: 55, default_red_sec: 35 }
];

const initialIncidents = [
  {
    id: 1,
    intersection_id: 1,
    lat: 18.5204,
    lng: 73.8567,
    severity: 'high',
    status: 'pending',
    notes: 'Multi-vehicle collision near Central Square. Speed drop sensor triggered.',
    reported_at: new Date(Date.now() - 15 * 60000).toISOString()
  }
];

const initialConstruction = [
  {
    id: 1,
    supervisor_id: 2,
    location_name: 'Tech Park Flyover Repair Work',
    lat: 18.5280,
    lng: 73.8640,
    size: 'large',
    start_date: new Date(Date.now() - 2 * 86400000).toISOString().split('T')[0],
    end_date: new Date(Date.now() + 5 * 86400000).toISOString().split('T')[0],
    description: 'Elevated lane widening & resurfacing. Left lane closed.',
    status: 'active'
  }
];

function seedDatabase() {
  if (isNativeSqlite) {
    const userCount = dbInstance.prepare('SELECT count(*) as count FROM users').get().count;
    if (userCount === 0) {
      console.log('[Seed] Seeding database with initial FlowGuard dataset...');
      const insertUser = dbInstance.prepare('INSERT INTO users (id, name, whatsapp_number, role) VALUES (?, ?, ?, ?)');
      initialUsers.forEach(u => insertUser.run(u.id, u.name, u.whatsapp_number, u.role));

      const insertInt = dbInstance.prepare('INSERT INTO intersections (id, name, code, lat, lng, default_green_sec, default_red_sec) VALUES (?, ?, ?, ?, ?, ?, ?)');
      initialIntersections.forEach(i => insertInt.run(i.id, i.name, i.code, i.lat, i.lng, i.default_green_sec, i.default_red_sec));

      const insertInc = dbInstance.prepare('INSERT INTO incidents (id, intersection_id, lat, lng, severity, status, notes, reported_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
      initialIncidents.forEach(inc => insertInc.run(inc.id, inc.intersection_id, inc.lat, inc.lng, inc.severity, inc.status, inc.notes, inc.reported_at));

      const insertConst = dbInstance.prepare('INSERT INTO construction_reports (id, supervisor_id, location_name, lat, lng, size, start_date, end_date, description, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
      initialConstruction.forEach(c => insertConst.run(c.id, c.supervisor_id, c.location_name, c.lat, c.lng, c.size, c.start_date, c.end_date, c.description, c.status));
      console.log('[Seed] Native SQLite database seeded successfully.');
    }
  } else {
    if (fallbackStore.data.users.length === 0) {
      console.log('[Seed] Seeding JSON fallback store with initial dataset...');
      fallbackStore.data.users = [...initialUsers];
      fallbackStore.data.intersections = initialIntersections.map(i => ({
        ...i,
        current_state: 'normal',
        current_state_reason: 'Normal Regular Schedule',
        waiting_states: '[]',
        effective_green_sec: i.default_green_sec,
        effective_red_sec: i.default_red_sec
      }));
      fallbackStore.data.incidents = [...initialIncidents];
      fallbackStore.data.construction_reports = [...initialConstruction];
      fallbackStore.save();
      console.log('[Seed] JSON fallback store seeded successfully.');
    }
  }
}

module.exports = { seedDatabase };
