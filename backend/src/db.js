const Database = require('better-sqlite3');
const config = require('./config');

const db = new Database(config.dbPath);

// Performance and referential integrity pragmas
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'warga' CHECK (role IN ('warga', 'admin', 'kades')),
      nik TEXT UNIQUE,
      no_kk TEXT,
      full_name TEXT NOT NULL,
      phone TEXT,
      address TEXT,
      birth_place TEXT,
      birth_date TEXT,
      gender TEXT CHECK (gender IN ('Laki-laki', 'Perempuan') OR gender IS NULL),
      religion TEXT,
      occupation TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS letter_types (
      id TEXT PRIMARY KEY,
      code TEXT NOT NULL,
      name TEXT NOT NULL,
      description TEXT,
      is_active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS letter_requests (
      id TEXT PRIMARY KEY,
      ticket_number TEXT UNIQUE,
      user_id TEXT NOT NULL,
      letter_type_id TEXT NOT NULL,
      letter_number TEXT,
      purpose TEXT NOT NULL,
      extra_data TEXT DEFAULT '{}',
      ktp_file_path TEXT,
      kk_file_path TEXT,
      status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'PROCESSING', 'REJECTED', 'COMPLETED')),
      admin_note TEXT,
      pdf_file_path TEXT,
      verified_by TEXT,
      approved_by TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (letter_type_id) REFERENCES letter_types(id),
      FOREIGN KEY (verified_by) REFERENCES users(id),
      FOREIGN KEY (approved_by) REFERENCES users(id)
    );

    CREATE INDEX IF NOT EXISTS idx_letter_requests_user ON letter_requests(user_id);
    CREATE INDEX IF NOT EXISTS idx_letter_requests_status ON letter_requests(status);
    CREATE INDEX IF NOT EXISTS idx_letter_requests_created ON letter_requests(created_at);
  `);
}

initSchema();

module.exports = db;
