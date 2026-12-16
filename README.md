# KampusVault - Simulasi Cloud Bucket Storage (Vercel + Supabase)

Aplikasi web Bucket Storage untuk institusi pendidikan (UAS Cloud Computing).

| Komponen | Teknologi | Lokasi |
|---|---|---|
| Frontend | React (Vite) + Tailwind + Lucide, di-deploy ke **Vercel** | `frontend/` |
| Backend | Node.js + Express (serverless di **Vercel**) | `backend/` |
| Penyimpanan | **Supabase Storage** (bucket asli, publik) | cloud |

## Arsitektur
```
Browser (React)
   |-- 1. kelola bucket/folder, cari, hapus, minta signed URL --> Backend Express (Vercel)
   |                                                                 |  service_role key (rahasia)
   |                                                                 v
   |-- 2. kirim file langsung (signed upload URL) --------------> Supabase Storage
   |<-- 3. pratinjau / unduh lewat public URL ------------------- (bucket-akademik, bucket-dosen, ...)
```
- Bucket KampusVault = bucket Supabase. Folder = prefix (`Folder/.emptyFolderPlaceholder`). Tidak perlu database.
- File dikirim langsung dari browser ke Supabase, jadi tidak terkena batas body 4,5 MB milik Vercel.
- Ekstensi `.pdf .docx .xlsx .jpg .jpeg` divalidasi di frontend dan backend; browser tidak bisa mengunggah tanpa signed URL dari backend.

## 1. Siapkan Supabase
1. Buat project di https://supabase.com (gratis).
2. Buka **Project Settings > API**, salin:
   - **Project URL** -> `SUPABASE_URL` / `VITE_SUPABASE_URL`
   - **anon public key** -> `VITE_SUPABASE_ANON_KEY` (aman di frontend)
   - **service_role key** -> `SUPABASE_SERVICE_ROLE_KEY` (RAHASIA, hanya untuk backend)
3. Tidak perlu membuat bucket manual: aplikasi membuatnya lewat tombol **Buat 5 bucket bawaan**.

## 2. Jalankan lokal
```bash
npm run install:all
cp backend/.env.example backend/.env       # isi SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY
cp frontend/.env.example frontend/.env     # isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY (VITE_API_URL kosongkan)
npm run dev:backend      # http://localhost:4000
npm run dev:frontend     # http://localhost:5173
```
Buka `http://localhost:5173`, klik **Buat 5 bucket bawaan**.

## 3. Deploy ke Vercel (dua project dari repo yang sama)
Push folder ini ke GitHub, lalu di Vercel buat **dua project** (Add New > Project > pilih repo yang sama).

**A. Backend** - *Root Directory:* `backend`
Environment Variables: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `CORS_ORIGIN` (isi `*` dulu, nanti ganti domain frontend), `MAX_FILE_MB=25`.
Setelah deploy, cek `https://<backend>.vercel.app/api/health` harus menampilkan `{"status":"ok"}`.

**B. Frontend** - *Root Directory:* `frontend` (Framework Preset: Vite)
Environment Variables:
- `VITE_API_URL` = `https://<backend>.vercel.app`
- `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`

Deploy, buka URL frontend dari perangkat lain (akses publik), lalu klik **Buat 5 bucket bawaan**.
Setiap mengubah environment variable, lakukan **Redeploy**.

Alternatif via CLI: `npm i -g vercel`, lalu `cd backend && vercel --prod` dan `cd frontend && vercel --prod`.

## Checklist pengujian + screenshot laporan
| Tahap | Yang diuji | Bukti |
|---|---|---|
| 1. Bucket (15%) | 5 bucket di sidebar; juga tampil di Supabase > Storage | screenshot app + dashboard Supabase |
| 2. Folder (20%) | folder tiap bucket sesuai soal; masuk folder + breadcrumb | screenshot per bucket |
| 3. Upload (15%) | minimal 3 file (PDF/DOCX/XLSX/JPG) per bucket di folder yang sesuai | screenshot daftar file + Supabase |
| 4. Pencarian (20%) | cari nama file, coba `Ctrl + K`, hasil cocok dengan kata kunci | screenshot hasil |
| 5. Deploy (30%) | akses URL Vercel publik; `/api/health`; deployment Vercel "Ready" | screenshot browser + dashboard Vercel |

## API ringkas
`GET /api/overview` · `POST /api/seed` · `POST /api/buckets` · `DELETE /api/buckets/:bucket` · `GET /api/buckets/:bucket/contents?folder=` · `POST /api/buckets/:bucket/folders` · `DELETE /api/buckets/:bucket/folders/:folder` · `POST /api/buckets/:bucket/upload-url` · `DELETE /api/files?bucket=&path=` · `GET /api/search?q=&bucket=` · `GET /api/health`

## Catatan
- Nama file dinormalisasi saat unggah (spasi menjadi `_`, karakter khusus dibuang) karena Supabase membatasi karakter pada nama object.
- Bucket bersifat publik agar pratinjau/unduh mudah. Siapa pun yang tahu URL file dapat membukanya; untuk data sensitif nyata gunakan bucket privat + signed URL.
- Satu tingkat folder per bucket (`bucket / folder`), sesuai kebutuhan soal.
