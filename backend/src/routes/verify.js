const express = require('express');
const db = require('../db');
const config = require('../config');
const { formatTanggalIndo } = require('../services/pdfGenerator');

const router = express.Router();

/**
 * Partially masks applicant full name for privacy (FR-13), e.g.:
 * "Budi Santoso" -> "B*** S******"
 */
function maskName(fullName) {
  if (!fullName) return '***';
  return String(fullName)
    .trim()
    .split(/\s+/)
    .map((word) => {
      if (word.length <= 1) return word;
      if (word.length === 2) return `${word[0]}*`;
      return `${word[0]}${'*'.repeat(Math.min(word.length - 1, 6))}`;
    })
    .join(' ');
}

// GET /api/verify/:id - Public QR validation endpoint (FR-13)
router.get('/:id', (req, res) => {
  const row = db
    .prepare(
      `SELECT lr.id, lr.ticket_number, lr.letter_number, lr.status, lr.purpose,
              lr.created_at, lr.updated_at,
              lt.code AS letter_type_code, lt.name AS letter_type_name,
              u.full_name AS applicant_name,
              a.full_name AS approver_name
       FROM letter_requests lr
       JOIN letter_types lt ON lt.id = lr.letter_type_id
       JOIN users u ON u.id = lr.user_id
       LEFT JOIN users a ON a.id = lr.approved_by
       WHERE lr.id = ?`
    )
    .get(req.params.id);

  if (!row) {
    return res.status(404).json({
      valid: false,
      status: 'NOT_FOUND',
      message: 'Dokumen tidak ditemukan dalam database resmi SiLayan.',
    });
  }

  if (row.status !== 'COMPLETED' || !row.letter_number) {
    return res.json({
      valid: false,
      status: row.status,
      ticket_number: row.ticket_number,
      letter_type_name: row.letter_type_name,
      message: 'Dokumen ini belum diterbitkan secara sah / belum disetujui Kepala Desa.',
    });
  }

  res.json({
    valid: true,
    status: 'VALID',
    village: config.village,
    document: {
      id: row.id,
      ticket_number: row.ticket_number,
      letter_number: row.letter_number,
      letter_type_code: row.letter_type_code,
      letter_type_name: row.letter_type_name,
      applicant_name_masked: maskName(row.applicant_name),
      approver_name: row.approver_name || 'Kepala Desa',
      issued_at: row.updated_at,
      issued_date_label: formatTanggalIndo(row.updated_at),
    },
  });
});

module.exports = router;
