import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "@/lib/types";

/**
 * Supabase-klient til brug i server components / route handlers.
 * Læser/skriver session via cookies. Bruger KUN anon-key — RLS-politikkerne
 * i databasen er det der reelt håndhæver sikkerheden, ikke denne klient.
 */
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Kaldt fra en Server Component uden write-adgang til cookies.
            // Det er fint — middleware.ts håndterer session-refresh.
          }
        },
      },
    }
  );
}
