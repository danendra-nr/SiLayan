'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Download,
  ExternalLink,
  FilePlus2,
  FileText,
  Loader2,
  RefreshCw,
  UserCheck,
} from 'lucide-react';
import { apiFetch, formatDateTime } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { StatusBadge } from '@/components/StatusBadge';
import type { LetterRequest } from '@/lib/types';

export default function WargaDashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [requests, setRequests] = useState<LetterRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace('/login');
    } else if (!authLoading && user && user.role !== 'warga') {
      router.replace('/admin');
    }
  }, [authLoading, user, router]);

  const loadRequests = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiFetch<{ requests: LetterRequest[] }>('/api/requests');
      setRequests(data.requests);
    } catch (err: any) {
      setError(err.message || 'Gagal memuat riwayat pengajuan.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user && user.role === 'warga') {
      loadRequests();
    }
  }, [user]);

  if (authLoading || !user) {
    return (
      <div className="py-24 flex justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-emerald-600" />
      </div>
    );
  }

  const profileIncomplete = !user.nik || !user.no_kk || !user.address;

  const stats = {
    total: requests.length,
    pending: requests.filter((r) => r.status === 'PENDING').length,
    processing: requests.filter((r) => r.status === 'PROCESSING').length,
    completed: requests.filter((r) => r.status === 'COMPLETED').length,
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Halo, {user.full_name}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Pantau status pengajuan surat dan unduh dokumen resmi yang sudah selesai.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={loadRequests} className="btn-secondary py-2 px-3 text-xs">
            <RefreshCw className="h-3.5 w-3.5" />
            Muat Ulang
          </button>
          <Link href="/ajukan" className="btn-primary py-2.5 px-4 text-sm">
            <FilePlus2 className="h-4 w-4" />
            Ajukan Surat Baru
          </Link>
        </div>
      </div>

      {profileIncomplete && (
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-900">
          <div className="flex items-start gap-2.5">
            <UserCheck className="h-5 w-5 shrink-0 mt-0.5 text-amber-600" />
            <div className="text-sm">
              <p className="font-bold">Biodata Anda belum lengkap</p>
              <p className="text-amber-800/90">
                Lengkapi NIK, No. KK, dan alamat di menu Profil agar data otomatis terisi di surat resmi.
              </p>
            </div>
          </div>
          <Link
            href="/profil"
            className="inline-flex shrink-0 items-center justify-center rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700"
          >
            Lengkapi Profil
          </Link>
        </div>
      )}

      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Total Pengajuan', val: stats.total, color: 'text-slate-900' },
          { label: 'Menunggu Verifikasi', val: stats.pending, color: 'text-amber-600' },
          { label: 'Sedang Diproses', val: stats.processing, color: 'text-sky-600' },
          { label: 'Selesai', val: stats.completed, color: 'text-emerald-600' },
        ].map((s) => (
          <div key={s.label} className="card p-4 sm:p-5">
            <p className="text-xs font-medium text-slate-500">{s.label}</p>
            <p className={`mt-1.5 text-2xl sm:text-3xl font-extrabold ${s.color}`}>{s.val}</p>
          </div>
        ))}
      </div>

      {error && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* List */}
      <div className="card overflow-hidden">
        <div className="border-b border-slate-200 px-5 py-4 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">Riwayat Pengajuan Surat</h2>
          <span className="text-xs text-slate-500">{requests.length} pengajuan</span>
        </div>

        {loading ? (
          <div className="py-16 flex justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
          </div>
        ) : requests.length === 0 ? (
          <div className="py-16 px-6 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <FileText className="h-6 w-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900">Belum ada pengajuan surat</h3>
            <p className="mt-1 text-sm text-slate-500">
              Klik tombol di bawah untuk mengajukan surat pertama Anda secara online.
            </p>
            <Link href="/ajukan" className="btn-primary mt-5">
              <FilePlus2 className="h-4 w-4" />
              Ajukan Surat Sekarang
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {requests.map((req) => (
              <div key={req.id} className="p-5 hover:bg-slate-50/70 transition">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                        {req.ticket_number}
                      </span>
                      <StatusBadge status={req.status} />
                    </div>
                    <h3 className="text-base font-bold text-slate-900">
                      {req.letter_type_name}
                    </h3>
                    <p className="text-sm text-slate-600">Keperluan: {req.purpose}</p>
                    <p className="text-xs text-slate-400">
                      Diajukan: {formatDateTime(req.created_at)}
                      {req.letter_number ? ` • No. Surat: ${req.letter_number}` : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {req.status === 'COMPLETED' && (
                      <>
                        <a
                          href={`/api/requests/${req.id}/pdf`}
                          className="btn-primary py-2 px-3.5 text-xs"
                        >
                          <Download className="h-3.5 w-3.5" />
                          Unduh PDF
                        </a>
                        <Link
                          href={`/verify/${req.id}`}
                          className="btn-secondary py-2 px-3 text-xs"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          Cek QR
                        </Link>
                      </>
                    )}
                    {req.status === 'REJECTED' && (
                      <Link
                        href={`/ajukan?resubmit=${req.id}`}
                        className="btn-danger py-2 px-3.5 text-xs"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Ajukan Ulang
                      </Link>
                    )}
                  </div>
                </div>

                {req.status === 'REJECTED' && req.admin_note && (
                  <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800">
                    <strong>Alasan Penolakan:</strong> {req.admin_note}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
