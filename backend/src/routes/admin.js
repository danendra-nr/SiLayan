const express = require('express');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const db = require('../db');
const { requireAuth, requireRole } = require('../middleware/auth');
const { generateLetterNumber } = require('../services/letterNumber');
const { generateLetterPdf } = require('../services/pdfGenerator');

const router = express.Router();

// All admin routes require admin or kades role
router.use(requireAuth, requireRole('admin', 'kades'));

function serializeRequest(row) {
  let extra = {};
  try {
    extra = row.extra_data ? JSON.parse(row.extra_data) : {};
  } catch {
    extra = {};
  }
  return { ...row, extra_data: extra };
}

// GET /api/admin/stats - Dashboard summary (FR-08)
router.get('/stats', (_req, res) => {
  const todayCount = db
    .prepare(`SELECT COUNT(*) as c FROM letter_requests WHERE date(created_at) = date('now', 'localtime')`)
    .get().c;
  const pendingCount = db
    .prepare(`SELECT COUNT(*) as c FROM letter_requests WHERE status = 'PENDING'`)
    .get().c;
  const processingCount = db
    .prepare(`SELECT COUNT(*) as c FROM letter_requests WHERE status = 'PROCESSING'`)
    .get().c;
  const rejectedCount = db
    .prepare(`SELECT COUNT(*) as c FROM letter_requests WHERE status = 'REJECTED'`)
    .get().c;
  const completedMonthCount = db
    .prepare(
      `SELECT COUNT(*) as c FROM letter_requests
       WHERE status = 'COMPLETED'
         AND strftime('%Y-%m', updated_at) = strftime('%Y-%m', 'now', 'localtime')`
    )
    .get().c;
  const totalWarga = db
    .prepare(`SELECT COUNT(*) as c FROM users WHERE role = 'warga'`)
    .get().c;

  const byType = db
    .prepare(
      `SELECT lt.name, lt.code, COUNT(lr.id) as total
       FROM letter_types lt
       LEFT JOIN letter_requests lr ON lr.letter_type_id = lt.id
       GROUP BY lt.id
       ORDER BY total DESC`
    )
    .all();

  res.json({
    stats: {
      today: todayCount,
      pending: pendingCount,
      processing: processingCount,
      rejected: rejectedCount,
      completedMonth: completedMonthCount,
      totalWarga,
      byType,
    },
  });
});

// GET /api/admin/requests - List all requests with optional status/search filter
router.get('/requests', (req, res) => {
  const { status, search } = req.query;
  const conditions = [];
  const params = [];

  if (status && ['PENDING', 'PROCESSING', 'REJECTED', 'COMPLETED'].includes(status)) {
    conditions.push('lr.status = ?');
    params.push(status);
  }

  if (search && String(search).trim() !== '') {
    const q = `%${String(search).trim()}%`;
    conditions.push(
      '(u.full_name LIKE ? OR u.nik LIKE ? OR lr.ticket_number LIKE ? OR lr.letter_number LIKE ? OR lt.name LIKE ?)'
    );
    params.push(q, q, q, q, q);
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const rows = db
    .prepare(
      `SELECT lr.*, lt.code AS letter_type_code, lt.name AS letter_type_name,
              u.full_name AS applicant_name, u.nik AS applicant_nik, u.phone AS applicant_phone
       FROM letter_requests lr
       JOIN letter_types lt ON lt.id = lr.letter_type_id
       JOIN users u ON u.id = lr.user_id
       ${whereClause}
       ORDER BY
         CASE lr.status
           WHEN 'PENDING' THEN 1
           WHEN 'PROCESSING' THEN 2
           WHEN 'REJECTED' THEN 3
           ELSE 4
         END,
         lr.created_at DESC`
    )
    .all(...params);

  res.json({ requests: rows.map(serializeRequest) });
});

// POST /api/admin/requests/:id/verify - Admin accepts & forwards to Kades (FR-10)
router.post('/requests/:id/verify', requireRole('admin'), (req, res) => {
  const row = db
    .prepare(
      `SELECT lr.*, lt.code AS letter_type_code
       FROM letter_requests lr
       JOIN letter_types lt ON lt.id = lr.letter_type_id
       WHERE lr.id = ?`
    )
    .get(req.params.id);

  if (!row) {
    return res.status(404).json({ error: 'Pengajuan surat tidak ditemukan.' });
  }
  if (row.status !== 'PENDING') {
    return res.status(400).json({ error: 'Hanya pengajuan berstatus PENDING yang dapat diverifikasi.' });
  }

  const note = req.body?.admin_note ? String(req.body.admin_note).trim() : null;

  db.prepare(
    `UPDATE letter_requests
     SET status = 'PROCESSING', verified_by = ?, admin_note = ?, updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`
  ).run(req.user.id, note, row.id);

  const updated = db.prepare('SELECT * FROM letter_requests WHERE id = ?').get(row.id);
  res.json({
    request: serializeRequest(updated),
    message: 'Berkas terverifikasi dan diteruskan ke Kepala Desa untuk persetujuan akhir.',
  });
});

// POST /api/admin/requests/:id/reject - Admin or Kades rejects with reason (FR-10)
router.post('/requests/:id/reject', requireRole('admin', 'kades'), (req, res) => {
  const row = db.prepare('SELECT * FROM letter_requests WHERE id = ?').get(req.params.id);
  if (!row) {
    return res.status(404).json({ error: 'Pengajuan surat tidak ditemukan.' });
  }
  if (row.status === 'COMPLETED') {
    return res.status(400).json({ error: 'Surat yang sudah selesai tidak dapat ditolak.' });
  }

  const reason = req.body?.admin_note ? String(req.body.admin_note).trim() : '';
  if (reason.length < 5) {
    return res.status(400).json({ error: 'Alasan penolakan wajib diisi (minimal 5 karakter).' });
  }

  db.prepare(
    `UPDATE letter_requests
     SET status = 'REJECTED', admin_note = ?, verified_by = COALESCE(verified_by, ?), updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`
  ).run(reason, req.user.id, row.id);

  const updated = db.prepare('SELECT * FROM letter_requests WHERE id = ?').get(row.id);
  res.json({
    request: serializeRequest(updated),
    message: 'Pengajuan surat ditolak dan catatan telah dikirim ke warga.',
  });
});

// POST /api/admin/requests/:id/approve - Kades approves, auto-numbers & generates PDF + QR (FR-11, FR-12)
router.post('/requests/:id/approve', requireRole('kades'), async (req, res) => {
  try {
    const row = db.prepare('SELECT * FROM letter_requests WHERE id = ?').get(req.params.id);
    if (!row) {
      return res.status(404).json({ error: 'Pengajuan surat tidak ditemukan.' });
    }
    if (row.status !== 'PROCESSING') {
      return res.status(400).json({
        error: 'Hanya pengajuan yang telah diverifikasi Admin (PROCESSING) yang dapat disetujui.',
      });
    }

    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(row.user_id);
    const letterType = db.prepare('SELECT * FROM letter_types WHERE id = ?').get(row.letter_type_id);
    const letterNumber = row.letter_number || generateLetterNumber(letterType.code);

    const requestForPdf = {
      ...row,
      letter_number: letterNumber,
      updated_at: new Date().toISOString(),
    };

    const pdfFileName = await generateLetterPdf({
      request: requestForPdf,
      user,
      letterType,
      approver: req.user,
    });

    db.prepare(
      `UPDATE letter_requests
       SET status = 'COMPLETED', letter_number = ?, pdf_file_path = ?,
           approved_by = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`
    ).run(letterNumber, pdfFileName, req.user.id, row.id);

    const updated = db.prepare('SELECT * FROM letter_requests WHERE id = ?').get(row.id);
    res.json({
      request: serializeRequest(updated),
      message: `Surat berhasil disetujui dengan nomor ${letterNumber} dan PDF ber-QR telah diterbitkan.`,
    });
  } catch (err) {
    console.error('Approve error:', err);
    res.status(500).json({ error: 'Gagal menerbitkan surat PDF.' });
  }
});

// GET /api/admin/users - Master data warga
router.get('/users', requireRole('admin', 'kades'), (req, res) => {
  const { search } = req.query;
  const params = [];
  let where = `WHERE role = 'warga'`;
  if (search && String(search).trim() !== '') {
    where += ' AND (full_name LIKE ? OR nik LIKE ? OR email LIKE ?)';
    const q = `%${String(search).trim()}%`;
    params.push(q, q, q);
  }

  const users = db
    .prepare(
      `SELECT id, email, role, nik, no_kk, full_name, phone, address,
              birth_place, birth_date, gender, religion, occupation, created_at,
              (SELECT COUNT(*) FROM letter_requests lr WHERE lr.user_id = users.id) AS total_requests
       FROM users
       ${where}
       ORDER BY created_at DESC`
    )
    .all(...params);

  res.json({ users });
});

// POST /api/admin/users - Create citizen account (Admin only)
router.post('/users', requireRole('admin'), async (req, res) => {
  try {
    const {
      email,
      password,
      full_name,
      nik,
      no_kk,
      phone,
      address,
      birth_place,
      birth_date,
      gender,
      religion,
      occupation,
    } = req.body || {};

    if (!email || !full_name || !password) {
      return res.status(400).json({ error: 'Nama lengkap, email, dan password wajib diisi.' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ error: 'Password minimal 6 karakter.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const cleanNik = nik ? String(nik).replace(/\D/g, '') : null;
    const cleanKk = no_kk ? String(no_kk).replace(/\D/g, '') : null;

    if (cleanNik && cleanNik.length !== 16) {
      return res.status(400).json({ error: 'NIK harus terdiri dari 16 digit angka.' });
    }
    if (cleanKk && cleanKk.length !== 16) {
      return res.status(400).json({ error: 'No. KK harus terdiri dari 16 digit angka.' });
    }

    if (db.prepare('SELECT id FROM users WHERE lower(email) = ?').get(normalizedEmail)) {
      return res.status(409).json({ error: 'Email sudah terdaftar.' });
    }
    if (cleanNik && db.prepare('SELECT id FROM users WHERE nik = ?').get(cleanNik)) {
      return res.status(409).json({ error: 'NIK sudah terdaftar.' });
    }

    const id = uuidv4();
    const passwordHash = await bcrypt.hash(String(password), 10);
    const validGender = gender === 'Laki-laki' || gender === 'Perempuan' ? gender : null;

    db.prepare(
      `INSERT INTO users (
        id, email, password_hash, role, nik, no_kk, full_name, phone, address,
        birth_place, birth_date, gender, religion, occupation
      ) VALUES (?, ?, ?, 'warga', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      normalizedEmail,
      passwordHash,
      cleanNik,
      cleanKk,
      String(full_name).trim(),
      phone ? String(phone).trim() : null,
      address ? String(address).trim() : null,
      birth_place ? String(birth_place).trim() : null,
      birth_date ? String(birth_date).trim() : null,
      validGender,
      religion ? String(religion).trim() : null,
      occupation ? String(occupation).trim() : null
    );

    const created = db
      .prepare(
        `SELECT id, email, role, nik, no_kk, full_name, phone, address,
                birth_place, birth_date, gender, religion, occupation, created_at,
                0 AS total_requests
         FROM users WHERE id = ?`
      )
      .get(id);

    res.status(201).json({ user: created, message: 'Data warga berhasil ditambahkan.' });
  } catch (err) {
    console.error('Admin create user error:', err);
    res.status(500).json({ error: 'Gagal menambahkan data warga.' });
  }
});

// PUT /api/admin/users/:id - Update citizen account (Admin only)
router.put('/users/:id', requireRole('admin'), async (req, res) => {
  try {
    const existing = db.prepare(`SELECT * FROM users WHERE id = ? AND role = 'warga'`).get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Data warga tidak ditemukan.' });
    }

    const {
      email,
      password,
      full_name,
      nik,
      no_kk,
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

    const normalizedEmail = email ? String(email).trim().toLowerCase() : existing.email;
    const cleanNik = nik !== undefined ? (nik ? String(nik).replace(/\D/g, '') : null) : existing.nik;
    const cleanKk = no_kk !== undefined ? (no_kk ? String(no_kk).replace(/\D/g, '') : null) : existing.no_kk;

    if (cleanNik && cleanNik.length !== 16) {
      return res.status(400).json({ error: 'NIK harus terdiri dari 16 digit angka.' });
    }
    if (cleanKk && cleanKk.length !== 16) {
      return res.status(400).json({ error: 'No. KK harus terdiri dari 16 digit angka.' });
    }

    if (
      db.prepare('SELECT id FROM users WHERE lower(email) = ? AND id != ?').get(normalizedEmail, existing.id)
    ) {
      return res.status(409).json({ error: 'Email tersebut sudah digunakan akun lain.' });
    }
    if (
      cleanNik &&
      db.prepare('SELECT id FROM users WHERE nik = ? AND id != ?').get(cleanNik, existing.id)
    ) {
      return res.status(409).json({ error: 'NIK tersebut sudah digunakan akun lain.' });
    }

    let nextPasswordHash = existing.password_hash;
    if (password && String(password).trim() !== '') {
      if (String(password).length < 6) {
        return res.status(400).json({ error: 'Password baru minimal 6 karakter.' });
      }
      nextPasswordHash = await bcrypt.hash(String(password), 10);
    }

    const validGender = gender === 'Laki-laki' || gender === 'Perempuan' ? gender : null;

    db.prepare(
      `UPDATE users
       SET email = ?, password_hash = ?, nik = ?, no_kk = ?, full_name = ?,
           phone = ?, address = ?, birth_place = ?, birth_date = ?,
           gender = ?, religion = ?, occupation = ?
       WHERE id = ?`
    ).run(
      normalizedEmail,
      nextPasswordHash,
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
      existing.id
    );

    const updated = db
      .prepare(
        `SELECT id, email, role, nik, no_kk, full_name, phone, address,
                birth_place, birth_date, gender, religion, occupation, created_at,
                (SELECT COUNT(*) FROM letter_requests lr WHERE lr.user_id = users.id) AS total_requests
         FROM users WHERE id = ?`
      )
      .get(existing.id);

    res.json({ user: updated, message: 'Data warga berhasil diperbarui.' });
  } catch (err) {
    console.error('Admin update user error:', err);
    res.status(500).json({ error: 'Gagal memperbarui data warga.' });
  }
});

// DELETE /api/admin/users/:id - Delete citizen account (Admin only)
router.delete('/users/:id', requireRole('admin'), (req, res) => {
  const existing = db.prepare(`SELECT id, full_name FROM users WHERE id = ? AND role = 'warga'`).get(req.params.id);
  if (!existing) {
    return res.status(404).json({ error: 'Data warga tidak ditemukan.' });
  }

  db.prepare('DELETE FROM users WHERE id = ?').run(existing.id);
  res.json({ message: `Akun warga "${existing.full_name}" berhasil dihapus.` });
});

module.exports = router;
