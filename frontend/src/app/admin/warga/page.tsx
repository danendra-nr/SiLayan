'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Pencil,
  Plus,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import type { User } from '@/lib/types';

const EMPTY_FORM = {
  full_name: '',
  email: '',
  password: '',
  nik: '',
  no_kk: '',
  phone: '',
  address: '',
  birth_place: '',
  birth_date: '',
  gender: '',
  religion: '',
  occupation: '',
};

export default function AdminWargaPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [users, setUsers] = useState<User[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState('');

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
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

  const load = useCallback(async () => {
    if (!user || user.role === 'warga') return;
    setLoading(true);
    try {
      const qs = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
      const res = await apiFetch<{ users: User[] }>(`/api/admin/users${qs}`);
      setUsers(res.users);
    } finally {
      setLoading(false);
    }
  }, [user, search]);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditingUser(null);
    setForm(EMPTY_FORM);
    setShowPassword(false);
    setModalError('');
    setModalOpen(true);
  };

  const openEdit = (u: User) => {
    setEditingUser(u);
    setForm({
      full_name: u.full_name || '',
      email: u.email || '',
      password: '',
      nik: u.nik || '',
      no_kk: u.no_kk || '',
      phone: u.phone || '',
      address: u.address || '',
      birth_place: u.birth_place || '',
      birth_date: u.birth_date || '',
      gender: u.gender || '',
      religion: u.religion || '',
      occupation: u.occupation || '',
    });
    setShowPassword(false);
    setModalError('');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError('');
    setError('');
    setSuccess('');

    if (!editingUser && form.password.length < 6) {
      setModalError('Password wajib diisi minimal 6 karakter.');
      return;
    }
    if (editingUser && form.password && form.password.length < 6) {
      setModalError('Password baru minimal 6 karakter.');
      return;
    }

    setSaving(true);
    try {
      if (editingUser) {
        const res = await apiFetch<{ message: string }>(`/api/admin/users/${editingUser.id}`, {
          method: 'PUT',
          body: JSON.stringify(form),
        });
        setSuccess(res.message || 'Data warga berhasil diperbarui.');
      } else {
        const res = await apiFetch<{ message: string }>('/api/admin/users', {
          method: 'POST',
          body: JSON.stringify(form),
        });
        setSuccess(res.message || 'Data warga berhasil ditambahkan.');
      }
      setModalOpen(false);
      await load();
    } catch (err: any) {
      setModalError(err.message || 'Gagal menyimpan data warga.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (u: User) => {
    const confirmMsg = u.total_requests
      ? `Hapus warga "${u.full_name}"? Semua riwayat pengajuan surat (${u.total_requests}) milik warga ini juga akan ikut terhapus.`
      : `Hapus akun warga "${u.full_name}"?`;
    if (!window.confirm(confirmMsg)) return;

    setError('');
    setSuccess('');
    try {
      const res = await apiFetch<{ message: string }>(`/api/admin/users/${u.id}`, {
        method: 'DELETE',
      });
      setSuccess(res.message || 'Data warga berhasil dihapus.');
      await load();
    } catch (err: any) {
      setError(err.message || 'Gagal menghapus data warga.');
    }
  };

  const isAdmin = user?.role === 'admin';
  const updateField = (k: string, v: string) => setForm((p) => ({ ...p, [k]: v }));

  if (authLoading || !user || user.role === 'warga') {
    return (
      <div className="py-24 flex justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-emerald-700" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-bold text-stone-900">Data Master Warga</h1>
          <p className="text-sm text-stone-500">
            {isAdmin
              ? 'Kelola (tambah, edit, hapus) data warga yang terdaftar di Portal SiLayan.'
              : 'Daftar warga yang terdaftar di Portal SiLayan.'}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative w-full sm:w-64">
            <Search className="h-4 w-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama, NIK, email..."
              className="input-field pl-9 py-2 text-xs"
            />
          </div>
          {isAdmin && (
            <button onClick={openCreate} className="btn-primary py-2 px-4 text-xs shrink-0">
              <Plus className="h-4 w-4" />
              Tambah Warga
            </button>
          )}
        </div>
      </div>

      <div ref={feedbackRef}>
        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {success && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{success}</span>
          </div>
        )}
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <div className="py-16 flex justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-emerald-700" />
          </div>
        ) : users.length === 0 ? (
          <div className="py-12 text-center text-sm text-stone-500">Tidak ada data warga.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-stone-50 border-b border-stone-200 text-xs font-semibold uppercase tracking-wide text-stone-500">
                <tr>
                  <th className="px-5 py-3">Nama Lengkap</th>
                  <th className="px-5 py-3">NIK / No. KK</th>
                  <th className="px-5 py-3">Kontak</th>
                  <th className="px-5 py-3">Alamat</th>
                  <th className="px-5 py-3 text-right">Pengajuan</th>
                  {isAdmin && <th className="px-5 py-3 text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-stone-50/70">
                    <td className="px-5 py-3.5 font-semibold text-stone-900">{u.full_name}</td>
                    <td className="px-5 py-3.5 text-xs">
                      <div className="font-mono text-stone-800">{u.nik || '-'}</div>
                      <div className="font-mono text-stone-400">KK: {u.no_kk || '-'}</div>
                    </td>
                    <td className="px-5 py-3.5 text-xs">
                      <div className="text-stone-700">{u.email}</div>
                      <div className="text-stone-500">{u.phone || '-'}</div>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-stone-600 max-w-xs truncate">
                      {u.address || '-'}
                    </td>
                    <td className="px-5 py-3.5 text-right font-bold text-emerald-800">
                      {u.total_requests ?? 0}
                    </td>
                    {isAdmin && (
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => openEdit(u)}
                            className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100 transition"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </button>
                          <button
                            onClick={() => handleDelete(u)}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 transition"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Hapus
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Tambah / Edit Warga */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 overflow-y-auto">
          <div className="card w-full max-w-2xl p-6 shadow-xl my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-serif text-lg font-bold text-stone-900">
                {editingUser ? 'Edit Data Warga' : 'Tambah Warga Baru'}
              </h2>
              <button
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-stone-500 hover:bg-stone-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {modalError && (
              <div className="mb-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{modalError}</span>
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label-text">Nama Lengkap *</label>
                  <input
                    type="text"
                    required
                    value={form.full_name}
                    onChange={(e) => updateField('full_name', e.target.value)}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-text">Email *</label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => updateField('email', e.target.value)}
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
                    onChange={(e) => updateField('nik', e.target.value.replace(/\D/g, ''))}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-text">No. KK (16 digit)</label>
                  <input
                    type="text"
                    maxLength={16}
                    value={form.no_kk}
                    onChange={(e) => updateField('no_kk', e.target.value.replace(/\D/g, ''))}
                    className="input-field"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label-text">No. HP / WhatsApp</label>
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={(e) => updateField('phone', e.target.value)}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-text">
                    {editingUser ? 'Password Baru (kosongkan jika tetap)' : 'Password * (min. 6 karakter)'}
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required={!editingUser}
                      minLength={editingUser ? undefined : 6}
                      value={form.password}
                      onChange={(e) => updateField('password', e.target.value)}
                      placeholder={editingUser ? 'Biarkan kosong jika tidak diubah' : 'Minimal 6 karakter'}
                      className="input-field pr-11"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute inset-y-0 right-0 flex items-center px-3 text-stone-500 hover:text-stone-800"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label-text">Tempat Lahir</label>
                  <input
                    type="text"
                    value={form.birth_place}
                    onChange={(e) => updateField('birth_place', e.target.value)}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-text">Tanggal Lahir</label>
                  <input
                    type="date"
                    value={form.birth_date}
                    onChange={(e) => updateField('birth_date', e.target.value)}
                    className="input-field"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="label-text">Jenis Kelamin</label>
                  <select
                    value={form.gender}
                    onChange={(e) => updateField('gender', e.target.value)}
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
                    onChange={(e) => updateField('religion', e.target.value)}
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
                    onChange={(e) => updateField('occupation', e.target.value)}
                    className="input-field"
                  />
                </div>
              </div>

              <div>
                <label className="label-text">Alamat Lengkap</label>
                <textarea
                  rows={2}
                  value={form.address}
                  onChange={(e) => updateField('address', e.target.value)}
                  className="input-field"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="btn-secondary"
                >
                  Batal
                </button>
                <button type="submit" disabled={saving} className="btn-primary">
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  {editingUser ? 'Simpan Perubahan' : 'Tambah Warga'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
