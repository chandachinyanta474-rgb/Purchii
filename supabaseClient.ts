import { createClient } from '@supabase/supabase-js';

// Only the publishable/legacy anon key belongs in browser code.
// Never use SUPABASE_SERVICE_ROLE_KEY or a secret key in this file.
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const publishableKey = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY) as string | undefined;

// Explicit opt-in prevents accidentally connecting this app to another Supabase project.
const purchiiBackendReady = import.meta.env.VITE_PURCHII_BACKEND_READY === 'true';
export const supabaseConfigured = purchiiBackendReady && Boolean(supabaseUrl && publishableKey);
export const supabase = supabaseConfigured
  ? createClient(supabaseUrl!, publishableKey!, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;
