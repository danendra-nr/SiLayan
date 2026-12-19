const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../db');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

// GET /api/letter-types (public or authenticated)
router.get('/', (req, res) => {
  const showAll = req.query.all === '1';
  const rows = showAll
    ? db.prepare('SELECT * FROM letter_types ORDER BY code ASC').all()
    : db.prepare('SELECT * FROM letter_types WHERE is_active = 1 ORDER BY code ASC').all();
  res.json({ letterTypes: rows });
});

// POST /api/letter-types (Admin only)
router.post('/', requireAuth, requireRole('admin'), (req, res) => {
  const { code, name, description, is_active = 1 } = req.body || {};
  if (!code || !name) {
    return res.status(400).json({ error: 'Kode klasifikasi dan nama surat wajib diisi.' });
  }
  const id = uuidv4();
  db.prepare(
    `INSERT INTO letter_types (id, code, name, description, is_active)
     VALUES (?, ?, ?, ?, ?)`
  ).run(id, String(code).trim(), String(name).trim(), description ? String(description).trim() : '', is_active ? 1 : 0);

  const created = db.prepare('SELECT * FROM letter_types WHERE id = ?').get(id);
  res.status(201).json({ letterType: created });
});

// PUT /api/letter-types/:id (Admin only)
router.put('/:id', requireAuth, requireRole('admin'), (req, res) => {
  const existing = db.prepare('SELECT * FROM letter_types WHERE id = ?').get(req.params.id);
  if (!existing) {
    return res.status(404).json({ error: 'Jenis surat tidak ditemukan.' });
  }
  const { code, name, description, is_active } = req.body || {};
  db.prepare(
    `UPDATE letter_types
     SET code = ?, name = ?, description = ?, is_active = ?
     WHERE id = ?`
  ).run(
    code !== undefined ? String(code).trim() : existing.code,
    name !== undefined ? String(name).trim() : existing.name,
    description !== undefined ? String(description).trim() : existing.description,
    is_active !== undefined ? (is_active ? 1 : 0) : existing.is_active,
    req.params.id
  );

  const updated = db.prepare('SELECT * FROM letter_types WHERE id = ?').get(req.params.id);
  res.json({ letterType: updated });
});

// DELETE /api/letter-types/:id (Admin only)
router.delete('/:id', requireAuth, requireRole('admin'), (req, res) => {
  const existing = db.prepare('SELECT * FROM letter_types WHERE id = ?').get(req.params.id);
  if (!existing) {
    return res.status(404).json({ error: 'Jenis surat tidak ditemukan.' });
  }

  const usedCount = db
    .prepare('SELECT COUNT(*) as c FROM letter_requests WHERE letter_type_id = ?')
    .get(req.params.id).c;

  if (usedCount > 0) {
    return res.status(409).json({
      error: `Jenis surat ini tidak dapat dihapus karena sudah digunakan pada ${usedCount} pengajuan. Nonaktifkan saja jika tidak dipakai lagi.`,
    });
  }

  db.prepare('DELETE FROM letter_types WHERE id = ?').run(req.params.id);
  res.json({ message: 'Jenis surat berhasil dihapus.' });
});

module.exports = router;
