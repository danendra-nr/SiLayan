const fs = require('fs');
const path = require('path');
const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../db');
const config = require('../config');
const { requireAuth } = require('../middleware/auth');
const { uploadDocuments, handleUploadError } = require('../middleware/upload');
const { generateTicketNumber } = require('../services/letterNumber');

const router = express.Router();

function safeUnlink(baseDir, fileName) {
  if (!fileName) return;
  const full = path.join(baseDir, path.basename(fileName));
  if (fs.existsSync(full)) {
    try {
      fs.unlinkSync(full);
    } catch {
      // ignore cleanup error
    }
  }
}

function serializeRequest(row) {
  if (!row) return null;
  let extra = {};
  try {
    extra = row.extra_data ? JSON.parse(row.extra_data) : {};
  } catch {
    extra = {};
  }
  return {
    ...row,
    extra_data: extra,
  };
}

function canAccessRequest(user, requestRow) {
  return (
    user.role === 'admin' ||
    user.role === 'kades' ||
    requestRow.user_id === user.id
  );
}

// GET /api/requests - List current user's requests (FR-06)
router.get('/', requireAuth, (req, res) => {
  const rows = db
    .prepare(
      `SELECT lr.*, lt.code AS letter_type_code, lt.name AS letter_type_name
       FROM letter_requests lr
       JOIN letter_types lt ON lt.id = lr.letter_type_id
       WHERE lr.user_id = ?
       ORDER BY lr.created_at DESC`
    )
    .all(req.user.id);

  res.json({ requests: rows.map(serializeRequest) });
});

// GET /api/requests/:id - Detail of a single request (RBAC protected)
router.get('/:id', requireAuth, (req, res) => {
  const row = db
    .prepare(
      `SELECT lr.*, lt.code AS letter_type_code, lt.name AS letter_type_name,
              lt.description AS letter_type_description,
              u.full_name AS applicant_name, u.nik AS applicant_nik,
              u.no_kk AS applicant_no_kk, u.email AS applicant_email,
              u.phone AS applicant_phone, u.address AS applicant_address,
              u.birth_place AS applicant_birth_place, u.birth_date AS applicant_birth_date,
              u.gender AS applicant_gender, u.religion AS applicant_religion,
              u.occupation AS applicant_occupation,
              v.full_name AS verifier_name,
              a.full_name AS approver_name
       FROM letter_requests lr
       JOIN letter_types lt ON lt.id = lr.letter_type_id
       JOIN users u ON u.id = lr.user_id
       LEFT JOIN users v ON v.id = lr.verified_by
       LEFT JOIN users a ON a.id = lr.approved_by
       WHERE lr.id = ?`
    )
    .get(req.params.id);

  if (!row) {
    return res.status(404).json({ error: 'Pengajuan surat tidak ditemukan.' });
  }
  if (!canAccessRequest(req.user, row)) {
    return res.status(403).json({ error: 'Anda tidak memiliki akses ke pengajuan ini.' });
  }

  res.json({ request: serializeRequest(row) });
});

// POST /api/requests - Submit a new letter request with KTP/KK upload (FR-03, FR-04, FR-05)
router.post('/', requireAuth, (req, res) => {
  uploadDocuments(req, res, (err) => {
    if (err) return handleUploadError(err, req, res, () => {});

    try {
      const { letter_type_id, purpose, extra_data } = req.body || {};
      const ktpFile = req.files?.ktp?.[0];
      const kkFile = req.files?.kk?.[0];

      if (!letter_type_id || !purpose || String(purpose).trim().length < 3) {
        if (ktpFile) safeUnlink(config.uploadDir, ktpFile.filename);
        if (kkFile) safeUnlink(config.uploadDir, kkFile.filename);
        return res.status(400).json({ error: 'Jenis surat dan keperluan wajib diisi.' });
      }

      const letterType = db
        .prepare('SELECT * FROM letter_types WHERE id = ? AND is_active = 1')
        .get(letter_type_id);
      if (!letterType) {
        if (ktpFile) safeUnlink(config.uploadDir, ktpFile.filename);
        if (kkFile) safeUnlink(config.uploadDir, kkFile.filename);
        return res.status(400).json({ error: 'Jenis surat tidak valid atau sudah nonaktif.' });
      }

      if (!ktpFile || !kkFile) {
        if (ktpFile) safeUnlink(config.uploadDir, ktpFile.filename);
        if (kkFile) safeUnlink(config.uploadDir, kkFile.filename);
        return res.status(400).json({ error: 'Dokumen KTP dan KK wajib diunggah.' });
      }

      let parsedExtra = {};
      if (extra_data) {
        try {
          parsedExtra = typeof extra_data === 'string' ? JSON.parse(extra_data) : extra_data;
        } catch {
          parsedExtra = {};
        }
      }

      const id = uuidv4();
      const ticketNumber = generateTicketNumber();

      db.prepare(
        `INSERT INTO letter_requests (
          id, ticket_number, user_id, letter_type_id, purpose, extra_data,
          ktp_file_path, kk_file_path, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'PENDING')`
      ).run(
        id,
        ticketNumber,
        req.user.id,
        letter_type_id,
        String(purpose).trim(),
        JSON.stringify(parsedExtra),
        ktpFile.filename,
        kkFile.filename
      );

      const created = db
        .prepare(
          `SELECT lr.*, lt.code AS letter_type_code, lt.name AS letter_type_name
           FROM letter_requests lr
           JOIN letter_types lt ON lt.id = lr.letter_type_id
           WHERE lr.id = ?`
        )
        .get(id);

      res.status(201).json({
        request: serializeRequest(created),
        message: 'Pengajuan surat berhasil dikirim.',
      });
    } catch (e) {
      console.error('Create request error:', e);
      res.status(500).json({ error: 'Gagal menyimpan pengajuan surat.' });
    }
  });
});

// PUT /api/requests/:id/resubmit - Resubmit a rejected request (FR-06)
router.put('/:id/resubmit', requireAuth, (req, res) => {
  uploadDocuments(req, res, (err) => {
    if (err) return handleUploadError(err, req, res, () => {});

    try {
      const existing = db.prepare('SELECT * FROM letter_requests WHERE id = ?').get(req.params.id);
      const ktpFile = req.files?.ktp?.[0];
      const kkFile = req.files?.kk?.[0];

      if (!existing) {
        if (ktpFile) safeUnlink(config.uploadDir, ktpFile.filename);
        if (kkFile) safeUnlink(config.uploadDir, kkFile.filename);
        return res.status(404).json({ error: 'Pengajuan tidak ditemukan.' });
      }
      if (existing.user_id !== req.user.id) {
        if (ktpFile) safeUnlink(config.uploadDir, ktpFile.filename);
        if (kkFile) safeUnlink(config.uploadDir, kkFile.filename);
        return res.status(403).json({ error: 'Anda tidak dapat mengubah pengajuan milik orang lain.' });
      }
      if (existing.status !== 'REJECTED') {
        if (ktpFile) safeUnlink(config.uploadDir, ktpFile.filename);
        if (kkFile) safeUnlink(config.uploadDir, kkFile.filename);
        return res.status(400).json({ error: 'Hanya pengajuan berstatus DITOLAK yang dapat diajukan ulang.' });
      }

      const { purpose, extra_data } = req.body || {};
      let nextExtra = existing.extra_data;
      if (extra_data !== undefined) {
        try {
          const parsed = typeof extra_data === 'string' ? JSON.parse(extra_data) : extra_data;
          nextExtra = JSON.stringify(parsed);
        } catch {
          nextExtra = existing.extra_data;
        }
      }

      const nextKtp = ktpFile ? ktpFile.filename : existing.ktp_file_path;
      const nextKk = kkFile ? kkFile.filename : existing.kk_file_path;

      if (ktpFile && existing.ktp_file_path) safeUnlink(config.uploadDir, existing.ktp_file_path);
      if (kkFile && existing.kk_file_path) safeUnlink(config.uploadDir, existing.kk_file_path);

      db.prepare(
        `UPDATE letter_requests
         SET purpose = ?, extra_data = ?, ktp_file_path = ?, kk_file_path = ?,
             status = 'PENDING', admin_note = NULL, updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`
      ).run(
        purpose ? String(purpose).trim() : existing.purpose,
        nextExtra,
        nextKtp,
        nextKk,
        existing.id
      );

      const updated = db
        .prepare(
          `SELECT lr.*, lt.code AS letter_type_code, lt.name AS letter_type_name
           FROM letter_requests lr
           JOIN letter_types lt ON lt.id = lr.letter_type_id
           WHERE lr.id = ?`
        )
        .get(existing.id);

      res.json({
        request: serializeRequest(updated),
        message: 'Pengajuan berhasil dikirim ulang untuk diverifikasi.',
      });
    } catch (e) {
      console.error('Resubmit error:', e);
      res.status(500).json({ error: 'Gagal mengajukan ulang surat.' });
    }
  });
});

// GET /api/requests/:id/file/:type (ktp | kk) - Protected file preview (FR-09, NFR security)
router.get('/:id/file/:type', requireAuth, (req, res) => {
  const { id, type } = req.params;
  if (type !== 'ktp' && type !== 'kk') {
    return res.status(400).json({ error: 'Tipe file tidak valid.' });
  }

  const row = db.prepare('SELECT user_id, ktp_file_path, kk_file_path FROM letter_requests WHERE id = ?').get(id);
  if (!row) {
    return res.status(404).json({ error: 'Pengajuan tidak ditemukan.' });
  }
  if (!canAccessRequest(req.user, row)) {
    return res.status(403).json({ error: 'Akses dokumen ditolak.' });
  }

  const fileName = type === 'ktp' ? row.ktp_file_path : row.kk_file_path;
  if (!fileName) {
    return res.status(404).json({ error: 'File dokumen tidak tersedia.' });
  }

  const safePath = path.join(config.uploadDir, path.basename(fileName));
  if (!fs.existsSync(safePath)) {
    return res.status(404).json({ error: 'File tidak ditemukan di server.' });
  }

  res.sendFile(safePath);
});

// GET /api/requests/:id/pdf - Protected PDF download (FR-07)
router.get('/:id/pdf', requireAuth, (req, res) => {
  const row = db
    .prepare(
      `SELECT lr.id, lr.user_id, lr.status, lr.pdf_file_path, lr.letter_number, lt.name AS letter_type_name
       FROM letter_requests lr
       JOIN letter_types lt ON lt.id = lr.letter_type_id
       WHERE lr.id = ?`
    )
    .get(req.params.id);

  if (!row) {
    return res.status(404).json({ error: 'Pengajuan tidak ditemukan.' });
  }
  if (!canAccessRequest(req.user, row)) {
    return res.status(403).json({ error: 'Anda tidak memiliki akses untuk mengunduh surat ini.' });
  }
  if (row.status !== 'COMPLETED' || !row.pdf_file_path) {
    return res.status(400).json({ error: 'Surat PDF belum tersedia karena pengajuan belum selesai.' });
  }

  const safePath = path.join(config.letterDir, path.basename(row.pdf_file_path));
  if (!fs.existsSync(safePath)) {
    return res.status(404).json({ error: 'File PDF tidak ditemukan di server.' });
  }

  const downloadName = `${row.letter_type_name.replace(/[^a-zA-Z0-9]+/g, '_')}_${(row.letter_number || row.id).replace(/[^a-zA-Z0-9]+/g, '-')}.pdf`;
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${downloadName}"`);
  fs.createReadStream(safePath).pipe(res);
});

module.exports = router;
