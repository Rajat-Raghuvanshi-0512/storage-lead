import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getServerEnv } from "@/server/env";
import { getRepository } from "@/server/repository";
import { buildFrameAncestorsCsp } from "@/server/security/origins";

/**
 * Next.js 16 Proxy:
 * 1. Attaches dynamic `Content-Security-Policy: frame-ancestors` on `/embed/:publicWidgetId`
 *    enforcing configured allowed website origins at the browser framing layer.
 * 2. Refreshes Supabase Auth SSR session cookies and guards `/agency/*` & `/portal/*`.
 */
export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  // Dynamic frame-ancestors enforcement for isolated widget iframes
  if (pathname.startsWith("/embed/")) {
    const publicWidgetId = pathname.slice("/embed/".length).split("/")[0] ?? "";
    const response = NextResponse.next({ request });

    try {
      const repository = getRepository();
      const resolved = await repository.resolveWidgetByPublicId(publicWidgetId);
      const env = getServerEnv();
      const csp = buildFrameAncestorsCsp(
        resolved?.widget.allowedOrigins ?? [],
        env.WIDGET_BASE_URL ?? env.NEXT_PUBLIC_APP_URL,
      );
      response.headers.set("Content-Security-Policy", csp);
    } catch {
      response.headers.set("Content-Security-Policy", "frame-ancestors 'self';");
    }

    return response;
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    return NextResponse.next({ request });
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isProtectedPage =
    pathname.startsWith("/agency") || pathname.startsWith("/portal");
  const isAuthPage = pathname === "/login" || pathname === "/signup";

  if (isProtectedPage && !user) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (isAuthPage && user) {
    const portalUrl = request.nextUrl.clone();
    portalUrl.pathname = "/portal";
    portalUrl.search = "";
    return NextResponse.redirect(portalUrl);
  }

  return response;
}

export const config = {
  matcher: [
    "/",
    "/demo/:path*",
    "/embed/:path*",
    "/agency/:path*",
    "/portal/:path*",
    "/login",
    "/signup",
    "/invite/:path*",
  ],
};
