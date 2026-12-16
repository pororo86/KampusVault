import { Plus, Sun, Moon, Command, Folder, Database } from 'lucide-react';
import { formatBytes } from '../lib/utils.js';
import { Kbd } from './ui.jsx';

export default function Sidebar({ buckets, active, totalSize, onSelect, onCreate, dark, onToggleDark, onPalette }) {
  return (
    <aside className="kv-sidebar">
      <div className="kv-side-top">
        <div className="kv-brand">
          <div className="kv-brand-mark"><Folder size={21} strokeWidth={1.8} /></div>
          <div><p className="kv-brand-name">KampusVault</p><p className="kv-brand-sub">Bucket Storage</p></div>
        </div>
        <button onClick={onCreate} className="kv-create"><Plus size={16} /> Buat bucket</button>
        <button onClick={onPalette} className="kv-search-shortcut"><span><Command size={14} /> Cari cepat</span><Kbd>Ctrl K</Kbd></button>
        <div className="kv-nav-label">BUCKET</div>
        <nav className="kv-bucket-nav">
          {buckets.map((b) => <button key={b.name} onClick={() => onSelect(b.name)} className={`kv-bucket-link ${b.name === active ? 'active' : ''}`}>
            <Database size={16} strokeWidth={1.8} /><span className="kv-bucket-name">{b.name}</span><span className="kv-bucket-count">{b.fileCount}</span>
          </button>)}
          {buckets.length === 0 && <p className="kv-empty-nav">Belum ada bucket.</p>}
        </nav>
      </div>
      <div className="kv-side-bottom">
        <div className="kv-side-usage"><div className="kv-usage-line"><strong>{formatBytes(totalSize)} terpakai</strong><span>/ 1.0 GB</span></div><p>Total di {buckets.length} bucket</p></div>
        <button className="kv-theme-toggle" onClick={onToggleDark}>{dark ? <Sun size={15} /> : <Moon size={15} />}{dark ? 'Mode terang' : 'Mode gelap'}</button>
      </div>
    </aside>
  );
}
