import { createClient } from "@supabase/supabase-js";

const envUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
const envKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim();

const supabaseUrl =
  envUrl && /^https?:\/\//i.test(envUrl)
    ? envUrl
    : "https://ruzgvfzbgsnhvlekpwbd.supabase.co";

const supabaseAnonKey = envKey || "sb_publishable_GbexSAhec7tbrdGlAsqsdA_4Z-bQ6gn";

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
