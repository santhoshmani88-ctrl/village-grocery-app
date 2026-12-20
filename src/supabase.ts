import { createClient } from "@supabase/supabase-js";

const envUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
const envKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim();

const supabaseUrl =
  envUrl && /^https?:\/\//i.test(envUrl)
    ? envUrl
    : "https://ruzgvfzbgsnhvlekpwbd.supabase.co";

const supabaseAnonKey = envKey || "PASTE_YOUR_EXACT_SUPABASE_ANON_KEY_HERE";

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
