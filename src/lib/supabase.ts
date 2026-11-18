// Supabase client. Every request carries the signed-in SUNET ID in an `x-sunet-id` header;
// row level security uses it to show and save only that user's rows (see supabase/migrations).
import "react-native-url-polyfill/auto";
import { createClient } from "@supabase/supabase-js";

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!url || !anonKey) {
  throw new Error(
    "Missing EXPO_PUBLIC_SUPABASE_URL or EXPO_PUBLIC_SUPABASE_ANON_KEY. Copy .env.example to .env and fill them in.",
  );
}

let sunetId = "";
export const setSunetId = (id: string) => {
  sunetId = id;
};

export const supabase = createClient(url, anonKey, {
  auth: { persistSession: false, autoRefreshToken: false },
  global: {
    fetch: (input, init) => {
      const headers = new Headers(init?.headers);
      headers.set("x-sunet-id", sunetId);
      return fetch(input, { ...init, headers });
    },
  },
});

// Writes run in the background after the in-memory store updates; failures are only logged.
export function logError(what: string) {
  return ({ error }: { error: { message: string } | null }) => {
    if (error) console.warn(`Supabase: couldn't ${what}:`, error.message);
  };
}
