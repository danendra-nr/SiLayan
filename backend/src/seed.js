const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const db = require('./db');

async function seed() {
  console.log('Menjalankan seeder database SiLayan...');

  const usersToSeed = [
    {
      email: 'admin@desa.id',
      password: 'password123',
      role: 'admin',
      nik: '3273010101900001',
      no_kk: '3273010101100001',
      full_name: 'Rina Marlina, S.AP',
      phone: '081234567890',
      address: 'Jl. Raya Sukamaju No. 01, RT 01/RW 01',
      birth_place: 'Bandung',
      birth_date: '1990-04-12',
      gender: 'Perempuan',
      religion: 'Islam',
      occupation: 'Kasi Pelayanan Desa',
    },
    {
      email: 'kades@desa.id',
      password: 'password123',
      role: 'kades',
      nik: '3273010101750002',
      no_kk: '3273010101100002',
      full_name: 'H. Ahmad Suryana, S.Sos',
      phone: '081234567891',
      address: 'Dusun Sukamaju RT 02/RW 01',
      birth_place: 'Bandung',
      birth_date: '1975-08-17',
      gender: 'Laki-laki',
      religion: 'Islam',
      occupation: 'Kepala Desa',
    },
    {
      email: 'warga@desa.id',
      password: 'password123',
      role: 'warga',
      nik: '3273011505960003',
      no_kk: '3273010101150003',
      full_name: 'Budi Santoso',
      phone: '085712345678',
      address: 'Kp. Harapan Baru RT 03/RW 02, Desa Sukamaju',
      birth_place: 'Bandung',
      birth_date: '1996-05-15',
      gender: 'Laki-laki',
      religion: 'Islam',
      occupation: 'Wiraswasta',
    },
  ];

  const insertUser = db.prepare(`
    INSERT OR IGNORE INTO users (
      id, email, password_hash, role, nik, no_kk, full_name, phone, address,
      birth_place, birth_date, gender, religion, occupation
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const u of usersToSeed) {
    const hash = await bcrypt.hash(u.password, 10);
    insertUser.run(
      uuidv4(),
      u.email,
      hash,
      u.role,
      u.nik,
      u.no_kk,
      u.full_name,
      u.phone,
      u.address,
      u.birth_place,
      u.birth_date,
      u.gender,
      u.religion,
      u.occupation
    );
  }

  // Seed letter types per FR-03
  const letterTypes = [
    {
      code: '470',
      name: 'Surat Keterangan Domisili',
      description: 'Menerangkan tempat tinggal/domisili warga secara sah di wilayah desa. Siapkan scan KTP dan KK.',
    },
    {
      code: '474',
      name: 'Surat Pengantar',
      description: 'Surat pengantar untuk keperluan pembuatan KTP, KK, Nikah, SKCK/Kepolisian, dan administrasi instansi lainnya.',
    },
    {
      code: '460',
      name: 'Surat Keterangan Tidak Mampu (SKTM)',
      description: 'Digunakan untuk pengajuan beasiswa pendidikan, keringanan biaya kesehatan (BPJS/Jamkesda), atau bantuan sosial.',
    },
    {
      code: '503',
      name: 'Surat Keterangan Usaha (SKU)',
      description: 'Menerangkan keberadaan usaha milik warga untuk keperluan perbankan (KUR), izin usaha, atau administrasi dagang.',
    },
  ];

  const existingTypeStmt = db.prepare('SELECT id FROM letter_types WHERE code = ?');
  const insertTypeStmt = db.prepare(
    `INSERT INTO letter_types (id, code, name, description, is_active) VALUES (?, ?, ?, ?, 1)`
  );

  for (const lt of letterTypes) {
    if (!existingTypeStmt.get(lt.code)) {
      insertTypeStmt.run(uuidv4(), lt.code, lt.name, lt.description);
    }
  }

  console.log('Seeder selesai.');
  console.log('Akun Demo:');
  console.log('  - Admin : admin@desa.id / password123');
  console.log('  - Kades : kades@desa.id / password123');
  console.log('  - Warga : warga@desa.id / password123');
}

seed().catch((err) => {
  console.error('Seeder gagal:', err);
  process.exit(1);
});
