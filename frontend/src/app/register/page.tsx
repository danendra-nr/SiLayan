'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { AlertCircle, Eye, EyeOff, Loader2, UserPlus } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/lib/auth';

export default function RegisterPage() {
  const router = useRouter();
  const { refreshUser } = useAuth();
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    nik: '',
    no_kk: '',
    phone: '',
    address: '',
    password: '',
    confirm_password: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const feedbackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (error) {
      feedbackRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [error]);

  const update = (key: string, value: string) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (form.password.length < 6) {
      setError('Password minimal 6 karakter.');
      return;
    }

    if (form.password !== form.confirm_password) {
      setError('Konfirmasi password tidak sama dengan password.');
      return;
    }

    setSubmitting(true);
    try {
      const { confirm_password: _confirm, ...payload } = form;
      await apiFetch('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      await refreshUser();
      router.push('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Gagal mendaftar.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg px-4 py-10 sm:py-14">
      <div className="card p-6 sm:p-8">
        <div className="text-center mb-6">
          <h1 className="font-serif text-2xl font-bold text-stone-900">Registrasi Akun Warga</h1>
          <p className="mt-1 text-sm text-stone-500">
            Daftarkan diri Anda untuk mengajukan surat desa secara online
          </p>
        </div>

        <div ref={feedbackRef}>
          {error && (
            <div className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label-text">Nama Lengkap (Sesuai KTP) *</label>
            <input
              type="text"
              required
              value={form.full_name}
              onChange={(e) => update('full_name', e.target.value)}
              placeholder="Contoh: Siti Aminah"
              className="input-field"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label-text">Email *</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => update('email', e.target.value)}
                placeholder="nama@email.com"
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">No. HP / WhatsApp</label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => update('phone', e.target.value)}
                placeholder="0812xxxxxxxx"
                className="input-field"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label-text">NIK (16 digit)</label>
              <input
                type="text"
                maxLength={16}
                value={form.nik}
                onChange={(e) => update('nik', e.target.value.replace(/\D/g, ''))}
                placeholder="3273xxxxxxxxxxxx"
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
                placeholder="3273xxxxxxxxxxxx"
                className="input-field"
              />
            </div>
          </div>

          <div>
            <label className="label-text">Alamat Lengkap (RT/RW/Dusun)</label>
            <textarea
              rows={2}
              value={form.address}
              onChange={(e) => update('address', e.target.value)}
              placeholder="Kp. Harapan RT 01/RW 02"
              className="input-field"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label-text">Password * (min. 6 karakter)</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={form.password}
                  onChange={(e) => update('password', e.target.value)}
                  placeholder="Buat password"
                  className="input-field pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-500 hover:text-slate-800 transition"
                  aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="label-text">Konfirmasi Password *</label>
              <div className="relative">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={form.confirm_password}
                  onChange={(e) => update('confirm_password', e.target.value)}
                  placeholder="Ulangi password"
                  className="input-field pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((v) => !v)}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-500 hover:text-slate-800 transition"
                  aria-label={showConfirmPassword ? 'Sembunyikan konfirmasi password' : 'Tampilkan konfirmasi password'}
                >
                  {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
          </div>

          <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
            {submitting ? 'Mendaftarkan...' : 'Daftar Akun Warga'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-stone-600">
          Sudah memiliki akun?{' '}
          <Link href="/login" className="font-semibold text-emerald-800 hover:underline">
            Masuk di sini
          </Link>
        </p>
      </div>
    </div>
  );
}
