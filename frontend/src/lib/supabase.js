import { createClient } from '@supabase/supabase-js';

let client;
export function getSupabase() {
  if (!client) {
    const url = import.meta.env.VITE_SUPABASE_URL;
    const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
    if (!url || !key) throw new Error('VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY belum diisi.');
    client = createClient(url, key, { auth: { persistSession: false } });
  }
  return client;
}
