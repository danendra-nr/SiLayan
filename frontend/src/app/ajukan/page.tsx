'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  FileUp,
  Loader2,
  Send,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import type { LetterRequest, LetterType } from '@/lib/types';

function AjukanFormContent() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const resubmitId = searchParams.get('resubmit');

  const [letterTypes, setLetterTypes] = useState<LetterType[]>([]);
  const [selectedTypeId, setSelectedTypeId] = useState('');
  const [purpose, setPurpose] = useState('');
  const [extraData, setExtraData] = useState<Record<string, string>>({});
  const [ktpFile, setKtpFile] = useState<File | null>(null);
  const [kkFile, setKkFile] = useState<File | null>(null);
  const [existingReq, setExistingReq] = useState<LetterRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const feedbackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (error) {
      feedbackRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [error]);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace('/login');
    } else if (!authLoading && user && user.role !== 'warga') {
      router.replace('/admin');
    }
  }, [authLoading, user, router]);

  useEffect(() => {
    async function init() {
      try {
        const typesRes = await apiFetch<{ letterTypes: LetterType[] }>('/api/letter-types');
        setLetterTypes(typesRes.letterTypes);

        if (resubmitId) {
          const reqRes = await apiFetch<{ request: LetterRequest }>(`/api/requests/${resubmitId}`);
          setExistingReq(reqRes.request);
          setSelectedTypeId(reqRes.request.letter_type_id);
          setPurpose(reqRes.request.purpose);
          setExtraData(reqRes.request.extra_data || {});
        } else if (typesRes.letterTypes.length > 0) {
          setSelectedTypeId(typesRes.letterTypes[0].id);
        }
      } catch (err: any) {
        setError(err.message || 'Gagal memuat jenis surat.');
      } finally {
        setLoading(false);
      }
    }
    if (user && user.role === 'warga') init();
  }, [user, resubmitId]);

  const selectedType = letterTypes.find((t) => t.id === selectedTypeId);

  const setExtra = (key: string, val: string) =>
    setExtraData((prev) => ({ ...prev, [key]: val }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!resubmitId && (!ktpFile || !kkFile)) {
      setError('Dokumen KTP dan KK wajib diunggah (JPG/PNG/PDF, maks. 2MB).');
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('letter_type_id', selectedTypeId);
      formData.append('purpose', purpose);
      formData.append('extra_data', JSON.stringify(extraData));
      if (ktpFile) formData.append('ktp', ktpFile);
      if (kkFile) formData.append('kk', kkFile);

      if (resubmitId) {
        await apiFetch(`/api/requests/${resubmitId}/resubmit`, {
          method: 'PUT',
          body: formData,
        });
      } else {
        await apiFetch('/api/requests', {
          method: 'POST',
          body: formData,
        });
      }

      router.push('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Gagal mengirim pengajuan surat.');
    } finally {
      setSubmitting(false);
    }
  };

  if (authLoading || loading || !user) {
    return (
      <div className="py-24 flex justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-emerald-600" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-8 sm:py-10">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-emerald-700 mb-4"
      >
        <ArrowLeft className="h-4 w-4" />
        Kembali ke Riwayat Surat
      </Link>

      <div className="card p-6 sm:p-8">
        <h1 className="text-2xl font-extrabold text-slate-900">
          {resubmitId ? 'Ajukan Ulang Permohonan Surat' : 'Formulir Pengajuan Surat'}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Pilih jenis surat, lengkapi keperluan, dan unggah dokumen pendukung (maks. 2MB).
        </p>

        {existingReq?.admin_note && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800">
            <strong>Catatan Admin Sebelumnya:</strong> {existingReq.admin_note}
          </div>
        )}

        <div ref={feedbackRef}>
          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-6">
          {/* Step 1: Letter Type */}
          <div>
            <label className="label-text">1. Pilih Jenis Surat *</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {letterTypes.map((lt) => {
                const selected = lt.id === selectedTypeId;
                return (
                  <button
                    key={lt.id}
                    type="button"
                    disabled={!!resubmitId}
                    onClick={() => {
                      setSelectedTypeId(lt.id);
                      setExtraData({});
                    }}
                    className={`text-left rounded-xl border p-3.5 transition ${
                      selected
                        ? 'border-emerald-500 bg-emerald-50 ring-2 ring-emerald-500/20'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    } disabled:opacity-75`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-emerald-700">Kode {lt.code}</span>
                      {selected && <CheckCircle2 className="h-4 w-4 text-emerald-600" />}
                    </div>
                    <p className="mt-1 text-sm font-bold text-slate-900">{lt.name}</p>
                    <p className="mt-0.5 text-xs text-slate-500 line-clamp-2">{lt.description}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2: Dynamic fields (FR-04) */}
          {selectedType?.code === '503' && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-4">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Detail Usaha (SKU)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label-text">Nama Usaha *</label>
                  <input
                    type="text"
                    required
                    value={extraData.business_name || ''}
                    onChange={(e) => setExtra('business_name', e.target.value)}
                    placeholder="Contoh: Warung Barokah"
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-text">Jenis / Bidang Usaha *</label>
                  <input
                    type="text"
                    required
                    value={extraData.business_type || ''}
                    onChange={(e) => setExtra('business_type', e.target.value)}
                    placeholder="Contoh: Kuliner / Sembako"
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-text">Alamat Usaha</label>
                  <input
                    type="text"
                    value={extraData.business_address || ''}
                    onChange={(e) => setExtra('business_address', e.target.value)}
                    placeholder="Alamat lokasi usaha"
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-text">Berdiri Sejak (Tahun)</label>
                  <input
                    type="text"
                    value={extraData.business_since || ''}
                    onChange={(e) => setExtra('business_since', e.target.value)}
                    placeholder="Contoh: 2021"
                    className="input-field"
                  />
                </div>
              </div>
            </div>
          )}

          {selectedType?.code === '474' && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-4">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Detail Surat Pengantar
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label-text">Jenis Pengantar *</label>
                  <select
                    required
                    value={extraData.sub_type || ''}
                    onChange={(e) => setExtra('sub_type', e.target.value)}
                    className="input-field"
                  >
                    <option value="">-- Pilih Jenis --</option>
                    <option value="Pengantar KTP">Pengantar KTP</option>
                    <option value="Pengantar Kartu Keluarga (KK)">Pengantar Kartu Keluarga (KK)</option>
                    <option value="Pengantar Nikah (N1-N4)">Pengantar Nikah (N1-N4)</option>
                    <option value="Pengantar SKCK / Kepolisian">Pengantar SKCK / Kepolisian</option>
                  </select>
                </div>
                <div>
                  <label className="label-text">Instansi Tujuan</label>
                  <input
                    type="text"
                    value={extraData.destination_agency || ''}
                    onChange={(e) => setExtra('destination_agency', e.target.value)}
                    placeholder="Contoh: Polsek / Disdukcapil / KUA"
                    className="input-field"
                  />
                </div>
              </div>
            </div>
          )}

          {selectedType?.code === '460' && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-4">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Informasi Tambahan SKTM
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label-text">Perkiraan Penghasilan / Bulan</label>
                  <input
                    type="text"
                    value={extraData.monthly_income || ''}
                    onChange={(e) => setExtra('monthly_income', e.target.value)}
                    placeholder="Contoh: Rp 1.200.000"
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-text">Jumlah Tanggungan Keluarga</label>
                  <input
                    type="number"
                    min={0}
                    value={extraData.dependents_count || ''}
                    onChange={(e) => setExtra('dependents_count', e.target.value)}
                    placeholder="Contoh: 3"
                    className="input-field"
                  />
                </div>
              </div>
            </div>
          )}

          {selectedType?.code === '470' && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-4">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Detail Domisili
              </p>
              <div>
                <label className="label-text">Menetap di Alamat Saat Ini Sejak</label>
                <input
                  type="text"
                  value={extraData.domicile_since || ''}
                  onChange={(e) => setExtra('domicile_since', e.target.value)}
                  placeholder="Contoh: Januari 2020"
                  className="input-field"
                />
              </div>
            </div>
          )}

          {/* Purpose */}
          <div>
            <label className="label-text">2. Keperluan / Tujuan Pengajuan *</label>
            <textarea
              rows={3}
              required
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              placeholder="Contoh: Persyaratan pendaftaran beasiswa kuliah / melamar pekerjaan / pengajuan KUR bank"
              className="input-field"
            />
          </div>

          {/* File uploads (FR-05) */}
          <div>
            <label className="label-text">
              3. Unggah Dokumen Pendukung (JPG/PNG/PDF, Maks. 2MB) {resubmitId ? '(Opsional jika tidak diganti)' : '*'}
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="cursor-pointer rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-4 text-center hover:border-emerald-400 transition block">
                <FileUp className="mx-auto h-6 w-6 text-slate-400 mb-1.5" />
                <span className="block text-sm font-semibold text-slate-700">
                  {ktpFile ? ktpFile.name : 'Upload KTP'}
                </span>
                <span className="block text-xs text-slate-500 mt-0.5">
                  {ktpFile ? `${(ktpFile.size / 1024).toFixed(0)} KB` : 'JPG, PNG, atau PDF (maks. 2MB)'}
                </span>
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.pdf"
                  className="sr-only"
                  onChange={(e) => setKtpFile(e.target.files?.[0] || null)}
                />
              </label>

              <label className="cursor-pointer rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-4 text-center hover:border-emerald-400 transition block">
                <FileUp className="mx-auto h-6 w-6 text-slate-400 mb-1.5" />
                <span className="block text-sm font-semibold text-slate-700">
                  {kkFile ? kkFile.name : 'Upload Kartu Keluarga (KK)'}
                </span>
                <span className="block text-xs text-slate-500 mt-0.5">
                  {kkFile ? `${(kkFile.size / 1024).toFixed(0)} KB` : 'JPG, PNG, atau PDF (maks. 2MB)'}
                </span>
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.pdf"
                  className="sr-only"
                  onChange={(e) => setKkFile(e.target.files?.[0] || null)}
                />
              </label>
            </div>
          </div>

          <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            {submitting
              ? 'Mengirim Pengajuan...'
              : resubmitId
                ? 'Kirim Ulang Pengajuan'
                : 'Kirim Pengajuan Surat'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function AjukanPage() {
  return (
    <Suspense
      fallback={
        <div className="py-24 flex justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-emerald-600" />
        </div>
      }
    >
      <AjukanFormContent />
    </Suspense>
  );
}
