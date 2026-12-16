import { getSupabase } from './supabase.js';

const BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

async function request(path, options = {}) {
  let res;
  try {
    res = await fetch(`${BASE}/api${path}`, options);
  } catch {
    throw new Error('Tidak dapat terhubung ke server.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Terjadi kesalahan (${res.status})`);
  return data;
}

const json = (method, body) => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

export const api = {
  overview: () => request('/overview'),
  seed: () => request('/seed', { method: 'POST' }),
  createBucket: (name) => request('/buckets', json('POST', { name })),
  deleteBucket: (bucket) => request(`/buckets/${bucket}`, { method: 'DELETE' }),
  contents: (bucket, folder) => request(`/buckets/${bucket}/contents?folder=${encodeURIComponent(folder || '')}`),
  createFolder: (bucket, name) => request(`/buckets/${bucket}/folders`, json('POST', { name })),
  deleteFolder: (bucket, name) => request(`/buckets/${bucket}/folders/${encodeURIComponent(name)}`, { method: 'DELETE' }),
  deleteFile: (f) => request(`/files?bucket=${encodeURIComponent(f.bucket)}&path=${encodeURIComponent(f.path)}`, { method: 'DELETE' }),
  search: (q, bucket) => request(`/search?q=${encodeURIComponent(q)}&bucket=${encodeURIComponent(bucket || '')}`),

  // 1) minta signed URL ke backend, 2) kirim file langsung ke Supabase Storage

  async upload(bucket, folder, files, onProgress) {
    const supabase = getSupabase();
    const saved = [];
    onProgress(0);

    for (let i = 0; i < files.length; i++) {
      const f = files[i];

      // 1. Minta signed URL ke backend.
      const s = await request(
        `/buckets/${bucket}/upload-url`,
        json('POST', {
          folder,
          filename: f.name,
          size: f.size,
        }),
      );

      // 2. Upload file langsung ke Supabase Storage.
      const { error } = await supabase.storage.from(bucket).uploadToSignedUrl(s.path, s.token, f, {
        contentType: s.contentType,
      });

      if (error) {
        throw new Error(`Gagal mengunggah ${f.name}: ${error.message}`);
      }

      // 3. Konfirmasi ke backend agar metadata masuk PostgreSQL.
      await request(
        `/buckets/${bucket}/finalize-upload`,
        json('POST', {
          path: s.path,
        }),
      );

      saved.push(s.name);
      onProgress(Math.round(((i + 1) / files.length) * 100));
    }

    return { files: saved };
  },
};
