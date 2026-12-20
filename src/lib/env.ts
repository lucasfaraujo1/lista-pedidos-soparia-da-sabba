export const APP_NAME =
  (import.meta.env.VITE_APP_NAME as string | undefined)?.trim() ||
  'Soparia da Sabba';

export const SUPABASE_URL =
  (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || '';

export const SUPABASE_ANON_KEY =
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || '';

export const IS_DEMO_MODE = !SUPABASE_URL || !SUPABASE_ANON_KEY;
