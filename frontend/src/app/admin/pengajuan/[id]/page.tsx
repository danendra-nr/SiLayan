'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Download,
  ExternalLink,
  FileSignature,
  Loader2,
  XCircle,
} from 'lucide-react';
import { apiFetch, formatDateTime } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { StatusBadge } from '@/components/StatusBadge';
import { ProtectedDocPreview } from '@/components/ProtectedDocPreview';
import type { LetterRequest } from '@/lib/types';

const EXTRA_LABELS: Record<string, string> = {
  sub_type: 'Jenis Pengantar',
  destination_agency: 'Instansi Tujuan',
  business_name: 'Nama Usaha',
  business_type: 'Jenis Usaha',
  business_address: 'Alamat Usaha',
  business_since: 'Berdiri Sejak',
  domicile_since: 'Menetap Sejak',
  monthly_income: 'Perkiraan Penghasilan',
  dependents_count: 'Jumlah Tanggungan',
};

export default function AdminRequestDetailPage() {
  const { user, loading: authLoading } = useAuth();
  const params = useParams();
  const router = useRouter();
  const id = String(params?.id || '');

  const [reqData, setReqData] = useState<LetterRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [note, setNote] = useState('');
  const [processing, setProcessing] = useState(false);
  const feedbackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (error || success) {
      feedbackRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [error, success]);

  useEffect(() => {
    if (!authLoading && !user) router.replace('/login');
    else if (!authLoading && user && user.role === 'warga') router.replace('/dashboard');
  }, [authLoading, user, router]);

  const loadDetail = useCallback(async () => {
    if (!id || !user || user.role === 'warga') return;
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch<{ request: LetterRequest }>(`/api/requests/${id}`);
      setReqData(res.request);
      setNote(res.request.admin_note || '');
    } catch (err: any) {
      setError(err.message || 'Gagal memuat detail pengajuan.');
    } finally {
      setLoading(false);
    }
  }, [id, user]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const runAction = async (endpoint: string, body?: object) => {
    setError('');
    setSuccess('');
    setProcessing(true);
    try {
      const res = await apiFetch<{ message: string }>(endpoint, {
        method: 'POST',
        body: JSON.stringify(body || {}),
      });
      setSuccess(res.message);
      await loadDetail();
    } catch (err: any) {
      setError(err.message || 'Tindakan gagal.');
    } finally {
      setProcessing(false);
    }
  };

  if (authLoading || loading || !user) {
    return (
      <div className="py-24 flex justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-emerald-600" />
      </div>
    );
  }

  if (!reqData) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center">
        <p className="text-rose-600 font-semibold">{error || 'Pengajuan tidak ditemukan.'}</p>
        <Link href="/admin" className="btn-secondary mt-4">
          Kembali
        </Link>
      </div>
    );
  }

  const extraEntries = Object.entries(reqData.extra_data || {}).filter(
    ([, val]) => val !== null && val !== undefined && String(val).trim() !== ''
  );

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-10">
      <Link
        href="/admin"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-emerald-700 mb-4"
      >
        <ArrowLeft className="h-4 w-4" />
        Kembali ke Daftar Pengajuan
      </Link>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="font-mono text-xs font-bold bg-slate-200 text-slate-800 px-2.5 py-0.5 rounded-md">
              {reqData.ticket_number}
            </span>
            <StatusBadge status={reqData.status} />
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            {reqData.letter_type_name}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Diajukan: {formatDateTime(reqData.created_at)}
            {reqData.letter_number ? ` • Nomor Surat: ${reqData.letter_number}` : ''}
          </p>
        </div>

        {reqData.status === 'COMPLETED' && (
          <div className="flex items-center gap-2">
            <a href={`/api/requests/${reqData.id}/pdf`} className="btn-primary py-2 px-4 text-xs">
              <Download className="h-4 w-4" />
              Unduh PDF Resmi
            </a>
            <Link href={`/verify/${reqData.id}`} className="btn-secondary py-2 px-3.5 text-xs">
              <ExternalLink className="h-4 w-4" />
              Halaman QR
            </Link>
          </div>
        )}
      </div>

      <div ref={feedbackRef}>
        {error && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {success && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{success}</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Applicant data + Document viewer */}
        <div className="lg:col-span-2 space-y-6">
          <div className="card p-6">
            <h2 className="text-base font-bold text-slate-900 mb-4">Data Pemohon</h2>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-sm">
              {[
                { label: 'Nama Lengkap', val: reqData.applicant_name },
                { label: 'NIK', val: reqData.applicant_nik },
                { label: 'No. KK', val: reqData.applicant_no_kk },
                { label: 'No. HP / WA', val: reqData.applicant_phone },
                {
                  label: 'Tempat / Tgl Lahir',
                  val: [reqData.applicant_birth_place, reqData.applicant_birth_date]
                    .filter(Boolean)
                    .join(', '),
                },
                { label: 'Jenis Kelamin', val: reqData.applicant_gender },
                { label: 'Agama', val: reqData.applicant_religion },
                { label: 'Pekerjaan', val: reqData.applicant_occupation },
                { label: 'Alamat', val: reqData.applicant_address },
              ].map((item) => (
                <div key={item.label}>
                  <dt className="text-xs text-slate-500">{item.label}</dt>
                  <dd className="font-semibold text-slate-900">{item.val || '-'}</dd>
                </div>
              ))}
            </dl>

            <div className="mt-5 pt-4 border-t border-slate-100">
              <p className="text-xs text-slate-500">Keperluan Pengajuan</p>
              <p className="mt-0.5 text-sm font-semibold text-slate-900">{reqData.purpose}</p>
            </div>

            {extraEntries.length > 0 && (
              <div className="mt-4 pt-4 border-t border-slate-100">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Keterangan Tambahan
                </p>
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                  {extraEntries.map(([k, v]) => (
                    <div key={k}>
                      <dt className="text-xs text-slate-500">
                        {EXTRA_LABELS[k] || k.replace(/_/g, ' ')}
                      </dt>
                      <dd className="font-semibold text-slate-900">{String(v)}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
          </div>

          {/* Protected Document Previews (FR-09) */}
          <div className="card p-6">
            <h2 className="text-base font-bold text-slate-900 mb-4">
              Dokumen Pendukung (Protected Preview)
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <ProtectedDocPreview
                requestId={reqData.id}
                docType="ktp"
                label="Scan / Foto KTP"
                fileName={reqData.ktp_file_path}
              />
              <ProtectedDocPreview
                requestId={reqData.id}
                docType="kk"
                label="Scan / Foto KK"
                fileName={reqData.kk_file_path}
              />
            </div>
          </div>
        </div>

        {/* Right: Action panel */}
        <div className="space-y-6">
          <div className="card p-6 sticky top-24">
            <h2 className="text-base font-bold text-slate-900 mb-3">
              Tindakan {user.role === 'kades' ? 'Kepala Desa' : 'Verifikator Admin'}
            </h2>

            {reqData.status === 'COMPLETED' ? (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
                <p className="font-bold">Surat Telah Diterbitkan</p>
                <p className="mt-1 text-xs">
                  Nomor Surat: <strong className="font-mono">{reqData.letter_number}</strong>
                </p>
                {reqData.approver_name && (
                  <p className="mt-0.5 text-xs">Disetujui oleh: {reqData.approver_name}</p>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="label-text">Catatan / Alasan Penolakan</label>
                  <textarea
                    rows={3}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Wajib diisi jika menolak pengajuan (misal: Foto KTP buram, mohon unggah ulang)."
                    className="input-field"
                  />
                </div>

                {/* Admin verify button */}
                {user.role === 'admin' && reqData.status === 'PENDING' && (
                  <button
                    disabled={processing}
                    onClick={() =>
                      runAction(`/api/admin/requests/${reqData.id}/verify`, { admin_note: note })
                    }
                    className="btn-primary w-full py-2.5"
                  >
                    {processing ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4" />
                    )}
                    Terima & Lanjutkan ke Kades
                  </button>
                )}

                {/* Kades approve button */}
                {user.role === 'kades' && reqData.status === 'PROCESSING' && (
                  <button
                    disabled={processing}
                    onClick={() => runAction(`/api/admin/requests/${reqData.id}/approve`)}
                    className="btn-primary w-full py-2.5"
                  >
                    {processing ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <FileSignature className="h-4 w-4" />
                    )}
                    Setujui & Terbitkan PDF + QR
                  </button>
                )}

                {/* Reject button */}
                {(reqData.status === 'PENDING' || reqData.status === 'PROCESSING') && (
                  <button
                    disabled={processing}
                    onClick={() =>
                      runAction(`/api/admin/requests/${reqData.id}/reject`, { admin_note: note })
                    }
                    className="btn-danger w-full py-2.5"
                  >
                    <XCircle className="h-4 w-4" />
                    Tolak Pengajuan
                  </button>
                )}

                {user.role === 'kades' && reqData.status === 'PENDING' && (
                  <p className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-800">
                    Menunggu verifikasi berkas oleh Admin Desa terlebih dahulu sebelum dapat
                    disetujui & ditandatangani.
                  </p>
                )}

                {user.role === 'admin' && reqData.status === 'PROCESSING' && (
                  <p className="rounded-xl bg-sky-50 border border-sky-200 p-3 text-xs text-sky-800">
                    Berkas sudah diteruskan dan sedang menunggu persetujuan akhir / TTE Kepala Desa.
                  </p>
                )}
              </div>
            )}

            {reqData.verifier_name && (
              <div className="mt-5 pt-4 border-t border-slate-100 text-xs text-slate-500 space-y-1">
                <p>Diverifikasi oleh: <strong className="text-slate-700">{reqData.verifier_name}</strong></p>
                {reqData.approver_name && (
                  <p>Disetujui oleh: <strong className="text-slate-700">{reqData.approver_name}</strong></p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
