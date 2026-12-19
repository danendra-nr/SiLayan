const fs = require('fs');
const path = require('path');
const PDFDocument = require('pdfkit');
const QRCode = require('qrcode');
const config = require('../config');

const BULAN_INDO = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

function formatTanggalIndo(input) {
  const d = input ? new Date(input) : new Date();
  if (Number.isNaN(d.getTime())) return '-';
  return `${d.getDate()} ${BULAN_INDO[d.getMonth()]} ${d.getFullYear()}`;
}

/**
 * Generates an official Indonesian village certificate PDF with embedded QR Code (FR-12).
 * Returns the relative filename stored inside config.letterDir.
 */
async function generateLetterPdf({ request, user, letterType, approver }) {
  const fileName = `surat-${request.id}.pdf`;
  const filePath = path.join(config.letterDir, fileName);
  const verifyUrl = `${config.frontendUrl}/verify/${request.id}`;

  const qrBuffer = await QRCode.toBuffer(verifyUrl, {
    type: 'png',
    width: 140,
    margin: 1,
    color: {
      dark: '#0f172a',
      light: '#ffffff',
    },
  });

  let extra = {};
  try {
    extra = request.extra_data ? JSON.parse(request.extra_data) : {};
  } catch {
    extra = {};
  }

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margins: { top: 50, bottom: 50, left: 60, right: 60 },
      info: {
        Title: `${letterType.name} - ${request.letter_number}`,
        Author: `Pemerintah ${config.village.name}`,
      },
    });

    const stream = fs.createWriteStream(filePath);
    doc.pipe(stream);

    const pageWidth = doc.page.width;
    const leftMargin = doc.page.margins.left;
    const rightMargin = pageWidth - doc.page.margins.right;
    const contentWidth = rightMargin - leftMargin;

    // --- KOP SURAT ---
    doc
      .font('Helvetica-Bold')
      .fontSize(12)
      .fillColor('#0f172a')
      .text(`PEMERINTAH ${config.village.regency.toUpperCase()}`, leftMargin, 48, {
        width: contentWidth,
        align: 'center',
      });
    doc
      .fontSize(12)
      .text(config.village.district.toUpperCase(), { width: contentWidth, align: 'center' });
    doc
      .fontSize(16)
      .text(`KANTOR KEPALA ${config.village.name.toUpperCase()}`, {
        width: contentWidth,
        align: 'center',
      });
    doc
      .font('Helvetica')
      .fontSize(9.5)
      .fillColor('#334155')
      .text(`${config.village.address} | ${config.village.province}`, {
        width: contentWidth,
        align: 'center',
      });

    // Double divider line
    const lineY = doc.y + 10;
    doc
      .lineWidth(2)
      .strokeColor('#0f172a')
      .moveTo(leftMargin, lineY)
      .lineTo(rightMargin, lineY)
      .stroke();
    doc
      .lineWidth(0.75)
      .moveTo(leftMargin, lineY + 3.5)
      .lineTo(rightMargin, lineY + 3.5)
      .stroke();

    // --- JUDUL SURAT ---
    doc.y = lineY + 26;
    doc
      .font('Helvetica-Bold')
      .fontSize(13.5)
      .fillColor('#0f172a')
      .text(letterType.name.toUpperCase(), leftMargin, doc.y, {
        width: contentWidth,
        align: 'center',
        underline: true,
      });

    doc
      .font('Helvetica')
      .fontSize(10.5)
      .fillColor('#1e293b')
      .text(`Nomor: ${request.letter_number}`, {
        width: contentWidth,
        align: 'center',
      });

    doc.moveDown(1.5);

    // --- PEMBUKA ---
    doc
      .font('Helvetica')
      .fontSize(10.5)
      .fillColor('#0f172a')
      .text(
        `Yang bertanda tangan di bawah ini Kepala ${config.village.name}, ${config.village.district}, ${config.village.regency}, Provinsi ${config.village.province}, dengan ini menerangkan bahwa:`,
        leftMargin,
        doc.y,
        { width: contentWidth, align: 'justify', lineGap: 4 }
      );

    doc.moveDown(1);

    // --- DATA PEMOHON ---
    const labelX = leftMargin + 16;
    const colonX = leftMargin + 165;
    const valueX = leftMargin + 178;
    const valueWidth = rightMargin - valueX;

    function addField(label, value) {
      const y = doc.y;
      doc.font('Helvetica').fontSize(10.5).fillColor('#0f172a').text(label, labelX, y, { width: 145 });
      doc.text(':', colonX, y, { width: 10 });
      doc.font('Helvetica-Bold').text(value || '-', valueX, y, { width: valueWidth });
      doc.moveDown(0.35);
    }

    const ttl = [user.birth_place, user.birth_date ? formatTanggalIndo(user.birth_date) : '']
      .filter(Boolean)
      .join(', ');

    addField('Nama Lengkap', user.full_name);
    addField('NIK', user.nik || '-');
    addField('No. Kartu Keluarga', user.no_kk || '-');
    addField('Tempat / Tgl. Lahir', ttl || '-');
    addField('Jenis Kelamin', user.gender || '-');
    addField('Agama', user.religion || '-');
    addField('Pekerjaan', user.occupation || '-');
    addField('Alamat', user.address || '-');

    // --- DATA TAMBAHAN DINAMIS ---
    if (extra && Object.keys(extra).length > 0) {
      doc.moveDown(0.8);
      doc
        .font('Helvetica')
        .fontSize(10.5)
        .fillColor('#0f172a')
        .text('Dengan rincian keterangan tambahan sebagai berikut:', leftMargin, doc.y, {
          width: contentWidth,
          lineGap: 3,
        });
      doc.moveDown(0.5);

      const extraLabels = {
        sub_type: 'Jenis Pengantar',
        destination_agency: 'Instansi Tujuan',
        business_name: 'Nama Usaha',
        business_type: 'Bidang / Jenis Usaha',
        business_address: 'Alamat Usaha',
        business_since: 'Mulai Usaha Sejak',
        domicile_since: 'Menetap Sejak',
        monthly_income: 'Perkiraan Penghasilan',
        dependents_count: 'Jumlah Tanggungan',
        notes: 'Keterangan Tambahan',
      };

      for (const [key, val] of Object.entries(extra)) {
        if (val !== undefined && val !== null && String(val).trim() !== '') {
          const prettyLabel = extraLabels[key] || key.replace(/_/g, ' ');
          addField(prettyLabel, String(val));
        }
      }
    }

    doc.moveDown(0.9);

    // --- KEPERLUAN & PENUTUP ---
    doc
      .font('Helvetica')
      .fontSize(10.5)
      .fillColor('#0f172a')
      .text(
        `Surat keterangan ini diberikan kepada yang bersangkutan untuk keperluan: ${request.purpose}.`,
        leftMargin,
        doc.y,
        { width: contentWidth, align: 'justify', lineGap: 4 }
      );

    doc.moveDown(0.8);
    doc.text(
      'Demikian surat keterangan ini dibuat dengan sebenar-benarnya agar dapat dipergunakan sebagaimana mestinya.',
      leftMargin,
      doc.y,
      { width: contentWidth, align: 'justify', lineGap: 4 }
    );

    // --- TANDA TANGAN & QR CODE ---
    const sigTop = Math.max(doc.y + 36, 540);
    const issuedDate = formatTanggalIndo(request.updated_at || new Date());

    // Left side: QR verification box
    doc
      .roundedRect(leftMargin, sigTop, 118, 128, 6)
      .lineWidth(0.75)
      .strokeColor('#cbd5e1')
      .stroke();

    doc.image(qrBuffer, leftMargin + 13, sigTop + 8, { width: 92, height: 92 });
    doc
      .font('Helvetica-Bold')
      .fontSize(7.5)
      .fillColor('#0f172a')
      .text('PINDAI UNTUK VALIDASI', leftMargin + 4, sigTop + 103, {
        width: 110,
        align: 'center',
      });
    doc
      .font('Helvetica')
      .fontSize(6.5)
      .fillColor('#64748b')
      .text('Ditandatangani Elektronik', leftMargin + 4, sigTop + 113, {
        width: 110,
        align: 'center',
      });

    // Right side: Kepala Desa signature block
    const sigBlockX = rightMargin - 210;
    doc
      .font('Helvetica')
      .fontSize(10.5)
      .fillColor('#0f172a')
      .text(`${config.village.name}, ${issuedDate}`, sigBlockX, sigTop + 4, {
        width: 210,
        align: 'center',
      });
    doc
      .font('Helvetica-Bold')
      .text(`Kepala ${config.village.name}`, sigBlockX, sigTop + 20, {
        width: 210,
        align: 'center',
      });

    doc
      .font('Helvetica-Oblique')
      .fontSize(8.5)
      .fillColor('#475569')
      .text('[ Tanda Tangan Elektronik Sah ]', sigBlockX, sigTop + 62, {
        width: 210,
        align: 'center',
      });

    doc
      .font('Helvetica-Bold')
      .fontSize(10.5)
      .fillColor('#0f172a')
      .text(approver?.full_name || 'Kepala Desa', sigBlockX, sigTop + 98, {
        width: 210,
        align: 'center',
        underline: true,
      });

    // Footer note
    doc
      .font('Helvetica')
      .fontSize(7.5)
      .fillColor('#64748b')
      .text(
        `Dokumen ini diterbitkan secara resmi melalui Portal SiLayan (${config.village.name}). Verifikasi keaslian di: ${verifyUrl}`,
        leftMargin,
        doc.page.height - 62,
        { width: contentWidth, align: 'center' }
      );

    doc.end();

    stream.on('finish', () => resolve(fileName));
    stream.on('error', (err) => reject(err));
  });
}

module.exports = {
  generateLetterPdf,
  formatTanggalIndo,
};
