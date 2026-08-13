const path = require('path');
const fs = require('fs');

// Hybrid Database Engine: Uses better-sqlite3 if available, or lightweight JSON-backed SQL-like store for 100% reliability
let dbInstance = null;
let isNativeSqlite = false;

try {
  const Database = require('better-sqlite3');
  const dbPath = path.join(__dirname, 'flowguard.db');
  dbInstance = new Database(dbPath);
  dbInstance.pragma('journal_mode = WAL');
  isNativeSqlite = true;
  console.log('[Database] Connected to SQLite via better-sqlite3');
} catch (err) {
  console.log('[Database] Native SQLite module fallback activated:', err.message);
}

// In-Memory / File-backed Fallback DB implementation if native compilation is delayed
class SimpleStore {
  constructor() {
    this.filePath = path.join(__dirname, 'flowguard_store.json');
    this.data = {
      users: [],
      otp_requests: [],
      intersections: [],
      incidents: [],
      construction_reports: [],
      manual_overrides: [],
      signal_state_log: [],
      peak_hour_configs: []
    };
    this.load();
  }

  load() {
    if (fs.existsSync(this.filePath)) {
      try {
        const raw = fs.readFileSync(this.filePath, 'utf8');
        this.data = JSON.parse(raw);
      } catch (e) {
        console.error('[Database] Failed to read JSON store, starting fresh', e);
      }
    }
  }

  save() {
    try {
      fs.writeFileSync(this.filePath, JSON.stringify(this.data, null, 2));
    } catch (e) {
      console.error('[Database] Failed to write JSON store', e);
    }
  }
}

const fallbackStore = isNativeSqlite ? null : new SimpleStore();

function initDb() {
  if (isNativeSqlite) {
    dbInstance.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        whatsapp_number TEXT UNIQUE NOT NULL,
        role TEXT NOT NULL DEFAULT 'citizen',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS otp_requests (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        whatsapp_number TEXT NOT NULL,
        otp_code TEXT NOT NULL,
        expires_at DATETIME NOT NULL,
        verified INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS intersections (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        code TEXT UNIQUE NOT NULL,
        lat REAL NOT NULL,
        lng REAL NOT NULL,
        default_green_sec INTEGER DEFAULT 45,
        default_red_sec INTEGER DEFAULT 45,
        current_state TEXT DEFAULT 'normal',
        current_state_reason TEXT DEFAULT 'Normal Schedule',
        waiting_states TEXT DEFAULT '[]',
        effective_green_sec INTEGER DEFAULT 45,
        effective_red_sec INTEGER DEFAULT 45,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS incidents (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        intersection_id INTEGER NOT NULL,
        lat REAL NOT NULL,
        lng REAL NOT NULL,
        severity TEXT NOT NULL DEFAULT 'medium',
        status TEXT NOT NULL DEFAULT 'pending',
        notes TEXT,
        reported_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        confirmed_at DATETIME,
        confirmed_by TEXT,
        FOREIGN KEY(intersection_id) REFERENCES intersections(id)
      );

      CREATE TABLE IF NOT EXISTS construction_reports (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        supervisor_id INTEGER,
        location_name TEXT NOT NULL,
        lat REAL NOT NULL,
        lng REAL NOT NULL,
        size TEXT NOT NULL DEFAULT 'small',
        start_date TEXT NOT NULL,
        end_date TEXT NOT NULL,
        description TEXT,
        status TEXT NOT NULL DEFAULT 'active',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS manual_overrides (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        intersection_id INTEGER NOT NULL,
        police_id INTEGER,
        police_name TEXT,
        green_sec INTEGER NOT NULL,
        red_sec INTEGER NOT NULL,
        active INTEGER DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS signal_state_log (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        intersection_id INTEGER NOT NULL,
        state TEXT NOT NULL,
        reason TEXT NOT NULL,
        priority_level INTEGER NOT NULL,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS peak_hour_configs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        start_time TEXT NOT NULL,
        end_time TEXT NOT NULL,
        active INTEGER DEFAULT 1
      );
    `);
  }
}

initDb();

module.exports = {
  isNativeSqlite,
  dbInstance,
  fallbackStore
};
