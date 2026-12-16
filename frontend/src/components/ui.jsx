import { useEffect, useRef, useState } from 'react';
import { X, CheckCircle2, AlertCircle, Info } from 'lucide-react';
import { EXT_STYLE } from '../lib/utils.js';

export function Highlight({ text, term }) {
  const t = (term || '').trim();
  if (!t) return text;
  const re = new RegExp(`(${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'ig');
  return text.split(re).map((part, i) =>
    i % 2 === 1 ? (
      <mark key={i} className="rounded bg-amber-200 px-0.5 text-slate-900">{part}</mark>
    ) : (
      <span key={i}>{part}</span>
    )
  );
}

export function ExtBadge({ ext, size = 'md' }) {
  const s = EXT_STYLE[ext] || { label: (ext || '?').toUpperCase().slice(0, 3), color: '#64748B' };
  const dim = size === 'lg' ? 'h-14 w-14 text-sm' : 'h-9 w-9 text-[10px]';
  return (
    <div
      className={`flex ${dim} shrink-0 items-center justify-center rounded-xl font-mono font-medium`}
      style={{ background: s.color + '1F', color: s.color }}
    >
      {s.label}
    </div>
  );
}

export function Kbd({ children }) {
  return (
    <kbd className="rounded-md border border-line bg-soft px-1.5 py-0.5 font-mono text-[10px] text-mute">{children}</kbd>
  );
}

export function Modal({ title, onClose, children }) {
  useEffect(() => {
    const h = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm" onMouseDown={onClose}>
      <div className="card pop w-full max-w-md p-5" onMouseDown={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-bold">{title}</h2>
          <button onClick={onClose} className="rounded-lg p-1 text-mute hover:bg-soft" aria-label="Tutup">
            <X size={16} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function PromptModal({ title, label, placeholder, hint, submitLabel = 'Simpan', onSubmit, onClose }) {
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const ref = useRef(null);
  useEffect(() => ref.current?.focus(), []);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await onSubmit(value.trim());
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        <label className="block text-xs font-semibold text-mute">{label}</label>
        <input ref={ref} className="input font-mono" value={value} placeholder={placeholder} onChange={(e) => setValue(e.target.value)} />
        {hint && !error && <p className="text-xs text-mute">{hint}</p>}
        {error && <p className="text-xs font-medium text-rose-600">{error}</p>}
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" className="btn" onClick={onClose}>Batal</button>
          <button type="submit" className="btn !border-indigo-600 !bg-indigo-600 !text-white !shadow-[0_2px_0_0_#4338ca]" disabled={busy || !value.trim()}>
            {submitLabel}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function ConfirmModal({ title, message, confirmLabel = 'Hapus', onConfirm, onClose }) {
  const [busy, setBusy] = useState(false);
  return (
    <Modal title={title} onClose={onClose}>
      <p className="text-sm text-mute">{message}</p>
      <div className="mt-4 flex justify-end gap-2">
        <button className="btn" onClick={onClose}>Batal</button>
        <button
          className="btn !border-rose-600 !bg-rose-600 !text-white !shadow-[0_2px_0_0_#9f1239]"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            await onConfirm();
          }}
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

export function Toasts({ items, dismiss }) {
  const icon = { success: <CheckCircle2 size={16} className="text-emerald-500" />, error: <AlertCircle size={16} className="text-rose-500" />, info: <Info size={16} className="text-indigo-500" /> };
  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2">
      {items.map((t) => (
        <div key={t.id} className="card pop pointer-events-auto flex items-start gap-2.5 p-3 text-sm shadow-lg">
          <span className="mt-0.5">{icon[t.type]}</span>
          <p className="flex-1 leading-snug">{t.message}</p>
          <button onClick={() => dismiss(t.id)} className="text-mute hover:text-ink" aria-label="Tutup"><X size={14} /></button>
        </div>
      ))}
    </div>
  );
}
