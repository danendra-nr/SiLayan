const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') });

const ROOT_DIR = path.resolve(__dirname, '..');

function resolvePath(p, fallback) {
  const target = p || fallback;
  return path.isAbsolute(target) ? target : path.resolve(ROOT_DIR, target);
}

const config = {
  port: Number(process.env.PORT) || 4000,
  nodeEnv: process.env.NODE_ENV || 'development',
  jwtSecret: process.env.JWT_SECRET || 'silayan_fallback_secret_change_me',
  cookieName: 'silayan_token',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',
  dbPath: resolvePath(process.env.DB_PATH, './data/desa.sqlite'),
  uploadDir: resolvePath(process.env.UPLOAD_DIR, './storage/uploads'),
  letterDir: resolvePath(process.env.LETTER_DIR, './storage/letters'),
  village: {
    name: process.env.VILLAGE_NAME || 'Desa Sukamaju',
    district: process.env.VILLAGE_DISTRICT || 'Kecamatan Cidadap',
    regency: process.env.VILLAGE_REGENCY || 'Kabupaten Bandung',
    province: process.env.VILLAGE_PROVINCE || 'Jawa Barat',
    address: process.env.VILLAGE_ADDRESS || 'Jl. Raya Sukamaju No. 01, Kode Pos 40141',
    code: process.env.VILLAGE_CODE || 'DS',
  },
};

[path.dirname(config.dbPath), config.uploadDir, config.letterDir].forEach((dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

module.exports = config;
