import { HardDrive, Boxes, Files, BarChart3 } from 'lucide-react';
import { bucketColor, formatBytes } from '../lib/utils.js';

export default function Telemetry({ stats }) {
  if (!stats) return <div className="kv-stats">{[0, 1, 2, 3].map((i) => <div key={i} className="kv-stat-cell animate-pulse"><div className="h-3 w-24 rounded bg-soft" /><div className="mt-3 h-7 w-20 rounded bg-soft" /></div>)}</div>;
  const pct = Math.min(100, (stats.totalSize / stats.quota) * 100);
  return (
    <section className="kv-summary">
      <div className="kv-section-eyebrow">RINGKASAN PENYIMPANAN</div>
      <div className="kv-stats">
        <div className="kv-stat-cell"><div className="kv-stat-label"><HardDrive size={14} /> Kapasitas terpakai</div><div className="kv-stat-value">{formatBytes(stats.totalSize)}</div><div className="kv-stat-note">dari {formatBytes(stats.quota)}</div><div className="kv-progress"><span style={{ width: `${Math.max(pct, stats.totalSize ? 2 : 0)}%` }} /></div></div>
        <div className="kv-stat-cell"><div className="kv-stat-label"><Boxes size={14} /> Bucket aktif</div><div className="kv-stat-value">{stats.bucketCount}</div><div className="kv-stat-note">{stats.folderCount} folder</div></div>
        <div className="kv-stat-cell"><div className="kv-stat-label"><Files size={14} /> Total objek</div><div className="kv-stat-value">{stats.fileCount}</div><div className="kv-stat-note">file tersimpan</div></div>
        <div className="kv-stat-cell kv-stat-distribution"><div className="kv-stat-label"><BarChart3 size={14} /> Distribusi bucket</div><div className="kv-distribution">{stats.totalSize > 0 && stats.perBucket.filter((b) => b.size > 0).map((b) => <span key={b.name} title={`${b.name}: ${formatBytes(b.size)}`} style={{ width: `${(b.size / stats.totalSize) * 100}%`, background: bucketColor(b.name) }} />)}</div><div className="kv-stat-note">{stats.totalSize ? 'berdasarkan ukuran file' : 'belum ada file'}</div></div>
      </div>
    </section>
  );
}
