import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const PUBLIC_PATHS = ["/login", "/shutdown", "/auth"];
const ONBOARDING_PATH = "/onboarding";

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // Forny session (vigtigt: må ikke fjernes, ellers logges brugere uventet ud).
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const path = request.nextUrl.pathname;
  const isPublic = PUBLIC_PATHS.some((p) => path === p || path.startsWith(p + "/"));

  // --- Kill switch: tjek om appen er lukket ned ---
  // Slås til/fra af dig direkte i Supabase Table Editor (app_settings.is_live),
  // ALDRIG via appen selv — så der er ingen "admin-vej ind" en hacker kan udnytte.
  if (path !== "/shutdown") {
    const { data: settings } = await supabase
      .from("app_settings")
      .select("is_live")
      .eq("id", 1)
      .single();

    if (settings && settings.is_live === false) {
      const url = request.nextUrl.clone();
      url.pathname = "/shutdown";
      return NextResponse.redirect(url);
    }
  }

  if (!user && !isPublic) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  if (user && path === "/login") {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    return NextResponse.redirect(url);
  }

  // Ny bruger uden valgt pseudonym/avatar endnu -> tving igennem onboarding først.
  if (user && !isPublic && path !== ONBOARDING_PATH) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("id")
      .eq("id", user.id)
      .maybeSingle();

    if (!profile) {
      const url = request.nextUrl.clone();
      url.pathname = ONBOARDING_PATH;
      return NextResponse.redirect(url);
    }
  }

  if (user && path === ONBOARDING_PATH) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("id")
      .eq("id", user.id)
      .maybeSingle();

    if (profile) {
      const url = request.nextUrl.clone();
      url.pathname = "/";
      return NextResponse.redirect(url);
    }
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Match alle paths undtagen:
     * - _next/static, _next/image (Next.js interne filer)
     * - favicon.ico, billeder osv.
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
