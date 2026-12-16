import { useRef, useState } from 'react';
import { Search, FolderPlus, Upload, Trash2, Folder, Download, CloudUpload, ChevronRight, Command, FileText, FileSpreadsheet, Image as ImageIcon, MoreHorizontal } from 'lucide-react';
import { ACCEPT_EXT, bucketColor, formatBytes, formatDate, pathOf } from '../lib/utils.js';
import { Highlight, Kbd } from './ui.jsx';

function FileIcon({ ext }) {
  const e = String(ext || '').toLowerCase();
  const Icon = ['xlsx', 'xls', 'csv'].includes(e) ? FileSpreadsheet : ['jpg', 'jpeg', 'png'].includes(e) ? ImageIcon : FileText;
  return <span className={`kv-file-icon ext-${e}`}><Icon size={17} strokeWidth={1.8} /></span>;
}

function FileRow({ f, term, showPath, selected, onOpen, onDelete }) {
  return (
    <div className={`kv-file-row ${selected ? 'selected' : ''}`} onClick={() => onOpen(f)}>
      <FileIcon ext={f.ext} />
      <div className="kv-file-name"><strong><Highlight text={f.name} term={term} /></strong>{showPath && <span>{pathOf(f)}</span>}</div>
      <span className="kv-file-meta">{String(f.ext || 'FILE').toUpperCase()}</span>
      <span className="kv-file-meta">{formatBytes(f.size)}</span>
      <span className="kv-file-meta">{formatDate(f.uploadedAt)}</span>
      <div className="kv-file-actions">
        <a href={f.downloadUrl} onClick={(e) => e.stopPropagation()} aria-label="Unduh file" title="Unduh"><Download size={15} /></a>
        <button onClick={(e) => { e.stopPropagation(); onDelete(f); }} aria-label="Hapus file" title="Hapus"><Trash2 size={15} /></button>
      </div>
    </div>
  );
}

export default function Explorer(p) {
  const inputRef = useRef(null);
  const [drag, setDrag] = useState(false);
  const color = bucketColor(p.bucket || '');
  const term = p.q.trim();
  const searching = term.length > 0;

  if (!p.bucket) return <section className="kv-empty-state"><Folder size={34} /><h2>Belum ada bucket</h2><p>Buat bucket penyimpanan pertama Anda untuk mulai mengelola file.</p><button className="kv-primary-btn" onClick={p.onSeed}>Buat 5 bucket bawaan</button></section>;

  const location = `${p.bucket}/${p.folder ? p.folder + '/' : ''}`;
  function onDrop(e) { e.preventDefault(); setDrag(false); const files = [...e.dataTransfer.files]; if (files.length) p.onUpload(files); }

  return (
    <section className="kv-explorer" onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setDrag(false); }} onDrop={onDrop}>
      <div className="kv-explorer-heading">
        <div><div className="kv-breadcrumb"><span>Penyimpanan</span><ChevronRight size={13} /><button onClick={() => p.onNavigate('')}>{p.bucket}</button>{p.folder && <><ChevronRight size={13} /><strong>{p.folder}</strong></>}</div><h1>{p.folder || p.bucket}</h1><p>Kelola folder dan dokumen pada penyimpanan ini.</p></div>
        <div className="kv-explorer-tools">
          <label className="kv-search-input"><Search size={15} /><input placeholder="Cari nama file..." value={p.q} onChange={(e) => p.setQ(e.target.value)} /></label>
          {!p.folder && <button className="kv-secondary-btn" onClick={p.onNewFolder}><FolderPlus size={15} /> Folder baru</button>}
          <button className="kv-primary-btn" onClick={() => inputRef.current?.click()}><Upload size={15} /> Unggah file</button>
          <button className="kv-icon-btn danger" onClick={p.onDeleteBucket} title="Hapus bucket" aria-label="Hapus bucket"><Trash2 size={16} /></button>
          <input ref={inputRef} type="file" multiple hidden accept={ACCEPT_EXT.join(',')} onChange={(e) => { const f = [...e.target.files]; e.target.value = ''; if (f.length) p.onUpload(f); }} />
        </div>
      </div>

      <div className={`kv-dropzone ${drag ? 'dragging' : ''}`} style={{ borderColor: drag ? color : undefined }}>
        {p.uploading !== null ? <div className="kv-upload-progress"><p><CloudUpload size={15} /> Mengunggah file... {p.uploading}%</p><div><span style={{ width: `${p.uploading}%` }} /></div></div> : <><CloudUpload size={19} /><div><strong>Seret file ke sini atau <button onClick={() => inputRef.current?.click()}>pilih file</button></strong><span>Format yang didukung: PDF, DOCX, XLSX, JPG</span></div></>}
      </div>

      {searching && <div className="kv-search-results"><span>{p.results ? `${p.results.length} hasil` : 'Mencari'} untuk <b>“{term}”</b></span><div>{['bucket', 'all'].map((s) => <button key={s} onClick={() => p.setScope(s)} className={p.scope === s ? 'active' : ''}>{s === 'bucket' ? 'Bucket ini' : 'Semua bucket'}</button>)}</div><button className="kv-shortcut-link" onClick={p.onPalette}><Command size={13} /><Kbd>Ctrl K</Kbd></button></div>}

      {!searching && p.folders.length > 0 && <div className="kv-content-section"><div className="kv-section-title"><div><h2>Folder</h2><span>{p.folders.length} folder</span></div></div><div className="kv-folder-grid">
        {p.folders.map((fo) => <div key={fo.name} className="kv-folder-card" onClick={() => p.onNavigate(fo.name)}><div className="kv-folder-symbol"><Folder size={20} /></div><div className="kv-folder-info"><strong>{fo.name}</strong><span>{fo.fileCount} file · {formatBytes(fo.size)}</span></div><button onClick={(e) => { e.stopPropagation(); p.onDeleteFolder(fo.name); }} aria-label="Hapus folder" title="Hapus folder"><Trash2 size={14} /></button></div>)}
      </div></div>}

      <div className="kv-content-section kv-files-section"><div className="kv-section-title"><div><h2>{searching ? 'Hasil pencarian' : 'File'}</h2><span>{searching ? (p.results || []).length : p.files.length} file</span></div><span className="kv-list-view">Daftar file</span></div>
        <div className="kv-file-table">
          <div className="kv-file-table-head"><span className="kv-head-spacer" /><span>Nama file</span><span>Jenis</span><span>Ukuran</span><span>Tanggal diunggah</span><span>Aksi</span></div>
          {(searching ? (p.results || []) : p.files).map((f) => <FileRow key={f.id} f={f} term={searching ? term : ''} showPath={searching} selected={p.selectedId === f.id} onOpen={p.onOpenFile} onDelete={p.onDeleteFile} />)}
          {((searching && p.results && p.results.length === 0) || (!searching && p.files.length === 0)) && <div className="kv-table-empty"><FileText size={25} /><strong>{searching ? 'File tidak ditemukan' : 'Belum ada file di sini'}</strong><span>{searching ? 'Coba kata kunci lain.' : 'Unggah dokumen atau seret file ke area unggah di atas.'}</span></div>}
        </div>
      </div>
    </section>
  );
}
