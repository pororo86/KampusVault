const express = require('express');
const svc = require('./service');

const router = express.Router();
const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);

router.get('/health', (req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));

router.get(
  '/overview',
  wrap(async (req, res) => res.json(await svc.overview())),
);

router.post(
  '/buckets',
  wrap(async (req, res) => res.status(201).json(await svc.createBucket(req.body && req.body.name))),
);
router.delete(
  '/buckets/:bucket',
  wrap(async (req, res) => {
    await svc.deleteBucket(req.params.bucket);
    res.json({ ok: true });
  }),
);

router.get(
  '/buckets/:bucket/contents',
  wrap(async (req, res) => res.json(await svc.contents(req.params.bucket, req.query.folder || ''))),
);
router.post(
  '/buckets/:bucket/folders',
  wrap(async (req, res) => res.status(201).json(await svc.createFolder(req.params.bucket, req.body && req.body.name))),
);
// Langkah 2 unggahan: konfirmasi dan simpan metadata ke PostgreSQL
router.post(
  '/buckets/:bucket/finalize-upload',
  wrap(async (req, res) => {
    const { path: filePath } = req.body || {};

    const result = await svc.finalizeUpload(req.params.bucket, filePath);

    res.status(201).json({
      success: true,
      message: 'Metadata file berhasil disimpan.',
      file: result,
    });
  }),
);
router.delete(
  '/buckets/:bucket/folders/:folder',
  wrap(async (req, res) => {
    await svc.deleteFolder(req.params.bucket, req.params.folder);
    res.json({ ok: true });
  }),
);

// Langkah 1 unggahan: minta signed upload URL; browser lalu mengirim file langsung ke Supabase
router.post(
  '/buckets/:bucket/upload-url',
  wrap(async (req, res) => {
    const { folder, filename, size } = req.body || {};
    res.json(await svc.signUpload(req.params.bucket, folder || '', filename, size));
  }),
);

router.delete(
  '/files',
  wrap(async (req, res) => {
    await svc.deleteFile(req.query.bucket, req.query.path);
    res.json({ ok: true });
  }),
);

router.get(
  '/search',
  wrap(async (req, res) => {
    const results = await svc.search(req.query.q, req.query.bucket || '');
    res.json({ query: req.query.q || '', count: results.length, results });
  }),
);

router.post(
  '/seed',
  wrap(async (req, res) => res.json(await svc.seed())),
);

module.exports = router;
