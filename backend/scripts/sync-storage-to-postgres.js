
const { getClient } = require('../src/supabase');
const path = require('path');

const PAGE_SIZE = 1000;
const PLACEHOLDER = '.emptyFolderPlaceholder';

const BUCKETS = [
  'bucket-akademik',
  'bucket-dosen',
  'bucket-materi',
  'bucket-administrasi',
  'bucket-arsip',
];

const db = getClient();

const totals = {
  folders: 0,
  files: 0,
};

async function listAll(bucket, prefix = '') {
  const allItems = [];
  let offset = 0;

  while (true) {
    const { data, error } = await db.storage
      .from(bucket)
      .list(prefix, {
        limit: PAGE_SIZE,
        offset,
        sortBy: { column: 'name', order: 'asc' },
      });

    if (error) {
      throw new Error(
        `Gagal membaca ${bucket}/${prefix}: ${error.message}`
      );
    }

    const items = data || [];
    allItems.push(...items);

    if (items.length < PAGE_SIZE) break;
    offset += PAGE_SIZE;
  }

  return allItems;
}

async function upsertFolder(categoryId, folderPath) {
  const folderName = folderPath.split('/').pop();

  const { data, error } = await db
    .from('folders')
    .upsert(
      {
        category_id: categoryId,
        name: folderName,
        folder_path: folderPath,
      },
      {
        onConflict: 'category_id,folder_path',
      }
    )
    .select('id')
    .single();

  if (error) {
    throw new Error(
      `Gagal menyimpan folder ${folderPath}: ${error.message}`
    );
  }

  return data.id;
}

async function syncDirectory(bucket, categoryId, prefix = '', parentFolderId = null) {
  const items = await listAll(bucket, prefix);
  const fileRows = [];

  for (const item of items) {
    if (item.name === PLACEHOLDER) continue;

    const currentPath = prefix
      ? `${prefix}/${item.name}`
      : item.name;

    // Folder Storage biasanya memiliki id null.
    const isDirectory = item.id === null || item.id === undefined;

    if (isDirectory) {
      const folderId = await upsertFolder(categoryId, currentPath);
      totals.folders++;

      console.log(`  [FOLDER] ${currentPath}`);

      await syncDirectory(
        bucket,
        categoryId,
        currentPath,
        folderId
      );

      continue;
    }

    const metadata = item.metadata || {};
    const extension = path.extname(item.name).replace(/^\./, '');

    fileRows.push({
      category_id: categoryId,
      folder_id: parentFolderId,
      name: item.name,
      storage_path: currentPath,
      mime_type: metadata.mimetype || metadata.contentType || null,
      extension: extension ? extension.toLowerCase() : null,
      size_bytes: Number(metadata.size) || 0,
      uploaded_at: item.created_at || item.updated_at || null,
    });
  }

  // Simpan metadata file dalam kelompok agar lebih efisien.
  for (let i = 0; i < fileRows.length; i += 200) {
    const batch = fileRows.slice(i, i + 200);

    const { error } = await db
      .from('files')
      .upsert(batch, {
        onConflict: 'category_id,storage_path',
      });

    if (error) {
      throw new Error(
        `Gagal menyimpan file pada ${bucket}/${prefix}: ${error.message}`
      );
    }

    totals.files += batch.length;
  }

  for (const file of fileRows) {
    console.log(`  [FILE] ${file.storage_path}`);
  }
}

async function main() {
  console.log('Memulai sinkronisasi Storage ke PostgreSQL...\n');

  const { data: categories, error } = await db
    .from('categories')
    .select('id,bucket_name');

  if (error) {
    throw new Error(`Gagal membaca categories: ${error.message}`);
  }

  const categoryMap = new Map(
    categories.map(category => [
      category.bucket_name,
      category.id,
    ])
  );

  for (const bucket of BUCKETS) {
    const categoryId = categoryMap.get(bucket);

    if (!categoryId) {
      throw new Error(
        `Kategori untuk bucket ${bucket} tidak ditemukan di tabel categories.`
      );
    }

    console.log(`\nMemproses ${bucket}...`);

    await syncDirectory(bucket, categoryId);

    console.log(`Selesai memproses ${bucket}.`);
  }

  console.log('\n================================');
  console.log('SINKRONISASI SELESAI');
  console.log(`Total folder : ${totals.folders}`);
  console.log(`Total file   : ${totals.files}`);
  console.log('================================');
}

main().catch(error => {
  console.error('\nSINKRONISASI GAGAL:');
  console.error(error.message);
  process.exitCode = 1;
});
