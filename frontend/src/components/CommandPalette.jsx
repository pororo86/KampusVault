import { useEffect, useRef, useState } from 'react';
import { Search, CornerDownLeft } from 'lucide-react';
import { api } from '../lib/api.js';
import { bucketColor, formatBytes, pathOf } from '../lib/utils.js';
import { ExtBadge, Highlight, Kbd } from './ui.jsx';

export default function CommandPalette({ onClose, onPick }) {
  const [q, setQ] = useState('');
  const [items, setItems] = useState([]);
  const [idx, setIdx] = useState(0);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef(null);
  const listRef = useRef(null);

  useEffect(() => inputRef.current?.focus(), []);

  useEffect(() => {
    const t = q.trim();
    if (!t) { setItems([]); return; }
    let cancelled = false;
    setLoading(true);
    const h = setTimeout(async () => {
      try {
        const r = await api.search(t, '');
        if (!cancelled) { setItems(r.results); setIdx(0); }
      } catch {
        if (!cancelled) setItems([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 180);
    return () => { cancelled = true; clearTimeout(h); };
  }, [q]);

  useEffect(() => {
    listRef.current?.children[idx]?.scrollIntoView({ block: 'nearest' });
  }, [idx]);

  function onKeyDown(e) {
    if (e.key === 'Escape') onClose();
    else if (e.key === 'ArrowDown') { e.preventDefault(); setIdx((i) => Math.min(i + 1, items.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setIdx((i) => Math.max(i - 1, 0)); }
    else if (e.key === 'Enter' && items[idx]) onPick(items[idx]);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/50 p-4 pt-[12vh] backdrop-blur-sm" onMouseDown={onClose}>
      <div className="card pop w-full max-w-xl overflow-hidden shadow-2xl" onMouseDown={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 border-b border-line px-4">
          <Search size={16} className="text-mute" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Cari file di semua bucket (nama atau ekstensi)..."
            className="w-full bg-transparent py-4 text-sm outline-none placeholder:text-mute"
          />
          <Kbd>Esc</Kbd>
        </div>

        <div ref={listRef} className="max-h-[50vh] overflow-y-auto p-2">
          {items.map((f, i) => (
            <button
              key={f.id}
              onClick={() => onPick(f)}
              onMouseEnter={() => setIdx(i)}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left ${i === idx ? 'bg-soft' : ''}`}
            >
              <ExtBadge ext={f.ext} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-mono text-[13px]"><Highlight text={f.name} term={q} /></p>
                <p className="truncate font-mono text-[10px]" style={{ color: bucketColor(f.bucket) }}>
                  {pathOf(f)} <span className="text-mute">· {formatBytes(f.size)}</span>
                </p>
              </div>
              {i === idx && <CornerDownLeft size={14} className="text-mute" />}
            </button>
          ))}
          {q.trim() && !loading && items.length === 0 && (
            <p className="p-6 text-center text-sm text-mute">Tidak ada hasil untuk "{q.trim()}".</p>
          )}
          {!q.trim() && (
            <p className="p-6 text-center text-xs text-mute">Ketik untuk mencari. Gunakan <Kbd>↑</Kbd> <Kbd>↓</Kbd> lalu <Kbd>Enter</Kbd> untuk membuka.</p>
          )}
        </div>
      </div>
    </div>
  );
}
