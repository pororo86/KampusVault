import { HardDrive, Boxes, Files } from 'lucide-react';
import { bucketColor, formatBytes } from '../lib/utils.js';

function Tile({ icon: Icon, label, color, children }) {
  return (
    <div className="card p-4">
      <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-mute">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg" style={{ background: color + '1F', color }}>
          <Icon size={14} />
        </span>
        {label}
      </div>
      {children}
    </div>
  );
}

export default function Telemetry({ stats }) {
  if (!stats) return <div className="grid grid-cols-2 gap-3 p-4 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className="card h-24 animate-pulse" />)}</div>;
  const pct = Math.min(100, (stats.totalSize / stats.quota) * 100);
  return (
    <div className="grid grid-cols-2 gap-3 p-4 lg:grid-cols-4">
      <Tile icon={HardDrive} label="Kapasitas terpakai" color="#6366F1">
        <p className="font-mono text-xl font-medium">{formatBytes(stats.totalSize)}</p>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-soft">
          <div className="h-full rounded-full bg-indigo-500 transition-all" style={{ width: `${Math.max(pct, stats.totalSize ? 2 : 0)}%` }} />
        </div>
        <p className="mt-1 font-mono text-[10px] text-mute">dari {formatBytes(stats.quota)}</p>
      </Tile>
      <Tile icon={Boxes} label="Bucket aktif" color="#10B981">
        <p className="font-mono text-xl font-medium">{stats.bucketCount}</p>
        <p className="mt-1 font-mono text-[10px] text-mute">{stats.folderCount} folder</p>
      </Tile>
      <Tile icon={Files} label="Total objek" color="#F59E0B">
        <p className="font-mono text-xl font-medium">{stats.fileCount}</p>
        <p className="mt-1 font-mono text-[10px] text-mute">file tersimpan</p>
      </Tile>
      <Tile icon={HardDrive} label="Distribusi bucket" color="#F43F5E">
        <div className="mt-3 flex h-3 overflow-hidden rounded-full bg-soft">
          {stats.totalSize > 0 &&
            stats.perBucket.filter((b) => b.size > 0).map((b) => (
              <div key={b.name} title={`${b.name}: ${formatBytes(b.size)}`} style={{ width: `${(b.size / stats.totalSize) * 100}%`, background: bucketColor(b.name) }} />
            ))}
        </div>
        <p className="mt-2 font-mono text-[10px] text-mute">{stats.totalSize ? 'berdasarkan ukuran file' : 'belum ada file'}</p>
      </Tile>
    </div>
  );
}
