'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  Building2,
  FilePlus2,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  UserCircle2,
  Users,
  FileText,
  X,
} from 'lucide-react';
import { useAuth } from '@/lib/auth';

const ROLE_LABEL: Record<string, string> = {
  warga: 'Warga',
  admin: 'Admin Desa',
  kades: 'Kepala Desa',
};

export function Navbar() {
  const { user, loading, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    setMenuOpen(false);
    router.push('/');
  };

  const navLinks = user
    ? user.role === 'warga'
      ? [
          { href: '/dashboard', label: 'Riwayat Surat', icon: LayoutDashboard },
          { href: '/ajukan', label: 'Ajukan Surat', icon: FilePlus2 },
          { href: '/profil', label: 'Profil Biodata', icon: UserCircle2 },
        ]
      : [
          { href: '/admin', label: 'Panel Verifikasi', icon: ShieldCheck },
          { href: '/admin/warga', label: 'Data Warga', icon: Users },
          ...(user.role === 'admin'
            ? [{ href: '/admin/jenis-surat', label: 'Jenis Surat', icon: FileText }]
            : []),
        ]
    : [];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-800 text-white shadow-sm group-hover:bg-emerald-900 transition">
            <Building2 className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <span className="block font-serif text-lg font-bold tracking-tight text-stone-900">
              SiLayan
            </span>
            <span className="block text-[11px] font-medium text-stone-500">
              {process.env.NEXT_PUBLIC_VILLAGE_NAME || 'Desa Sukamaju'}
            </span>
          </div>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden md:flex items-center gap-1">
          {navLinks.map((link) => {
            const Icon = link.icon;
            const active = pathname === link.href || (link.href !== '/admin' && link.href !== '/' && pathname.startsWith(link.href));
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium transition ${
                  active
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="h-4 w-4" />
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden md:flex items-center gap-3">
          {loading ? (
            <div className="h-9 w-24 animate-pulse rounded-xl bg-slate-100" />
          ) : user ? (
            <>
              <div className="text-right leading-tight">
                <p className="text-sm font-semibold text-slate-900 max-w-[160px] truncate">
                  {user.full_name}
                </p>
                <p className="text-xs text-emerald-700 font-medium">
                  {ROLE_LABEL[user.role] || user.role}
                </p>
              </div>
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
              >
                <LogOut className="h-3.5 w-3.5" />
                Keluar
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link href="/login" className="btn-secondary py-2 px-3.5 text-xs">
                Masuk
              </Link>
              <Link href="/register" className="btn-primary py-2 px-3.5 text-xs">
                Daftar Warga
              </Link>
            </div>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          onClick={() => setMenuOpen((v) => !v)}
          className="md:hidden inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700"
          aria-label="Menu"
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile drawer */}
      {menuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2">
          {navLinks.map((link) => {
            const Icon = link.icon;
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                  active ? 'bg-emerald-50 text-emerald-700' : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Icon className="h-4 w-4" />
                {link.label}
              </Link>
            );
          })}
          {user ? (
            <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-slate-900">{user.full_name}</p>
                <p className="text-xs text-emerald-700">{ROLE_LABEL[user.role]}</p>
              </div>
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700"
              >
                <LogOut className="h-3.5 w-3.5" />
                Keluar
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2 pt-2">
              <Link href="/login" onClick={() => setMenuOpen(false)} className="btn-secondary">
                Masuk
              </Link>
              <Link href="/register" onClick={() => setMenuOpen(false)} className="btn-primary">
                Daftar
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
