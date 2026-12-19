'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, Save } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/lib/auth';

export default function ProfilPage() {
  const { user, loading: authLoading, refreshUser } = useAuth();
  const router = useRouter();

  const [form, setForm] = useState({
    full_name: '',
    nik: '',
    no_kk: '',
    phone: '',
    address: '',
    birth_place: '',
    birth_date: '',
    gender: '',
    religion: '',
    occupation: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const feedbackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (error || success) {
      feedbackRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [error, success]);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace('/login');
    } else if (user) {
      setForm({
        full_name: user.full_name || '',
        nik: user.nik || '',
        no_kk: user.no_kk || '',
        phone: user.phone || '',
        address: user.address || '',
        birth_place: user.birth_place || '',
        birth_date: user.birth_date || '',
        gender: user.gender || '',
        religion: user.religion || '',
        occupation: user.occupation || '',
      });
    }
  }, [authLoading, user, router]);

  const update = (k: string, v: string) => setForm((prev) => ({ ...prev, [k]: v }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);
    try {
      const res = await apiFetch<{ message: string }>('/api/auth/profile', {
        method: 'PUT',
        body: JSON.stringify(form),
      });
      await refreshUser();
      setSuccess(res.message || 'Profil berhasil disimpan.');
    } catch (err: any) {
      setError(err.message || 'Gagal memperbarui profil.');
    } finally {
      setSaving(false);
    }
  };

  if (authLoading || !user) {
    return (
      <div className="py-24 flex justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-emerald-600" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 sm:px-6 py-8 sm:py-10">
      <div className="card p-6 sm:p-8">
        <h1 className="text-2xl font-extrabold text-slate-900">Profil Biodata Warga</h1>
        <p className="mt-1 text-sm text-slate-500">
          Lengkapi biodata sesuai KTP agar tidak perlu mengetik ulang saat mengajukan surat.
        </p>

        <div ref={feedbackRef}>
          {error && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
          {success && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{success}</span>
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="label-text">Nama Lengkap (Sesuai KTP) *</label>
            <input
              type="text"
              required
              value={form.full_name}
              onChange={(e) => update('full_name', e.target.value)}
              className="input-field"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label-text">NIK (16 digit)</label>
              <input
                type="text"
                maxLength={16}
                value={form.nik}
                onChange={(e) => update('nik', e.target.value.replace(/\D/g, ''))}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">No. KK (16 digit)</label>
              <input
                type="text"
                maxLength={16}
                value={form.no_kk}
                onChange={(e) => update('no_kk', e.target.value.replace(/\D/g, ''))}
                className="input-field"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label-text">Tempat Lahir</label>
              <input
                type="text"
                value={form.birth_place}
                onChange={(e) => update('birth_place', e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Tanggal Lahir</label>
              <input
                type="date"
                value={form.birth_date}
                onChange={(e) => update('birth_date', e.target.value)}
                className="input-field"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="label-text">Jenis Kelamin</label>
              <select
                value={form.gender}
                onChange={(e) => update('gender', e.target.value)}
                className="input-field"
              >
                <option value="">-- Pilih --</option>
                <option value="Laki-laki">Laki-laki</option>
                <option value="Perempuan">Perempuan</option>
              </select>
            </div>
            <div>
              <label className="label-text">Agama</label>
              <select
                value={form.religion}
                onChange={(e) => update('religion', e.target.value)}
                className="input-field"
              >
                <option value="">-- Pilih --</option>
                <option value="Islam">Islam</option>
                <option value="Kristen">Kristen</option>
                <option value="Katolik">Katolik</option>
                <option value="Hindu">Hindu</option>
                <option value="Buddha">Buddha</option>
                <option value="Konghucu">Konghucu</option>
              </select>
            </div>
            <div>
              <label className="label-text">Pekerjaan</label>
              <input
                type="text"
                value={form.occupation}
                onChange={(e) => update('occupation', e.target.value)}
                className="input-field"
              />
            </div>
          </div>

          <div>
            <label className="label-text">No. WhatsApp / HP</label>
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => update('phone', e.target.value)}
              className="input-field"
            />
          </div>

          <div>
            <label className="label-text">Alamat Lengkap (RT/RW/Dusun)</label>
            <textarea
              rows={3}
              value={form.address}
              onChange={(e) => update('address', e.target.value)}
              className="input-field"
            />
          </div>

          <button type="submit" disabled={saving} className="btn-primary w-full py-3">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {saving ? 'Menyimpan...' : 'Simpan Perubahan Biodata'}
          </button>
        </form>
      </div>
    </div>
  );
}
