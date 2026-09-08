import { createClient, SupabaseClient } from "@supabase/supabase-js";

// Read Supabase credentials from environment or runtime config
const metaEnv = typeof import.meta !== "undefined" ? (import.meta as any).env : {};
const procEnv = typeof process !== "undefined" ? process.env : {};

const envUrl = metaEnv?.VITE_SUPABASE_URL || procEnv?.VITE_SUPABASE_URL || procEnv?.SUPABASE_URL || "";
const envKey = metaEnv?.VITE_SUPABASE_ANON_KEY || procEnv?.VITE_SUPABASE_ANON_KEY || procEnv?.SUPABASE_ANON_KEY || procEnv?.SUPABASE_SERVICE_ROLE_KEY || "";

// Allow runtime override via localStorage for convenient testing/demo if needed
export function getRuntimeSupabaseConfig(): { url: string; anonKey: string; isConfigured: boolean } {
  let storedUrl = "";
  let storedKey = "";
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      storedUrl = localStorage.getItem("kitchen_supabase_url") || "";
      storedKey = localStorage.getItem("kitchen_supabase_anon_key") || "";
    }
  } catch {
    // Ignore localStorage access errors
  }

  const url = (storedUrl || envUrl || "").trim();
  const anonKey = (storedKey || envKey || "").trim();
  const isConfigured = Boolean(url && anonKey && url.startsWith("http"));

  return { url, anonKey, isConfigured };
}

export function saveRuntimeSupabaseConfig(url: string, anonKey: string): void {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      if (url.trim()) {
        localStorage.setItem("kitchen_supabase_url", url.trim());
      } else {
        localStorage.removeItem("kitchen_supabase_url");
      }
      if (anonKey.trim()) {
        localStorage.setItem("kitchen_supabase_anon_key", anonKey.trim());
      } else {
        localStorage.removeItem("kitchen_supabase_anon_key");
      }
    }
    // Recreate client instance
    initSupabaseClient();
  } catch (e) {
    console.error("Failed to save Supabase config:", e);
  }
}

export const setRuntimeSupabaseConfig = saveRuntimeSupabaseConfig;

let cachedClient: SupabaseClient | null = null;

export function initSupabaseClient(): SupabaseClient | null {
  const { url, anonKey, isConfigured } = getRuntimeSupabaseConfig();
  if (!isConfigured) {
    cachedClient = null;
    return null;
  }

  try {
    cachedClient = createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
      realtime: {
        params: {
          eventsPerSecond: 10,
        },
      },
    });
    return cachedClient;
  } catch (err) {
    console.error("Error creating Supabase client:", err);
    cachedClient = null;
    return null;
  }
}

export function getSupabase(): SupabaseClient | null {
  if (!cachedClient) {
    return initSupabaseClient();
  }
  return cachedClient;
}

export async function checkSupabaseConnection(): Promise<{ ok: boolean; message: string }> {
  const client = getSupabase();
  if (!client) {
    return {
      ok: false,
      message: "Supabase client is not configured. Using local / fallback database."
    };
  }

  try {
    const { error } = await client.from("menu_items").select("id").limit(1);
    if (error) {
      const code = String(error.code || "").toUpperCase();
      const msg = String(error.message || "").toLowerCase();
      if (
        code === "PGRST205" ||
        code === "PGRST116" ||
        code === "42P01" ||
        code === "PGRST204" ||
        msg.includes("schema cache") ||
        msg.includes("could not find the table") ||
        (msg.includes("relation") && msg.includes("does not exist"))
      ) {
        return {
          ok: true,
          message: "Connected to Supabase! (Tables pending creation - copy & execute the SQL script in your Supabase SQL Editor)."
        };
      }
      return {
        ok: false,
        message: `Connected, but received: ${error.message} (Code: ${error.code})`
      };
    }
    return {
      ok: true,
      message: "Connected successfully to Supabase PostgreSQL database & Realtime!"
    };
  } catch (err: any) {
    return {
      ok: false,
      message: err.message || "Failed to reach Supabase endpoint."
    };
  }
}

// Initial attempt
initSupabaseClient();
