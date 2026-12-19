import type { Metadata } from 'next';
import { Lora, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { AuthProvider } from '@/lib/auth';
import { Navbar } from '@/components/Navbar';

const lora = Lora({
  subsets: ['latin'],
  variable: '--font-lora',
  weight: ['400', '500', '600', '700'],
  style: ['normal', 'italic'],
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-plus-jakarta',
  weight: ['400', '500', '600', '700', '800'],
});

const villageName = process.env.NEXT_PUBLIC_VILLAGE_NAME || 'Desa Sukamaju';

export const metadata: Metadata = {
  title: `SiLayan — Portal Layanan & Administrasi ${villageName}`,
  description:
    'Ajukan surat keterangan desa secara online 24/7, pantau status real-time, dan unduh surat resmi ber-QR Code.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" className={`${lora.variable} ${plusJakarta.variable}`}>
      <body className="min-h-screen flex flex-col font-ui bg-[#faf8f4] text-stone-900">
        <AuthProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <footer className="border-t border-stone-200 bg-white py-6 mt-12">
            <div className="mx-auto max-w-5xl px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-stone-500">
              <p className="font-serif">
                &copy; {new Date().getFullYear()} <strong className="text-stone-700">SiLayan</strong> — Pemerintah {villageName}
              </p>
              <p>Portal Layanan &amp; Administrasi Desa Digital</p>
            </div>
          </footer>
        </AuthProvider>
      </body>
    </html>
  );
}
