'use client';

import { useEffect, useState } from 'react';
import { ExternalLink, FileText, Loader2 } from 'lucide-react';

interface Props {
  requestId: string;
  docType: 'ktp' | 'kk';
  label: string;
  fileName: string | null;
}

export function ProtectedDocPreview({ requestId, docType, label, fileName }: Props) {
  const url = `/api/requests/${requestId}/file/${docType}`;
  const isPdf = fileName?.toLowerCase().endsWith('.pdf');
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setFailed(false);
    setLoaded(false);
  }, [url]);

  if (!fileName) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-500">
        {label} belum diunggah.
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200 overflow-hidden bg-slate-50">
      <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-2.5">
        <span className="text-sm font-semibold text-slate-800">{label}</span>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
        >
          Buka Penuh
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>

      {isPdf ? (
        <div className="p-4">
          <iframe
            src={url}
            title={label}
            className="h-72 w-full rounded-lg border border-slate-200 bg-white"
          />
          <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
            <FileText className="h-3.5 w-3.5" />
            <span>Dokumen PDF terproteksi (hanya dapat diakses oleh pemilik & perangkat desa).</span>
          </div>
        </div>
      ) : (
        <div className="relative min-h-[200px] flex items-center justify-center p-3">
          {!loaded && !failed && (
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin" />
              Memuat pratinjau...
            </div>
          )}
          {failed ? (
            <div className="text-center text-xs text-rose-600 p-4">
              Gagal memuat pratinjau gambar. Gunakan tombol &ldquo;Buka Penuh&rdquo;.
            </div>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={url}
              alt={label}
              onLoad={() => setLoaded(true)}
              onError={() => {
                setFailed(true);
                setLoaded(true);
              }}
              className={`max-h-72 w-auto rounded-lg object-contain transition ${
                loaded ? 'opacity-100' : 'opacity-0 absolute'
              }`}
            />
          )}
        </div>
      )}
    </div>
  );
}
