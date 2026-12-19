'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Pencil,
  Plus,
  Save,
  ToggleLeft,
  ToggleRight,
  Trash2,
  X,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import type { LetterType } from '@/lib/types';

export default function AdminLetterTypesPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [types, setTypes] = useState<LetterType[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ code: '', name: '', description: '' });
  const [editing, setEditing] = useState<LetterType | null>(null);
  const [editForm, setEditForm] = useState({ code: '', name: '', description: '' });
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
    if (!authLoading && !user) router.replace('/login');
    else if (!authLoading && user && user.role !== 'admin') router.replace('/admin');
  }, [authLoading, user, router]);

  const load = async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ letterTypes: LetterType[] }>('/api/letter-types?all=1');
      setTypes(res.letterTypes);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.role === 'admin') load();
  }, [user]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);
    try {
      await apiFetch('/api/letter-types', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setForm({ code: '', name: '', description: '' });
      setSuccess('Jenis surat berhasil ditambahkan.');
      await load();
    } catch (err: any) {
      setError(err.message || 'Gagal menambah jenis surat.');
    } finally {
      setSaving(false);
    }
  };

  const openEdit = (lt: LetterType) => {
    setError('');
    setSuccess('');
    setEditing(lt);
    setEditForm({
      code: lt.code,
      name: lt.name,
      description: lt.description || '',
    });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setError('');
    setSuccess('');
    setSaving(true);
    try {
      await apiFetch(`/api/letter-types/${editing.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          code: editForm.code,
          name: editForm.name,
          description: editForm.description,
          is_active: editing.is_active,
        }),
      });
      setEditing(null);
      setSuccess('Jenis surat berhasil diperbarui.');
      await load();
    } catch (err: any) {
      setError(err.message || 'Gagal memperbarui jenis surat.');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (lt: LetterType) => {
    setError('');
    setSuccess('');
    try {
      await apiFetch(`/api/letter-types/${lt.id}`, {
        method: 'PUT',
        body: JSON.stringify({ is_active: lt.is_active ? 0 : 1 }),
      });
      setSuccess(`Status "${lt.name}" berhasil diubah.`);
      await load();
    } catch (err: any) {
      setError(err.message || 'Gagal mengubah status jenis surat.');
    }
  };

  const handleDelete = async (lt: LetterType) => {
    if (!window.confirm(`Hapus jenis surat "${lt.name}" (Kode ${lt.code})?`)) return;
    setError('');
    setSuccess('');
    try {
      const res = await apiFetch<{ message: string }>(`/api/letter-types/${lt.id}`, {
        method: 'DELETE',
      });
      setSuccess(res.message || 'Jenis surat berhasil dihapus.');
      await load();
    } catch (err: any) {
      setError(err.message || 'Gagal menghapus jenis surat.');
    }
  };

  if (authLoading || !user || user.role !== 'admin') {
    return (
      <div className="py-24 flex justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-emerald-700" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-bold text-stone-900">Master Jenis Surat</h1>
        <p className="text-sm text-stone-500">
          Tambah, ubah, aktifkan/nonaktifkan, atau hapus jenis surat yang tersedia bagi warga.
        </p>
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

      <div className="card p-6">
        <h2 className="font-serif text-base font-bold text-stone-900 mb-4">Tambah Jenis Surat Baru</h2>
        <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input
            type="text"
            required
            placeholder="Kode (mis: 470)"
            value={form.code}
            onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))}
            className="input-field"
          />
          <input
            type="text"
            required
            placeholder="Nama Surat"
            value={form.name}
            onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
            className="input-field sm:col-span-3"
          />
          <input
            type="text"
            placeholder="Deskripsi singkat & persyaratan"
            value={form.description}
            onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
            className="input-field sm:col-span-3"
          />
          <button type="submit" disabled={saving} className="btn-primary w-full">
            <Plus className="h-4 w-4" />
            Tambah
          </button>
        </form>
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <div className="py-12 flex justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-emerald-700" />
          </div>
        ) : types.length === 0 ? (
          <div className="py-12 text-center text-sm text-stone-500">Belum ada jenis surat.</div>
        ) : (
          <div className="divide-y divide-stone-100">
            {types.map((lt) => (
              <div key={lt.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold bg-stone-100 text-stone-700 px-2 py-0.5 rounded">
                      {lt.code}
                    </span>
                    <span
                      className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                        lt.is_active
                          ? 'bg-emerald-50 text-emerald-800'
                          : 'bg-stone-100 text-stone-500'
                      }`}
                    >
                      {lt.is_active ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </div>
                  <h3 className="mt-1 font-serif font-bold text-stone-900">{lt.name}</h3>
                  <p className="text-xs text-stone-500">{lt.description || '-'}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => toggleActive(lt)}
                    className="rounded-lg p-1.5 text-stone-600 hover:bg-stone-100 transition"
                    title={lt.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                  >
                    {lt.is_active ? (
                      <ToggleRight className="h-6 w-6 text-emerald-700" />
                    ) : (
                      <ToggleLeft className="h-6 w-6 text-stone-400" />
                    )}
                  </button>
                  <button
                    onClick={() => openEdit(lt)}
                    className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100 transition"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(lt)}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 transition"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Hapus
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal Edit Jenis Surat */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="card w-full max-w-lg p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-serif text-lg font-bold text-stone-900">Edit Jenis Surat</h2>
              <button
                onClick={() => setEditing(null)}
                className="rounded-lg p-1 text-stone-500 hover:bg-stone-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="label-text">Kode *</label>
                  <input
                    type="text"
                    required
                    value={editForm.code}
                    onChange={(e) => setEditForm((p) => ({ ...p, code: e.target.value }))}
                    className="input-field"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="label-text">Nama Surat *</label>
                  <input
                    type="text"
                    required
                    value={editForm.name}
                    onChange={(e) => setEditForm((p) => ({ ...p, name: e.target.value }))}
                    className="input-field"
                  />
                </div>
              </div>
              <div>
                <label className="label-text">Deskripsi &amp; Persyaratan</label>
                <textarea
                  rows={3}
                  value={editForm.description}
                  onChange={(e) => setEditForm((p) => ({ ...p, description: e.target.value }))}
                  className="input-field"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="btn-secondary"
                >
                  Batal
                </button>
                <button type="submit" disabled={saving} className="btn-primary">
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
