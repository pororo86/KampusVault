import { useEffect, useState } from 'react';
import { X, Download, Trash2, FileText, Loader2 } from 'lucide-react';
import { ExtBadge } from './ui.jsx';
import { bucketColor, formatBytes, formatDate, pathOf } from '../lib/utils.js';

function PdfFrame({ file }) {
  const [src, setSrc] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let objectUrl;
    let cancelled = false;
    setSrc(null);
    setFailed(false);
    fetch(file.url)
      .then((r) => (r.ok ? r.blob() : Promise.reject(new Error('gagal'))))
      .then((b) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(new Blob([b], { type: 'application/pdf' }));
        setSrc(objectUrl);
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [file.url]);

  if (failed) return <p className="p-6 text-center text-sm text-mute">Pratinjau PDF gagal dimuat. Gunakan tombol Unduh.</p>;
  if (!src) return <div className="flex h-full items-center justify-center text-mute"><Loader2 className="animate-spin" size={22} /></div>;
  return <iframe title={file.name} src={src} className="h-full w-full border-0" />;
}

export default function Preview({ file, onClose, onDelete }) {
  const color = bucketColor(file.bucket);
  const isImg = file.ext === 'jpg' || file.ext === 'jpeg';
  const isPdf = file.ext === 'pdf';
  const rows = [
    ['Lokasi', pathOf(file) + file.name],
    ['Ukuran', formatBytes(file.size)],
    ['Tipe', file.mime],
    ['Diunggah', formatDate(file.uploadedAt)],
  ];
  return (
    <aside className="pop fixed inset-0 z-40 flex w-full flex-col border-l border-line bg-card lg:static lg:z-auto lg:w-[440px] lg:shrink-0">
      <div className="flex items-center gap-3 border-b border-line p-4" style={{ boxShadow: `inset 0 3px 0 ${color}` }}>
        <ExtBadge ext={file.ext} />
        <p className="min-w-0 flex-1 truncate font-mono text-sm font-medium" title={file.name}>{file.name}</p>
        <button onClick={onClose} className="rounded-lg p-2 text-mute hover:bg-soft" aria-label="Tutup pratinjau"><X size={16} /></button>
      </div>

      <div className="min-h-0 flex-1 bg-soft">
        {isImg && (
          <div className="flex h-full items-center justify-center overflow-auto p-4">
            <img src={file.url} alt={file.name} className="max-h-full max-w-full rounded-xl shadow-md" />
          </div>
        )}
        {isPdf && <PdfFrame file={file} />}
        {!isImg && !isPdf && (
          <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center text-sm text-mute">
            <FileText size={40} />
            <p>Pratinjau tersedia untuk PDF dan JPG.<br />File {file.ext.toUpperCase()} dapat diunduh.</p>
          </div>
        )}
      </div>

      <div className="space-y-3 border-t border-line p-4">
        <dl className="space-y-1.5">
          {rows.map(([k, v]) => (
            <div key={k} className="flex gap-3 text-xs">
              <dt className="w-16 shrink-0 text-mute">{k}</dt>
              <dd className="min-w-0 break-all font-mono">{v}</dd>
            </div>
          ))}
        </dl>
        <div className="flex gap-2">
          <a href={file.downloadUrl} className="btn flex-1"><Download size={14} /> Unduh</a>
          <button className="btn btn-danger" onClick={() => onDelete(file)}><Trash2 size={14} /> Hapus</button>
        </div>
      </div>
    </aside>
  );
}
