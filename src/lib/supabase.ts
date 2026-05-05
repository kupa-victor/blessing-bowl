import { createClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_URL !== '') ? import.meta.env.VITE_SUPABASE_URL : 'https://xtwqllbnfxcqasnejkiu.supabase.co';
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY && import.meta.env.VITE_SUPABASE_ANON_KEY !== '') ? import.meta.env.VITE_SUPABASE_ANON_KEY : 'sb_publishable_2TC2EVO42HI3m9LnWIVPFA_V_Dt_6_t';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export const isSupabaseConfigured = !!(supabaseUrl && supabaseAnonKey && !supabaseUrl.includes('placeholder') && !supabaseAnonKey.includes('placeholder'));
