import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

export default withAuth(
  function middleware(req) {
    // Agar user authenticated nahi hai aur /dashboard access kar raha hai → /login par bhejo
    if (!req.nextauth.token && req.nextUrl.pathname.startsWith("/dashboard")) {
      const loginUrl = new URL("/login", req.url);
      loginUrl.searchParams.set("callbackUrl", req.nextUrl.pathname);
      return NextResponse.redirect(loginUrl);
    }
    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: ({ token }) => !!token,
    },
  }
);

// ✅ Sirf /dashboard route protect karo — /login, /api/auth sab public rehne do
export const config = {
  matcher: [
    "/dashboard",
    "/api/upload-cv",
    "/api/apply-job",
    "/api/payment/:path*",
    "/api/premium/:path*",
    "/api/user/:path*",
  ],
};