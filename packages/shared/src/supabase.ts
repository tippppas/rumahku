import { createClient as _createClient } from '@supabase/supabase-js'

export function createSupabaseClient(url: string, anonKey: string) {
  return _createClient(url, anonKey, {
    auth: { persistSession: true, autoRefreshToken: true },
  })
}
