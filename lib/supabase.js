import { createClient } from "@supabase/supabase-js";

const key =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  key
);