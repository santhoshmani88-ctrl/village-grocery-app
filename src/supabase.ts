import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = "https://ruzgvfzbgsnhvlekpwbd.supabase.co";
const SUPABASE_KEY = "dafcceeb-0d3d-4562-95d2-0c2efc89078b";

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
