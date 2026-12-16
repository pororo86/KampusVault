import { useCallback, useEffect, useState } from 'react';
import { Boxes, Command, Moon, Sun } from 'lucide-react';
import { api } from './lib/api.js';
import { ACCEPT_EXT, bucketColor } from './lib/utils.js';
import Sidebar from './components/Sidebar.jsx';
import Telemetry from './components/Telemetry.jsx';
import Explorer from './components/Explorer.jsx';
import Preview from './components/Preview.jsx';
import CommandPalette from './components/CommandPalette.jsx';
import { ConfirmModal, PromptModal, Toasts } from './components/ui.jsx';

export default function App() {
  const [buckets, setBuckets] = useState([]);
  const [stats, setStats] = useState(null);
  const [view, setView] = useState({ bucket: null, folder: '' });
  const [contents, setContents] = useState({ folders: [], files: [] });
  const [tick, setTick] = useState(0);
  const [q, setQ] = useState('');
  const [scope, setScope] = useState('bucket');
  const [results, setResults] = useState(null);
  const [preview, setPreview] = useState(null);
  const [modal, setModal] = useState(null);
  const [palette, setPalette] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [uploading, setUploading] = useState(null);
  const [dark, setDark] = useState(() => localStorage.getItem('kv-theme') === 'dark');

  const reload = useCallback(() => setTick((t) => t + 1), []);
  const toast = useCallback((type, message) => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => [...t, { id, type, message }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4000);
  }, []);

  // Tema
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    localStorage.setItem('kv-theme', dark ? 'dark' : 'light');
  }, [dark]);

  // Ctrl/Cmd + K
  useEffect(() => {
    const h = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPalette((p) => !p);
      }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, []);

  // Daftar bucket + statistik
  useEffect(() => {
    api.overview()
      .then((o) => {
        setBuckets(o.buckets);
        setStats(o.stats);
        setView((v) =>
          v.bucket && o.buckets.some((x) => x.name === v.bucket)
            ? v
            : { bucket: o.buckets[0]?.name || null, folder: '' }
        );
      })
      .catch((e) => toast('error', e.message));
  }, [tick, toast]);

  // Isi bucket/folder aktif
  useEffect(() => {
    if (!view.bucket) { setContents({ folders: [], files: [] }); return; }
    api.contents(view.bucket, view.folder)
      .then(setContents)
      .catch((e) => {
        if (view.folder) setView({ bucket: view.bucket, folder: '' });
        else toast('error', e.message);
      });
  }, [view, tick, toast]);

  // Pencarian header
  useEffect(() => {
    const t = q.trim();
    if (!t) { setResults(null); return; }
    let cancelled = false;
    const h = setTimeout(() => {
      api.search(t, scope === 'bucket' ? view.bucket : '')
        .then((r) => !cancelled && setResults(r.results))
        .catch((e) => toast('error', e.message));
    }, 250);
    return () => { cancelled = true; clearTimeout(h); };
  }, [q, scope, view.bucket, tick, toast]);

  const selectBucket = (name) => { setView({ bucket: name, folder: '' }); setQ(''); setPreview(null); };

  async function handleUpload(files) {
    const ok = [], bad = [];
    files.forEach((f) => (ACCEPT_EXT.includes('.' + f.name.split('.').pop().toLowerCase()) ? ok : bad).push(f));
    if (bad.length) toast('error', `Format tidak didukung: ${bad.map((b) => b.name).join(', ')}. Gunakan PDF, DOCX, XLSX, atau JPG.`);
    if (!ok.length) return;
    try {
      setUploading(0);
      const r = await api.upload(view.bucket, view.folder, ok, setUploading);
      toast('success', `${r.files.length} file berhasil diunggah ke ${view.bucket}/${view.folder ? view.folder + '/' : ''}`);
      reload();
    } catch (e) {
      toast('error', e.message);
    } finally {
      setUploading(null);
    }
  }

  const closeModal = () => setModal(null);

  async function handleSeed() {
    try {
      await api.seed();
      toast('success', '5 bucket bawaan beserta folder contoh berhasil dibuat.');
      reload();
    } catch (e) {
      toast('error', e.message);
    }
  }

  async function createBucket(name) {
    await api.createBucket(name);
    toast('success', `Bucket "${name}" berhasil dibuat.`);
    closeModal();
    setView({ bucket: name, folder: '' });
    reload();
  }
  async function createFolder(name) {
    await api.createFolder(view.bucket, name);
    toast('success', `Folder "${name}" berhasil dibuat.`);
    closeModal();
    reload();
  }
  async function confirmDelete() {
    const { type, data } = modal;
    try {
      if (type === 'bucket') {
        await api.deleteBucket(data);
        toast('success', `Bucket "${data}" dihapus.`);
        setView({ bucket: null, folder: '' });
        setPreview(null);
      } else if (type === 'folder') {
        await api.deleteFolder(view.bucket, data);
        toast('success', `Folder "${data}" dihapus.`);
        if (preview?.folder === data && preview?.bucket === view.bucket) setPreview(null);
      } else {
        await api.deleteFile(data);
        toast('success', `File "${data.name}" dihapus.`);
        if (preview?.id === data.id) setPreview(null);
      }
      reload();
    } catch (e) {
      toast('error', e.message);
    }
    closeModal();
  }

  function pickFromPalette(f) {
    setPalette(false);
    setQ('');
    setView({ bucket: f.bucket, folder: f.folder });
    setPreview(f);
  }

  const deleteMsg = modal && {
    bucket: `Bucket "${modal.data}" beserta seluruh folder dan file di dalamnya akan dihapus permanen.`,
    folder: `Folder "${modal.data}" beserta seluruh file di dalamnya akan dihapus permanen.`,
    file: modal.data && `File "${modal.data.name}" akan dihapus permanen.`,
  }[modal.type];

  return (
    <div className="flex min-h-screen">
      <Sidebar
        buckets={buckets}
        active={view.bucket}
        totalSize={stats?.totalSize || 0}
        onSelect={selectBucket}
        onCreate={() => setModal({ type: 'new-bucket' })}
        dark={dark}
        onToggleDark={() => setDark((d) => !d)}
        onPalette={() => setPalette(true)}
      />

      <main className="flex min-w-0 flex-1 flex-col">
        {/* Header mobile */}
        <div className="border-b border-line bg-card p-3 md:hidden">
          <div className="mb-2 flex items-center justify-between">
            <span className="flex items-center gap-2 text-sm font-extrabold"><Boxes size={18} className="text-indigo-500" /> KampusVault</span>
            <span className="flex items-center gap-1">
              <button className="rounded-lg p-2 text-mute" onClick={() => setPalette(true)} aria-label="Cari"><Command size={16} /></button>
              <button className="rounded-lg p-2 text-mute" onClick={() => setDark((d) => !d)} aria-label="Tema">{dark ? <Sun size={16} /> : <Moon size={16} />}</button>
            </span>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            <button className="btn shrink-0" onClick={() => setModal({ type: 'new-bucket' })}>+ Bucket</button>
            {buckets.map((b) => (
              <button key={b.name} onClick={() => selectBucket(b.name)}
                className="shrink-0 rounded-xl border px-3 py-2 font-mono text-[11px]"
                style={b.name === view.bucket ? { background: bucketColor(b.name) + '1A', borderColor: bucketColor(b.name), color: bucketColor(b.name) } : { borderColor: 'var(--line)' }}>
                {b.name} · {b.fileCount}
              </button>
            ))}
          </div>
        </div>

        <Telemetry stats={stats} />

        <div className="flex min-h-0 flex-1">
          <Explorer
            bucket={view.bucket}
            folder={view.folder}
            folders={contents.folders}
            files={contents.files}
            results={results}
            q={q}
            setQ={setQ}
            scope={scope}
            setScope={setScope}
            uploading={uploading}
            selectedId={preview?.id}
            onNavigate={(folder) => { setView({ bucket: view.bucket, folder }); setQ(''); }}
            onUpload={handleUpload}
            onNewFolder={() => setModal({ type: 'new-folder' })}
            onDeleteBucket={() => setModal({ type: 'bucket', data: view.bucket })}
            onDeleteFolder={(name) => setModal({ type: 'folder', data: name })}
            onOpenFile={setPreview}
            onDeleteFile={(f) => setModal({ type: 'file', data: f })}
            onPalette={() => setPalette(true)}
            onSeed={handleSeed}
          />
          {preview && <Preview file={preview} onClose={() => setPreview(null)} onDelete={(f) => setModal({ type: 'file', data: f })} />}
        </div>
      </main>

      {modal?.type === 'new-bucket' && (
        <PromptModal title="Buat bucket" label="Nama bucket" placeholder="bucket-praktikum" submitLabel="Buat bucket"
          hint="Huruf kecil, angka, dan tanda hubung. Tanpa spasi, 3-63 karakter." onSubmit={createBucket} onClose={closeModal} />
      )}
      {modal?.type === 'new-folder' && (
        <PromptModal title="Folder baru" label={`Nama folder di ${view.bucket}`} placeholder="Data_Mahasiswa" submitLabel="Buat folder"
          hint="Huruf, angka, garis bawah, atau tanda hubung. Tanpa spasi." onSubmit={createFolder} onClose={closeModal} />
      )}
      {modal && ['bucket', 'folder', 'file'].includes(modal.type) && (
        <ConfirmModal
          title={modal.type === 'bucket' ? 'Hapus bucket?' : modal.type === 'folder' ? 'Hapus folder?' : 'Hapus file?'}
          message={deleteMsg}
          onConfirm={confirmDelete}
          onClose={closeModal}
        />
      )}
      {palette && <CommandPalette onClose={() => setPalette(false)} onPick={pickFromPalette} />}
      <Toasts items={toasts} dismiss={(id) => setToasts((t) => t.filter((x) => x.id !== id))} />
    </div>
  );
}
