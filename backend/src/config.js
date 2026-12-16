const path = require('path');
try {
  require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
} catch (_) {
  /* dotenv opsional (di Vercel env sudah tersedia) */
}

module.exports = {
  PORT: Number(process.env.PORT) || 4000,
  CORS_ORIGIN: process.env.CORS_ORIGIN || '*',
  MAX_FILE_MB: Number(process.env.MAX_FILE_MB) || 25,
  QUOTA_MB: Number(process.env.QUOTA_MB) || 1024,
  SUPABASE_URL: process.env.SUPABASE_URL,
  SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
};
