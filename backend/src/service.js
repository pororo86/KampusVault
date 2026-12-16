/**
 * Logika Bucket Storage di atas Supabase Storage.
 *  - Bucket KampusVault  = bucket Supabase (publik, untuk pratinjau/unduh)
 *  - Folder              = prefix; dibuat dengan file penanda ".emptyFolderPlaceholder"
 *  - File                = object di <bucket>/<folder>/<nama>
 * Tidak memakai database: seluruh data dibaca langsung dari Supabase Storage.
 */
const path = require('path');
const { getClient } = require('./supabase');
const { MAX_FILE_MB, QUOTA_MB } = require('./config');
const { HttpError } = require('./errors');

const BUCKET_RE = /^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/;
const FOLDER_RE = /^[A-Za-z0-9][A-Za-z0-9_-]{0,59}$/;
const PLACEHOLDER = '.emptyFolderPlaceholder';

const MIME = {
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
};
const ALLOWED_EXT = Object.keys(MIME);

const DEFAULTS = {
  'bucket-akademik': ['Data_Mahasiswa', 'Data_Nilai', 'Kartu_Rencana_Studi', 'Transkrip_Nilai'],
  'bucket-dosen': ['Data_Dosen', 'RPS', 'Materi_Pengajaran'],
  'bucket-materi': ['Slide_Perkuliahan', 'Modul_Praktikum', 'Bahan_Ajar'],
  'bucket-administrasi': ['Surat_Masuk', 'Surat_Keluar', 'Laporan_Keuangan'],
  'bucket-arsip': ['Arsip_2024', 'Arsip_2025', 'Arsip_2026'],
};
const ORDER = Object.keys(DEFAULTS);

const storage = () => getClient().storage;
async function logActivity(eventType, bucketName = null, filePath = null, details = {}) {
  const { error } = await getClient().from('activity_logs').insert({
    event_type: eventType,
    bucket_name: bucketName,
    file_path: filePath,
    details,
  });

  if (error) {
    console.error('[ACTIVITY LOG ERROR]', error.message);
  }
}

function check(error, fallback = 'Gagal mengakses Supabase Storage.') {
  if (!error) return;
  const msg = String(error.message || '');
  if (/not found/i.test(msg) || String(error.statusCode) === '404') throw new HttpError(404, 'Bucket atau folder tidak ditemukan.');
  console.error('Supabase error:', error);
  throw new HttpError(500, `${fallback} (${msg})`, true);
}

/* ---------- validasi ---------- */
function assertBucket(name) {
  if (!BUCKET_RE.test(String(name || ''))) {
    throw new HttpError(400, 'Nama bucket harus huruf kecil, angka, atau tanda hubung (3-63 karakter), tanpa spasi. Contoh: bucket-praktikum');
  }
  return name;
}
function assertFolder(name) {
  if (!FOLDER_RE.test(String(name || ''))) {
    throw new HttpError(400, 'Nama folder hanya boleh huruf, angka, garis bawah, atau tanda hubung (tanpa spasi, maks. 60 karakter).');
  }
  return name;
}
const extOf = (name) => path.extname(name).slice(1).toLowerCase();

function cleanName(original) {
  let n = path.basename(String(original || '').replace(/\\/g, '/'));
  n = n
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, '_')
    .replace(/[^A-Za-z0-9._()-]/g, '_')
    .replace(/^\.+/, '');
  return n || 'file';
}

/* ---------- pembacaan Storage ---------- */
async function listDir(bucket, prefix) {
  const { data, error } = await storage()
    .from(bucket)
    .list(prefix, {
      limit: 1000,
      sortBy: { column: 'created_at', order: 'desc' },
    });
  check(error);
  return data || [];
}
const isFile = (i) => i.id !== null && i.id !== undefined && i.name !== PLACEHOLDER;

function record(bucket, folder, item) {
  const p = folder ? `${folder}/${item.name}` : item.name;
  const bucketApi = storage().from(bucket);
  const ext = extOf(item.name);
  return {
    id: `${bucket}/${p}`,
    bucket,
    folder,
    name: item.name,
    path: p,
    size: (item.metadata && item.metadata.size) || 0,
    ext,
    mime: MIME[ext] || (item.metadata && item.metadata.mimetype) || 'application/octet-stream',
    uploadedAt: item.created_at || item.updated_at || new Date().toISOString(),
    url: bucketApi.getPublicUrl(p).data.publicUrl,
    downloadUrl: bucketApi.getPublicUrl(p, { download: item.name }).data.publicUrl,
  };
}

async function walkBucket(bucket) {
  const root = await listDir(bucket, '');
  const rootFiles = root.filter(isFile).map((i) => record(bucket, '', i));
  const folders = await Promise.all(
    root
      .filter((i) => i.id === null || i.id === undefined)
      .map(async (f) => ({
        name: f.name,
        files: (await listDir(bucket, f.name)).filter(isFile).map((i) => record(bucket, f.name, i)),
      })),
  );
  folders.sort((a, b) => a.name.localeCompare(b.name));
  return { rootFiles, folders };
}

async function bucketNames() {
  const { data, error } = await storage().listBuckets();
  check(error);
  return (data || [])
    .map((b) => b.name)
    .filter((n) => BUCKET_RE.test(n))
    .sort((a, b) => {
      const ia = ORDER.indexOf(a),
        ib = ORDER.indexOf(b);
      if (ia !== -1 || ib !== -1) return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
      return a.localeCompare(b);
    });
}

const sum = (files) => files.reduce((s, f) => s + f.size, 0);

/* ---------- overview (sidebar + telemetri) ---------- */
async function overview() {
  const names = await bucketNames();
  const walked = await Promise.all(names.map(async (name) => ({ name, ...(await walkBucket(name)) })));
  const buckets = walked.map((w) => {
    const files = [...w.rootFiles, ...w.folders.flatMap((f) => f.files)];
    return { name: w.name, fileCount: files.length, folderCount: w.folders.length, size: sum(files) };
  });
  return {
    buckets,
    stats: {
      bucketCount: buckets.length,
      folderCount: buckets.reduce((s, b) => s + b.folderCount, 0),
      fileCount: buckets.reduce((s, b) => s + b.fileCount, 0),
      totalSize: buckets.reduce((s, b) => s + b.size, 0),
      quota: QUOTA_MB * 1024 * 1024,
      perBucket: buckets.map((b) => ({ name: b.name, size: b.size, fileCount: b.fileCount })),
    },
  };
}

/* ---------- bucket ---------- */
async function createBucket(name) {
  name = assertBucket(String(name || '').trim());
  if ((await bucketNames()).includes(name)) throw new HttpError(409, `Bucket "${name}" sudah ada.`);
  const { error } = await storage().createBucket(name, { public: true, fileSizeLimit: MAX_FILE_MB * 1024 * 1024 });
  check(error, 'Gagal membuat bucket.');
  return { name, fileCount: 0, folderCount: 0, size: 0 };
}

async function deleteBucket(name) {
  assertBucket(name);
  const e1 = (await storage().emptyBucket(name)).error;
  check(e1, 'Gagal mengosongkan bucket.');
  const e2 = (await storage().deleteBucket(name)).error;
  check(e2, 'Gagal menghapus bucket.');
}

/* ---------- folder ---------- */
async function contents(bucket, folder) {
  assertBucket(bucket);
  if (!folder) {
    const w = await walkBucket(bucket);
    return {
      bucket,
      folder: '',
      folders: w.folders.map((f) => ({ name: f.name, fileCount: f.files.length, size: sum(f.files) })),
      files: w.rootFiles,
    };
  }
  assertFolder(folder);
  const files = (await listDir(bucket, folder)).filter(isFile).map((i) => record(bucket, folder, i));
  return { bucket, folder, folders: [], files };
}

async function createFolder(bucket, name) {
  assertBucket(bucket);
  name = assertFolder(String(name || '').trim());

  const root = await listDir(bucket, '');
  if (root.some((i) => i.name === name)) {
    throw new HttpError(409, `Folder "${name}" sudah ada.`);
  }

  const { error } = await storage().from(bucket).upload(`${name}/${PLACEHOLDER}`, Buffer.alloc(0), {
    contentType: 'text/plain',
    upsert: true,
  });

  check(error, 'Gagal membuat folder.');

  // Catat folder ke PostgreSQL.
  const { data: category, error: categoryError } = await getClient().from('categories').select('id').eq('bucket_name', bucket).single();

  if (categoryError || !category) {
    throw new HttpError(500, 'Kategori bucket tidak ditemukan.');
  }

  const { error: folderError } = await getClient().from('folders').upsert(
    {
      category_id: category.id,
      name,
      folder_path: name,
    },
    { onConflict: 'category_id,folder_path' },
  );

  if (folderError) {
    console.error('Gagal mencatat folder:', folderError);
    throw new HttpError(500, 'Folder dibuat di Storage, tetapi gagal dicatat di PostgreSQL.');
  }

  return { name, fileCount: 0, size: 0 };
}

async function deleteFolder(bucket, folder) {
  assertBucket(bucket);
  assertFolder(folder);

  // Pastikan kategori bucket tersedia di PostgreSQL.
  const { data: category, error: categoryError } = await getClient().from('categories').select('id').eq('bucket_name', bucket).single();

  if (categoryError || !category) {
    throw new HttpError(500, 'Kategori bucket tidak ditemukan.');
  }

  // Kumpulkan seluruh objek Storage, termasuk placeholder
  // dan file di dalam subfolder.
  const objectPaths = [];

  async function collectObjects(prefix) {
    const items = await listDir(bucket, prefix);

    for (const item of items) {
      const itemPath = `${prefix}/${item.name}`;

      if (item.id === null || item.id === undefined) {
        await collectObjects(itemPath);
      } else {
        objectPaths.push(itemPath);
      }
    }
  }

  await collectObjects(folder);

  // Hapus objek Storage dalam kelompok.
  for (let i = 0; i < objectPaths.length; i += 100) {
    const batch = objectPaths.slice(i, i + 100);

    const { error } = await storage().from(bucket).remove(batch);

    check(error, 'Gagal menghapus isi folder dari Storage.');
  }

  // Escape karakter khusus untuk pola LIKE PostgreSQL.
  const escapedFolder = folder.replace(/[\\%_]/g, '\\$&');

  // Hapus metadata file di dalam folder dan subfolder.
  const { error: fileError } = await getClient().from('files').delete().eq('category_id', category.id).like('storage_path', `${escapedFolder}/%`);

  if (fileError) {
    console.error('Gagal menghapus metadata file:', fileError);
    throw new HttpError(500, 'Isi Storage terhapus, tetapi metadata file gagal dihapus.');
  }

  // Hapus metadata subfolder terlebih dahulu.
  const { error: childFolderError } = await getClient().from('folders').delete().eq('category_id', category.id).like('folder_path', `${escapedFolder}/%`);

  if (childFolderError) {
    console.error('Gagal menghapus metadata subfolder:', childFolderError);
    throw new HttpError(500, 'Metadata subfolder gagal dihapus.');
  }

  // Hapus metadata folder utama.
  const { error: folderError } = await getClient().from('folders').delete().eq('category_id', category.id).eq('folder_path', folder);

  if (folderError) {
    console.error('Gagal menghapus metadata folder:', folderError);
    throw new HttpError(500, 'Metadata folder gagal dihapus.');
  }
}

async function finalizeUpload(bucket, filePath) {
  assertBucket(bucket);

  if (typeof filePath !== 'string' || !filePath || filePath.startsWith('/') || filePath.includes('\\') || filePath.split('/').some((part) => !part || part === '.' || part === '..')) {
    throw new HttpError(400, 'Path file tidak valid.');
  }

  const parts = filePath.split('/');
  const filename = parts.pop();
  const folder = parts.join('/');

  if (!filename || filename === PLACEHOLDER) {
    throw new HttpError(400, 'Nama file tidak valid.');
  }

  if (parts.some((part) => !FOLDER_RE.test(part))) {
    throw new HttpError(400, 'Path folder tidak valid.');
  }

  const items = await listDir(bucket, folder);
  const item = items.find((entry) => isFile(entry) && entry.name === filename);

  if (!item) {
    throw new HttpError(404, 'File belum ditemukan di Storage.');
  }

  const { data: category, error: categoryError } = await getClient().from('categories').select('id').eq('bucket_name', bucket).single();

  if (categoryError || !category) {
    throw new HttpError(500, 'Kategori bucket tidak ditemukan di PostgreSQL.');
  }

  let folderId = null;

  if (folder) {
    const { data: folderRecord, error: folderError } = await getClient().from('folders').select('id').eq('category_id', category.id).eq('folder_path', folder).maybeSingle();

    if (folderError) {
      throw new HttpError(500, 'Gagal mencari metadata folder.');
    }

    folderId = folderRecord ? folderRecord.id : null;
  }

  const metadata = item.metadata || {};
  const extension = extOf(filename);

  const { data, error } = await getClient()
    .from('files')
    .upsert(
      {
        category_id: category.id,
        folder_id: folderId,
        name: filename,
        storage_path: filePath,
        mime_type: metadata.mimetype || metadata.contentType || MIME[extension] || null,
        extension: extension || null,
        size_bytes: Number(metadata.size) || 0,
        uploaded_at: item.created_at || item.updated_at || new Date().toISOString(),
      },
      { onConflict: 'category_id,storage_path' },
    )
    .select('id,name,storage_path')
    .single();

  if (error) {
    console.error('Gagal menyimpan metadata upload:', error);
    throw new HttpError(500, 'File tersimpan di Storage, tetapi metadata gagal dicatat.');
  }

  await logActivity('upload', bucket, filePath, {
    file_name: filename,
    file_size: Number(metadata.size) || 0,
    extension: extension || null,
  });

  return data;
}

/* ---------- file ---------- */
async function signUpload(bucket, folder, filename, size) {
  assertBucket(bucket);
  if (folder) assertFolder(folder);
  const name = cleanName(filename);
  if (!ALLOWED_EXT.includes(extOf(name))) {
    throw new HttpError(400, `Format "${name}" tidak didukung. Hanya PDF, DOCX, XLSX, JPG/JPEG.`);
  }
  if (Number(size) > MAX_FILE_MB * 1024 * 1024) throw new HttpError(400, `Ukuran file melebihi ${MAX_FILE_MB} MB.`);

  const existing = new Set((await listDir(bucket, folder || '')).map((i) => i.name));
  const ext = path.extname(name);
  const base = path.basename(name, ext);
  let unique = name;
  for (let i = 1; existing.has(unique); i++) unique = `${base}_(${i})${ext}`;

  const filePath = folder ? `${folder}/${unique}` : unique;
  const { data, error } = await storage().from(bucket).createSignedUploadUrl(filePath);
  check(error, 'Gagal menyiapkan unggahan.');
  return { name: unique, path: filePath, token: data.token, contentType: MIME[extOf(unique)] };
}

async function deleteFile(bucket, filePath) {
  assertBucket(bucket);

  if (!filePath || filePath.startsWith('/') || filePath.includes('\\') || filePath.split('/').some((part) => !part || part === '.' || part === '..')) {
    throw new HttpError(400, 'Path file tidak valid.');
  }

  // Hapus file dari Storage terlebih dahulu.
  const { error } = await storage().from(bucket).remove([filePath]);
  check(error, 'Gagal menghapus file.');

  // Hapus metadata dari PostgreSQL.
  const { data: category, error: categoryError } = await getClient().from('categories').select('id').eq('bucket_name', bucket).single();

  if (categoryError || !category) {
    throw new HttpError(500, 'Kategori bucket tidak ditemukan.');
  }

  const { error: dbError } = await getClient().from('files').delete().eq('category_id', category.id).eq('storage_path', filePath);

  if (dbError) {
    console.error('Gagal menghapus metadata file:', dbError);
    throw new HttpError(500, 'File terhapus dari Storage, tetapi metadata gagal dihapus.');
  }
}

/* ---------- pencarian ---------- */
async function search(q, bucket) {
  const raw = String(q || '')
    .trim()
    .toLowerCase();
  if (!raw) return [];
  const extTerm = raw.replace(/^\./, '');
  const names = bucket ? [assertBucket(bucket)] : await bucketNames();
  const walked = await Promise.all(names.map((n) => walkBucket(n)));
  return walked
    .flatMap((w) => [...w.rootFiles, ...w.folders.flatMap((f) => f.files)])
    .filter((f) => f.name.toLowerCase().includes(raw) || f.ext === extTerm)
    .sort((a, b) => a.name.toLowerCase().indexOf(raw) - b.name.toLowerCase().indexOf(raw) || a.name.localeCompare(b.name))
    .slice(0, 100);
}

/* ---------- 5 bucket bawaan ---------- */
async function seed() {
  const existing = new Set(await bucketNames());
  let created = 0;
  for (const [bucket, folders] of Object.entries(DEFAULTS)) {
    if (!existing.has(bucket)) {
      const { error } = await storage().createBucket(bucket, { public: true, fileSizeLimit: MAX_FILE_MB * 1024 * 1024 });
      check(error, 'Gagal membuat bucket bawaan.');
      created++;
    }
    const current = new Set((await listDir(bucket, '')).map((i) => i.name));
    await Promise.all(
      folders
        .filter((f) => !current.has(f))
        .map(async (f) => {
          const { error } = await storage().from(bucket).upload(`${f}/${PLACEHOLDER}`, Buffer.alloc(0), {
            contentType: 'text/plain',
            upsert: true,
          });
          check(error, 'Gagal membuat folder bawaan.');
        }),
    );
  }
  return { created };
}

module.exports = { overview, createBucket, deleteBucket, contents, createFolder, deleteFolder, signUpload, finalizeUpload, deleteFile, search, seed, ALLOWED_EXT, DEFAULTS };
