import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = "https://ruzgvfzbgsnhvlekpwbd.supabase.co";
const SUPABASE_KEY = "sb_publishable_GbexSAbec7tbrdGlAsqsdA_4Z-bQ6gn";

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
