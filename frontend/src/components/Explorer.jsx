import { useRef, useState } from 'react';
import { Search, FolderPlus, Upload, Trash2, Folder, Download, CloudUpload, ChevronRight, Command } from 'lucide-react';
import { ACCEPT_EXT, bucketColor, formatBytes, formatDate, pathOf } from '../lib/utils.js';
import { ExtBadge, Highlight, Kbd } from './ui.jsx';

function FileRow({ f, term, showPath, selected, onOpen, onDelete }) {
  return (
    <div
      onClick={() => onOpen(f)}
      className={`group flex cursor-pointer items-center gap-3 border-b border-line px-3 py-2.5 last:border-0 hover:bg-soft ${selected ? 'bg-soft' : ''}`}
    >
      <ExtBadge ext={f.ext} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-mono text-[13px]"><Highlight text={f.name} term={term} /></p>
        <p className="truncate font-mono text-[10px] text-mute">
          {showPath ? `${pathOf(f)}  ·  ` : ''}{formatBytes(f.size)} · {formatDate(f.uploadedAt)}
        </p>
      </div>
      <a href={f.downloadUrl} onClick={(e) => e.stopPropagation()} className="rounded-lg p-2 text-mute hover:bg-card hover:text-ink" aria-label="Unduh">
        <Download size={15} />
      </a>
      <button onClick={(e) => { e.stopPropagation(); onDelete(f); }} className="rounded-lg p-2 text-mute hover:bg-card hover:text-rose-600" aria-label="Hapus file">
        <Trash2 size={15} />
      </button>
    </div>
  );
}

export default function Explorer(p) {
  const inputRef = useRef(null);
  const [drag, setDrag] = useState(false);
  const color = bucketColor(p.bucket || '');
  const term = p.q.trim();
  const searching = term.length > 0;

  if (!p.bucket) {
    return (
      <section className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center text-sm text-mute">
        <p>Belum ada bucket. Buat sendiri, atau mulai dengan 5 bucket bawaan beserta folder contohnya.</p>
        <button className="btn !border-indigo-600 !bg-indigo-600 !text-white !shadow-[0_2px_0_0_#4338ca]" onClick={p.onSeed}>
          Buat 5 bucket bawaan
        </button>
      </section>
    );
  }

  const location = `${p.bucket}/${p.folder ? p.folder + '/' : ''}`;

  function onDrop(e) {
    e.preventDefault();
    setDrag(false);
    const files = [...e.dataTransfer.files];
    if (files.length) p.onUpload(files);
  }

  return (
    <section
      className="relative min-w-0 flex-1 px-4 pb-8"
      onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
      onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setDrag(false); }}
      onDrop={onDrop}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center gap-2 pb-3">
        <div className="flex min-w-0 flex-1 items-center gap-1 font-mono text-sm">
          <button onClick={() => p.onNavigate('')} className="truncate rounded-lg px-1.5 py-1 font-medium hover:bg-soft" style={{ color }}>
            {p.bucket}
          </button>
          {p.folder && (
            <>
              <ChevronRight size={14} className="text-mute" />
              <span className="truncate px-1.5 py-1">{p.folder}</span>
            </>
          )}
        </div>
        <div className="relative">
          <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-mute" />
          <input
            className="input !w-44 !py-1.5 !pl-8 !text-xs"
            placeholder="Cari nama..."
            value={p.q}
            onChange={(e) => p.setQ(e.target.value)}
          />
        </div>
        {!p.folder && (
          <button className="btn" onClick={p.onNewFolder}><FolderPlus size={14} /> Folder baru</button>
        )}
        <button
          className="btn !text-white"
          style={{ background: color, borderColor: color, boxShadow: '0 2px 0 0 rgba(0,0,0,.25)' }}
          onClick={() => inputRef.current?.click()}
        >
          <Upload size={14} /> Unggah file
        </button>
        <button className="btn btn-danger" onClick={p.onDeleteBucket}><Trash2 size={14} /> Hapus bucket</button>
        <input ref={inputRef} type="file" multiple hidden accept={ACCEPT_EXT.join(',')}
          onChange={(e) => { const f = [...e.target.files]; e.target.value = ''; if (f.length) p.onUpload(f); }} />
      </div>

      {/* Dropzone */}
      <div
        className={`mb-3 rounded-2xl border-2 border-dashed px-4 py-3 text-center text-xs transition ${drag ? 'scale-[1.01]' : ''}`}
        style={{ borderColor: drag ? color : 'var(--line)', background: drag ? color + '14' : 'transparent', color: drag ? color : 'var(--mute)' }}
      >
        {p.uploading !== null ? (
          <div className="mx-auto max-w-sm">
            <p className="mb-1.5 flex items-center justify-center gap-1.5 font-medium"><CloudUpload size={14} /> Mengunggah... {p.uploading}%</p>
            <div className="h-1.5 overflow-hidden rounded-full bg-soft">
              <div className="h-full rounded-full transition-all" style={{ width: `${p.uploading}%`, background: color }} />
            </div>
          </div>
        ) : (
          <>
            Seret file ke sini untuk mengunggah ke <b className="font-mono">{location}</b>
            <span className="ml-1 hidden sm:inline">· PDF, DOCX, XLSX, JPG</span>
          </>
        )}
      </div>

      {/* Mode pencarian */}
      {searching && (
        <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
          <span className="text-mute">
            {p.results ? `${p.results.length} hasil untuk` : 'Mencari'} <b className="font-mono text-ink">"{term}"</b>
          </span>
          {['bucket', 'all'].map((s) => (
            <button key={s} onClick={() => p.setScope(s)}
              className={`rounded-full border px-2.5 py-1 font-semibold ${p.scope === s ? 'border-transparent text-white' : 'border-line text-mute hover:bg-soft'}`}
              style={p.scope === s ? { background: color } : undefined}>
              {s === 'bucket' ? 'Bucket ini' : 'Semua bucket'}
            </button>
          ))}
          <button className="ml-auto flex items-center gap-1 text-mute hover:text-ink" onClick={p.onPalette}>
            <Command size={12} /> <Kbd>Ctrl K</Kbd>
          </button>
        </div>
      )}

      {searching ? (
        <div className="card overflow-hidden">
          {(p.results || []).map((f) => (
            <FileRow key={f.id} f={f} term={term} showPath selected={p.selectedId === f.id} onOpen={p.onOpenFile} onDelete={p.onDeleteFile} />
          ))}
          {p.results && p.results.length === 0 && (
            <p className="p-8 text-center text-sm text-mute">Tidak ada file yang cocok dengan kata kunci.</p>
          )}
        </div>
      ) : (
        <>
          {p.folders.length > 0 && (
            <div className="mb-3 grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
              {p.folders.map((fo) => (
                <div key={fo.name} onClick={() => p.onNavigate(fo.name)}
                  className="card group flex cursor-pointer items-center gap-3 p-3 transition hover:-translate-y-0.5 hover:shadow-md">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl" style={{ background: color + '1F', color }}>
                    <Folder size={17} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-mono text-[13px] font-medium">{fo.name}</p>
                    <p className="font-mono text-[10px] text-mute">{fo.fileCount} file · {formatBytes(fo.size)}</p>
                  </div>
                  <button onClick={(e) => { e.stopPropagation(); p.onDeleteFolder(fo.name); }}
                    className="rounded-lg p-1.5 text-mute opacity-0 hover:text-rose-600 group-hover:opacity-100 max-sm:opacity-100" aria-label="Hapus folder">
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}

          {p.files.length > 0 ? (
            <div className="card overflow-hidden">
              {p.files.map((f) => (
                <FileRow key={f.id} f={f} term="" selected={p.selectedId === f.id} onOpen={p.onOpenFile} onDelete={p.onDeleteFile} />
              ))}
            </div>
          ) : (
            p.folders.length === 0 && (
              <div className="card p-10 text-center text-sm text-mute">Folder ini kosong. Unggah file atau buat folder baru.</div>
            )
          )}
        </>
      )}
    </section>
  );
}
