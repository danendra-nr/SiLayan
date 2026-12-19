const db = require('../db');
const config = require('../config');

const ROMAN_MONTHS = [
  'I', 'II', 'III', 'IV', 'V', 'VI',
  'VII', 'VIII', 'IX', 'X', 'XI', 'XII',
];

/**
 * Generates an automatic village letter number (FR-11), e.g.:
 * 470/012/DS/XII/2026
 */
function generateLetterNumber(letterCode, date = new Date()) {
  const year = date.getFullYear();
  const monthRoman = ROMAN_MONTHS[date.getMonth()];
  const row = db
    .prepare(
      `SELECT COUNT(*) as total
       FROM letter_requests
       WHERE letter_number IS NOT NULL
         AND strftime('%Y', updated_at) = ?`
    )
    .get(String(year));

  const nextSeq = String((row?.total || 0) + 1).padStart(3, '0');
  return `${letterCode}/${nextSeq}/${config.village.code}/${monthRoman}/${year}`;
}

/**
 * Generates a short human-readable tracking ticket, e.g. SL-20261219-0042
 */
function generateTicketNumber(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const rand = String(Math.floor(1000 + Math.random() * 9000));
  return `SL-${y}${m}${d}-${rand}`;
}

module.exports = {
  generateLetterNumber,
  generateTicketNumber,
};
