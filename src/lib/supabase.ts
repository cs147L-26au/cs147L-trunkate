// Supabase client. There is no sign-in: the app reads and writes one shared set of
// plans, reminders and settings with the anon key (see supabase/migrations).
import "react-native-url-polyfill/auto";
import { createClient } from "@supabase/supabase-js";

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!url || !anonKey) {
  throw new Error(
    "Missing EXPO_PUBLIC_SUPABASE_URL or EXPO_PUBLIC_SUPABASE_ANON_KEY. Copy .env.example to .env and fill them in.",
  );
}

export const supabase = createClient(url, anonKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

// Writes run in the background after the in-memory store updates; failures are only logged.
export function logError(what: string) {
  return ({ error }: { error: { message: string } | null }) => {
    if (error) console.warn(`Supabase: couldn't ${what}:`, error.message);
  };
}
