import { createClient } from "@supabase/supabase-js";

const envUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
const envKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim();

const supabaseUrl =
  envUrl && /^https?:\/\//i.test(envUrl)
    ? envUrl
    : "https://ruzgvfzbgsnhvlekpwbd.supabase.co";

const supabaseAnonKey = envKey || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJ1emd2ZnpiZ3NuaHZsZWtwd2JkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc3ODA0MjIsImV4cCI6MjExMzM1NjQyMn0.zR2UHI7hR_gzrP5XqVSNEdAEXa-Zwips-DpU1Rez1pU";

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
