import { NextResponse } from "next/server";
import { SESSION_COOKIE } from "@/lib/sessionCookie";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const res = NextResponse.json({ ok: true });
  const host = req.headers.get("host") || "";
  const isApexOrSub = host.includes("thepublishershouse.org");

  // Clear host-only cookie (in case an older cookie was set without domain)
  res.cookies.set(SESSION_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });

  // Also clear apex wildcard cookie when on thepublishershouse.org
  if (isApexOrSub) {
    res.cookies.set(SESSION_COOKIE, "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      domain: ".thepublishershouse.org",
      maxAge: 0,
    });
  }

  return res;
}
