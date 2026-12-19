import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

const SERVICES = [
  {
    code: '470',
    title: 'Surat Keterangan Domisili',
    desc: 'Bukti resmi tempat tinggal warga untuk keperluan pekerjaan, bank, maupun pendidikan.',
  },
  {
    code: '474',
    title: 'Surat Pengantar',
    desc: 'Pengantar pembuatan KTP, Kartu Keluarga, Nikah (N1–N4), serta SKCK/Kepolisian.',
  },
  {
    code: '460',
    title: 'Surat Keterangan Tidak Mampu (SKTM)',
    desc: 'Persyaratan beasiswa pendidikan, keringanan biaya kesehatan, dan bantuan sosial.',
  },
  {
    code: '503',
    title: 'Surat Keterangan Usaha (SKU)',
    desc: 'Keterangan kepemilikan usaha warga untuk keperluan permodalan (KUR) dan administrasi dagang.',
  },
];

const STEPS = [
  {
    num: '1',
    title: 'Daftar & Lengkapi Biodata',
    desc: 'Buat akun warga satu kali. NIK, No. KK, dan alamat akan terisi otomatis saat mengurus surat.',
  },
  {
    num: '2',
    title: 'Pilih Surat & Unggah KTP/KK',
    desc: 'Isi keperluan sesuai jenis surat dan lampirkan foto atau scan KTP serta KK (maks. 2MB).',
  },
  {
    num: '3',
    title: 'Verifikasi Perangkat Desa',
    desc: 'Admin desa memeriksa kelengkapan berkas, lalu diteruskan untuk persetujuan Kepala Desa.',
  },
  {
    num: '4',
    title: 'Unduh Surat Resmi (PDF)',
    desc: 'Surat berformat PDF dengan nomor resmi dan kode QR validasi siap diunduh dan dicetak.',
  },
];

export default function LandingPage() {
  const villageName = process.env.NEXT_PUBLIC_VILLAGE_NAME || 'Desa Sukamaju';

  return (
    <div className="bg-[#faf8f4]">
      {/* Hero with compressed WebP village background */}
      <section className="relative overflow-hidden border-b border-stone-200 bg-emerald-950">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/desa-hero.webp"
          alt={`Suasana pagi di ${villageName}`}
          className="absolute inset-0 h-full w-full object-cover object-center opacity-60"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-stone-950/80 via-stone-950/45 to-stone-950/35" />

        <div className="relative mx-auto max-w-5xl px-4 sm:px-6 py-20 sm:py-28">
          <div className="max-w-xl">
            <p className="font-serif italic text-sm sm:text-base text-amber-200/95 tracking-wide">
              Pemerintah {villageName}
            </p>
            <h1 className="mt-2 font-serif text-3xl sm:text-5xl font-bold leading-tight text-white">
              Layanan Surat Desa Secara Daring
            </h1>
            <p className="mt-4 font-serif text-base sm:text-lg leading-relaxed text-stone-100/95">
              Mengurus surat pengantar, domisili, SKTM, dan SKU kini lebih mudah dari rumah.
              Cukup kirim berkas, pantau prosesnya, dan unduh surat resmi yang sah.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-800"
              >
                Ajukan Surat
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center rounded-lg border border-white/50 bg-black/20 px-5 py-3 text-sm font-semibold text-white backdrop-blur-[2px] transition hover:bg-white/15"
              >
                Masuk Akun Warga
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Daftar Layanan */}
      <section className="mx-auto max-w-5xl px-4 sm:px-6 py-14 sm:py-16">
        <div className="border-b border-stone-300 pb-4 mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-stone-900">
              Jenis Layanan Surat
            </h2>
            <p className="mt-1 text-sm text-stone-600">
              Pilih surat keterangan yang tersedia di kantor pelayanan {villageName}.
            </p>
          </div>
          <Link
            href="/ajukan"
            className="text-sm font-semibold text-emerald-800 hover:underline inline-flex items-center gap-1"
          >
            Buka formulir
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="divide-y divide-stone-200 border-t border-b border-stone-200 bg-white rounded-xl px-5 sm:px-7">
          {SERVICES.map((svc) => (
            <div
              key={svc.code}
              className="py-5 flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 sm:gap-6"
            >
              <div className="sm:w-1/3 shrink-0">
                <span className="font-mono text-xs text-emerald-800 font-semibold">
                  Kode {svc.code}
                </span>
                <h3 className="font-serif text-lg font-bold text-stone-900">
                  {svc.title}
                </h3>
              </div>
              <p className="text-sm text-stone-600 leading-relaxed flex-1">
                {svc.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Alur Pelayanan */}
      <section className="border-t border-stone-200 bg-white py-14 sm:py-16">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-stone-900">
            Alur Pengajuan
          </h2>
          <p className="mt-1 text-sm text-stone-600 mb-10">
            Empat tahapan sederhana dari pengajuan hingga surat siap diunduh.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {STEPS.map((s) => (
              <div key={s.num} className="border-t-2 border-emerald-800/80 pt-4">
                <span className="font-serif italic text-2xl font-bold text-emerald-800">
                  {s.num}.
                </span>
                <h3 className="mt-1 font-serif text-base font-bold text-stone-900">
                  {s.title}
                </h3>
                <p className="mt-1.5 text-sm text-stone-600 leading-relaxed">
                  {s.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Jam & Catatan Singkat */}
      <section className="mx-auto max-w-5xl px-4 sm:px-6 py-12">
        <div className="rounded-xl border border-stone-200 bg-[#f4f1ea] px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="font-serif font-bold text-stone-900">
              Butuh bantuan pengajuan surat?
            </p>
            <p className="text-sm text-stone-600 mt-0.5">
              Pengajuan daring dibuka 24 jam. Verifikasi oleh perangkat desa dilakukan pada jam
              kerja (Senin–Jumat, 08.00–15.00 WIB).
            </p>
          </div>
          <Link href="/register" className="btn-primary shrink-0">
            Mulai Sekarang
          </Link>
        </div>
      </section>
    </div>
  );
}
