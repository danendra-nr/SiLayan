'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';

interface VerifyResult {
  valid: boolean;
  status: string;
  message?: string;
  ticket_number?: string;
  letter_type_name?: string;
  village?: {
    name: string;
    district: string;
    regency: string;
    province: string;
  };
  document?: {
    id: string;
    ticket_number: string;
    letter_number: string;
    letter_type_code: string;
    letter_type_name: string;
    applicant_name_masked: string;
    approver_name: string;
    issued_at: string;
    issued_date_label: string;
  };
}

export default function VerifyPage() {
  const params = useParams();
  const id = String(params?.id || '');
  const [result, setResult] = useState<VerifyResult | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    apiFetch<VerifyResult>(`/api/verify/${id}`)
      .then((data) => setResult(data))
      .catch((err) => {
        setResult({
          valid: false,
          status: 'NOT_FOUND',
          message: err.message || 'Dokumen tidak ditemukan dalam sistem.',
        });
      })
      .finally(() => setLoading(false));
  }, [id]);

  return (
    <div className="mx-auto max-w-xl px-4 py-12 sm:py-16">
      <div className="card overflow-hidden">
        <div className="bg-slate-900 px-6 py-5 text-white flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-lg font-bold">Validasi Keaslian Dokumen</h1>
            <p className="text-xs text-slate-300">Verifikasi Resmi Portal SiLayan</p>
          </div>
        </div>

        <div className="p-6 sm:p-8">
          {loading ? (
            <div className="py-12 text-center text-slate-500 flex flex-col items-center gap-3">
              <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
              <p className="text-sm">Memeriksa keaslian dokumen di database desa...</p>
            </div>
          ) : result?.valid && result.document ? (
            <div>
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-center mb-6">
                <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600 mb-2" />
                <span className="inline-block rounded-full bg-emerald-600 px-3 py-1 text-xs font-extrabold tracking-wide text-white uppercase">
                  ASLI / VALID
                </span>
                <p className="mt-2 text-sm text-emerald-900 font-medium">
                  Surat ini terdaftar resmi dan telah ditandatangani secara elektronik oleh{' '}
                  <strong>{result.village?.name || 'Pemerintah Desa'}</strong>.
                </p>
              </div>

              <dl className="divide-y divide-slate-100 text-sm">
                {[
                  { label: 'Nomor Surat', value: result.document.letter_number },
                  { label: 'Jenis Surat', value: result.document.letter_type_name },
                  { label: 'Nama Pemohon', value: result.document.applicant_name_masked },
                  { label: 'Tanggal Terbit', value: result.document.issued_date_label },
                  { label: 'Penandatangan', value: result.document.approver_name },
                  { label: 'Nomor Resi', value: result.document.ticket_number },
                  {
                    label: 'Instansi Penerbit',
                    value: result.village
                      ? `${result.village.name}, ${result.village.district}, ${result.village.regency}`
                      : '-',
                  },
                ].map((row) => (
                  <div key={row.label} className="py-3 flex flex-col sm:flex-row sm:justify-between gap-1">
                    <dt className="text-slate-500">{row.label}</dt>
                    <dd className="font-semibold text-slate-900 sm:text-right">{row.value}</dd>
                  </div>
                ))}
              </dl>

              <p className="mt-5 rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs text-slate-500">
                Demi perlindungan data pribadi warga, sebagian nama pemohon disensor secara otomatis.
              </p>
            </div>
          ) : result?.status === 'NOT_FOUND' ? (
            <div className="py-6 text-center">
              <XCircle className="mx-auto h-14 w-14 text-rose-500 mb-3" />
              <h2 className="text-xl font-extrabold text-slate-900">Dokumen Tidak Ditemukan</h2>
              <p className="mt-2 text-sm text-slate-600">
                {result.message || 'QR Code atau ID surat ini tidak tercatat dalam database resmi kami.'}
              </p>
            </div>
          ) : (
            <div className="py-6 text-center">
              <AlertTriangle className="mx-auto h-14 w-14 text-amber-500 mb-3" />
              <h2 className="text-xl font-extrabold text-slate-900">Belum Diterbitkan Sah</h2>
              <p className="mt-2 text-sm text-slate-600">
                {result?.message || 'Dokumen masih dalam proses verifikasi atau ditolak.'}
              </p>
              {result?.ticket_number && (
                <p className="mt-3 text-xs font-mono text-slate-500">
                  No. Resi: {result.ticket_number} ({result.status})
                </p>
              )}
            </div>
          )}

          <div className="mt-6 pt-5 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 text-slate-500">
              <Building2 className="h-3.5 w-3.5" />
              SiLayan Verification Service
            </span>
            <Link href="/" className="font-semibold text-emerald-700 hover:underline">
              Ke Beranda
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
