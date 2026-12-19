'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Loader2,
  RefreshCw,
  Search,
} from 'lucide-react';
import { apiFetch, formatDateTime } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { StatusBadge } from '@/components/StatusBadge';
import type { AdminStats, LetterRequest } from '@/lib/types';

const FILTER_TABS = [
  { key: 'ALL', label: 'Semua' },
  { key: 'PENDING', label: 'Menunggu Verifikasi' },
  { key: 'PROCESSING', label: 'Menunggu TTD Kades' },
  { key: 'COMPLETED', label: 'Selesai' },
  { key: 'REJECTED', label: 'Ditolak' },
];

export default function AdminDashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [requests, setRequests] = useState<LetterRequest[]>([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace('/login');
    } else if (!authLoading && user && user.role === 'warga') {
      router.replace('/dashboard');
    }
  }, [authLoading, user, router]);

  useEffect(() => {
    if (user?.role === 'kades') {
      setStatusFilter('PROCESSING');
    }
  }, [user?.role]);

  const loadData = useCallback(async () => {
    if (!user || user.role === 'warga') return;
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams();
      if (statusFilter !== 'ALL') qs.set('status', statusFilter);
      if (search.trim()) qs.set('search', search.trim());

      const [statsRes, reqRes] = await Promise.all([
        apiFetch<{ stats: AdminStats }>('/api/admin/stats'),
        apiFetch<{ requests: LetterRequest[] }>(`/api/admin/requests?${qs.toString()}`),
      ]);
      setStats(statsRes.stats);
      setRequests(reqRes.requests);
    } catch (err: any) {
      setError(err.message || 'Gagal memuat data panel.');
    } finally {
      setLoading(false);
    }
  }, [user, statusFilter, search]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (authLoading || !user || user.role === 'warga') {
    return (
      <div className="py-24 flex justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-emerald-600" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <span className="inline-block rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700 mb-1">
            {user.role === 'kades' ? 'Panel Kepala Desa (Approver)' : 'Panel Admin / Operator Desa'}
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Dashboard Pelayanan Surat
          </h1>
        </div>
        <button onClick={loadData} className="btn-secondary py-2 px-3.5 text-xs self-start sm:self-auto">
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh Data
        </button>
      </div>

      {/* KPI cards (FR-08) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="card p-5">
          <p className="text-xs font-medium text-slate-500">Pengajuan Hari Ini</p>
          <p className="mt-1.5 text-3xl font-extrabold text-slate-900">{stats?.today ?? '-'}</p>
        </div>
        <div className="card p-5">
          <p className="text-xs font-medium text-slate-500">Menunggu Verifikasi</p>
          <p className="mt-1.5 text-3xl font-extrabold text-amber-600">{stats?.pending ?? '-'}</p>
        </div>
        <div className="card p-5">
          <p className="text-xs font-medium text-slate-500">Menunggu TTD Kades</p>
          <p className="mt-1.5 text-3xl font-extrabold text-sky-600">{stats?.processing ?? '-'}</p>
        </div>
        <div className="card p-5">
          <p className="text-xs font-medium text-slate-500">Selesai Bulan Ini</p>
          <p className="mt-1.5 text-3xl font-extrabold text-emerald-600">
            {stats?.completedMonth ?? '-'}
          </p>
        </div>
      </div>

      {error && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Filter & Search */}
      <div className="card overflow-hidden">
        <div className="border-b border-slate-200 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {FILTER_TABS.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setStatusFilter(tab.key)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  statusFilter === tab.key
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama, NIK, atau no. resi..."
              className="input-field pl-9 py-2 text-xs"
            />
          </div>
        </div>

        {loading ? (
          <div className="py-16 flex justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
          </div>
        ) : requests.length === 0 ? (
          <div className="py-16 text-center text-sm text-slate-500">
            Tidak ada pengajuan surat pada filter ini.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Resi / Tanggal</th>
                  <th className="px-5 py-3">Pemohon</th>
                  <th className="px-5 py-3">Jenis Surat</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {requests.map((req) => (
                  <tr key={req.id} className="hover:bg-slate-50/70 transition">
                    <td className="px-5 py-3.5 align-top">
                      <span className="font-mono text-xs font-bold text-slate-800 block">
                        {req.ticket_number}
                      </span>
                      <span className="text-xs text-slate-500">{formatDateTime(req.created_at)}</span>
                    </td>
                    <td className="px-5 py-3.5 align-top">
                      <p className="font-semibold text-slate-900">{req.applicant_name}</p>
                      <p className="text-xs text-slate-500">NIK: {req.applicant_nik || '-'}</p>
                    </td>
                    <td className="px-5 py-3.5 align-top">
                      <p className="font-medium text-slate-900">{req.letter_type_name}</p>
                      {req.letter_number && (
                        <p className="text-xs font-mono text-emerald-700">{req.letter_number}</p>
                      )}
                    </td>
                    <td className="px-5 py-3.5 align-top">
                      <StatusBadge status={req.status} />
                    </td>
                    <td className="px-5 py-3.5 align-top text-right">
                      <Link
                        href={`/admin/pengajuan/${req.id}`}
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 transition"
                      >
                        Tinjau
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
