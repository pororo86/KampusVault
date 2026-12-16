import { Plus, Moon, Sun, Command, Boxes } from 'lucide-react';
import { bucketColor, formatBytes } from '../lib/utils.js';
import { Kbd } from './ui.jsx';

export default function Sidebar({ buckets, active, totalSize, onSelect, onCreate, dark, onToggleDark, onPalette }) {
  return (
    <aside className="hidden h-screen w-72 shrink-0 flex-col border-r border-line bg-card md:flex sticky top-0">
      <div className="flex items-center justify-between p-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500 text-white shadow-[0_2px_0_0_#4338ca]">
            <Boxes size={18} />
          </div>
          <div>
            <p className="text-sm font-extrabold leading-tight">KampusVault</p>
            <p className="font-mono text-[10px] text-mute">Bucket Storage</p>
          </div>
        </div>
        <button onClick={onToggleDark} className="rounded-lg p-2 text-mute hover:bg-soft" aria-label="Ganti tema">
          {dark ? <Sun size={16} /> : <Moon size={16} />}
        </button>
      </div>

      <div className="space-y-2 px-4">
        <button onClick={onCreate} className="btn w-full !border-indigo-600 !bg-indigo-600 !py-2.5 !text-white !shadow-[0_2px_0_0_#4338ca] hover:!bg-indigo-500">
          <Plus size={15} /> Buat bucket
        </button>
        <button onClick={onPalette} className="btn w-full justify-between font-medium text-mute">
          <span className="flex items-center gap-1.5"><Command size={13} /> Cari cepat</span>
          <Kbd>Ctrl K</Kbd>
        </button>
      </div>

      <nav className="mt-4 flex-1 space-y-1 overflow-y-auto px-3">
        {buckets.map((b) => {
          const c = bucketColor(b.name);
          const on = b.name === active;
          return (
            <button
              key={b.name}
              onClick={() => onSelect(b.name)}
              className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left transition ${on ? '' : 'hover:bg-soft'}`}
              style={on ? { background: c + '1A', boxShadow: `inset 3px 0 0 ${c}` } : undefined}
            >
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: c }} />
              <span className={`flex-1 truncate font-mono text-xs ${on ? 'font-medium' : ''}`}>{b.name}</span>
              <span className="rounded-md px-1.5 py-0.5 font-mono text-[10px]" style={{ background: c + '1F', color: c }}>
                {b.fileCount}
              </span>
            </button>
          );
        })}
        {buckets.length === 0 && <p className="px-3 py-6 text-center text-xs text-mute">Belum ada bucket.</p>}
      </nav>

      <div className="border-t border-line p-4 font-mono text-[11px] text-mute">
        Total terpakai: {formatBytes(totalSize)} di {buckets.length} bucket
      </div>
    </aside>
  );
}
