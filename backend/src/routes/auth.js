const express = require('express');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const db = require('../db');
const { signToken, setAuthCookie, clearAuthCookie, requireAuth } = require('../middleware/auth');

const router = express.Router();

const SAFE_USER_COLS = `
  id, email, role, nik, no_kk, full_name, phone, address,
  birth_place, birth_date, gender, religion, occupation, created_at
`;

// POST /api/auth/register (FR-01)
router.post('/register', async (req, res) => {
  try {
    const {
      email,
      password,
      full_name,
      nik,
      no_kk,
      phone,
      address,
    } = req.body || {};

    if (!email || !password || !full_name) {
      return res.status(400).json({ error: 'Email, password, dan nama lengkap wajib diisi.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    if (String(password).length < 6) {
      return res.status(400).json({ error: 'Password minimal 6 karakter.' });
    }

    const cleanNik = nik ? String(nik).replace(/\D/g, '') : null;
    if (cleanNik && cleanNik.length !== 16) {
      return res.status(400).json({ error: 'NIK harus terdiri dari 16 digit angka.' });
    }

    const cleanKk = no_kk ? String(no_kk).replace(/\D/g, '') : null;
    if (cleanKk && cleanKk.length !== 16) {
      return res.status(400).json({ error: 'No. KK harus terdiri dari 16 digit angka.' });
    }

    const existingEmail = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail);
    if (existingEmail) {
      return res.status(409).json({ error: 'Email sudah terdaftar.' });
    }

    if (cleanNik) {
      const existingNik = db.prepare('SELECT id FROM users WHERE nik = ?').get(cleanNik);
      if (existingNik) {
        return res.status(409).json({ error: 'NIK sudah terdaftar di sistem.' });
      }
    }

    const id = uuidv4();
    const passwordHash = await bcrypt.hash(String(password), 10);

    db.prepare(
      `INSERT INTO users (id, email, password_hash, role, nik, no_kk, full_name, phone, address)
       VALUES (?, ?, ?, 'warga', ?, ?, ?, ?, ?)`
    ).run(
      id,
      normalizedEmail,
      passwordHash,
      cleanNik,
      cleanKk,
      String(full_name).trim(),
      phone ? String(phone).trim() : null,
      address ? String(address).trim() : null
    );

    const user = db.prepare(`SELECT ${SAFE_USER_COLS} FROM users WHERE id = ?`).get(id);
    const token = signToken(user);
    setAuthCookie(res, token);

    res.status(201).json({ user });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Terjadi kesalahan saat registrasi.' });
  }
});

// POST /api/auth/login (FR-01)
// Supports login via Email or NIK
router.post('/login', async (req, res) => {
  try {
    const { identifier, email, password } = req.body || {};
    const loginId = String(identifier || email || '').trim();

    if (!loginId || !password) {
      return res.status(400).json({ error: 'Email/NIK dan password wajib diisi.' });
    }

    const userRow = db
      .prepare('SELECT * FROM users WHERE lower(email) = lower(?) OR nik = ?')
      .get(loginId, loginId);

    if (!userRow) {
      return res.status(401).json({ error: 'Email/NIK atau password tidak sesuai.' });
    }

    const valid = await bcrypt.compare(String(password), userRow.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Email/NIK atau password tidak sesuai.' });
    }

    const token = signToken(userRow);
    setAuthCookie(res, token);

    const user = db.prepare(`SELECT ${SAFE_USER_COLS} FROM users WHERE id = ?`).get(userRow.id);
    res.json({ user });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Terjadi kesalahan saat login.' });
  }
});

// POST /api/auth/logout
router.post('/logout', (_req, res) => {
  clearAuthCookie(res);
  res.json({ message: 'Berhasil logout.' });
});

// GET /api/auth/me
router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

// PUT /api/auth/profile (FR-02)
router.put('/profile', requireAuth, (req, res) => {
  try {
    const {
      nik,
      no_kk,
      full_name,
      phone,
      address,
      birth_place,
      birth_date,
      gender,
      religion,
      occupation,
    } = req.body || {};

    if (!full_name || String(full_name).trim().length < 2) {
      return res.status(400).json({ error: 'Nama lengkap wajib diisi.' });
    }

    const cleanNik = nik ? String(nik).replace(/\D/g, '') : null;
    if (cleanNik && cleanNik.length !== 16) {
      return res.status(400).json({ error: 'NIK harus terdiri dari 16 digit angka.' });
    }

    const cleanKk = no_kk ? String(no_kk).replace(/\D/g, '') : null;
    if (cleanKk && cleanKk.length !== 16) {
      return res.status(400).json({ error: 'No. KK harus terdiri dari 16 digit angka.' });
    }

    if (cleanNik) {
      const conflict = db
        .prepare('SELECT id FROM users WHERE nik = ? AND id != ?')
        .get(cleanNik, req.user.id);
      if (conflict) {
        return res.status(409).json({ error: 'NIK tersebut sudah digunakan oleh akun lain.' });
      }
    }

    const validGender = gender === 'Laki-laki' || gender === 'Perempuan' ? gender : null;

    db.prepare(
      `UPDATE users
       SET nik = ?, no_kk = ?, full_name = ?, phone = ?, address = ?,
           birth_place = ?, birth_date = ?, gender = ?, religion = ?, occupation = ?
       WHERE id = ?`
    ).run(
      cleanNik,
      cleanKk,
      String(full_name).trim(),
      phone ? String(phone).trim() : null,
      address ? String(address).trim() : null,
      birth_place ? String(birth_place).trim() : null,
      birth_date ? String(birth_date).trim() : null,
      validGender,
      religion ? String(religion).trim() : null,
      occupation ? String(occupation).trim() : null,
      req.user.id
    );

    const updated = db.prepare(`SELECT ${SAFE_USER_COLS} FROM users WHERE id = ?`).get(req.user.id);
    res.json({ user: updated, message: 'Profil biodata berhasil diperbarui.' });
  } catch (err) {
    console.error('Profile update error:', err);
    res.status(500).json({ error: 'Gagal memperbarui profil.' });
  }
});

module.exports = router;
