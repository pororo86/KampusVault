export const ACCEPT_EXT = ['.pdf', '.docx', '.xlsx', '.jpg', '.jpeg'];

export function formatBytes(b) {
  if (!b) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(Math.floor(Math.log(b) / Math.log(1024)), 3);
  const v = b / Math.pow(1024, i);
  return `${i === 0 || v >= 10 ? Math.round(v) : v.toFixed(1)} ${units[i]}`;
}

export function formatDate(iso) {
  return new Date(iso).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
}

const BUCKET_COLORS = {
  'bucket-akademik': '#6366F1', // Indigo
  'bucket-dosen': '#10B981', // Zamrud
  'bucket-materi': '#F59E0B', // Amber
  'bucket-administrasi': '#F43F5E', // Rose
  'bucket-arsip': '#8B5CF6', // Violet
};
const FALLBACK = ['#0EA5E9', '#14B8A6', '#EC4899', '#84CC16', '#F97316', '#06B6D4'];

export function bucketColor(name = '') {
  if (BUCKET_COLORS[name]) return BUCKET_COLORS[name];
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return FALLBACK[h % FALLBACK.length];
}

export const EXT_STYLE = {
  pdf: { label: 'PDF', color: '#EF4444' },
  docx: { label: 'DOC', color: '#3B82F6' },
  xlsx: { label: 'XLS', color: '#16A34A' },
  jpg: { label: 'JPG', color: '#A855F7' },
  jpeg: { label: 'JPG', color: '#A855F7' },
};

export const pathOf = (f) => `${f.bucket}/${f.folder ? f.folder + '/' : ''}`;
