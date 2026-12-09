import { NextRequest, NextResponse } from "next/server";
import { getAdminDb } from "@/lib/firebaseAdmin";
import { requirePortalUser } from "@/lib/serverAuth";
import { mergeAbujaConfig, type AbujaSiteConfig } from "@/lib/abujaDefaults";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const db = getAdminDb();
    const doc = await db.collection("abujaSite").doc("main").get();
    const data = doc.exists ? (doc.data() as Partial<AbujaSiteConfig>) : null;
    return NextResponse.json({
      ok: true,
      exists: doc.exists,
      config: mergeAbujaConfig(data),
    });
  } catch (err: any) {
    console.error("GET /api/cms/abuja error:", err);
    return NextResponse.json({
      ok: true,
      exists: false,
      config: mergeAbujaConfig(null),
      warning: err?.message || "Using default Abuja config",
    });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requirePortalUser();
    const allowedRoles = ["super_admin", "admin", "portal_manager"];
    const isAllowed =
      user &&
      (allowedRoles.includes(user.role) ||
        user.email?.toLowerCase() === "joshuaagunbiade@gmail.com" ||
        user.email?.toLowerCase() === "odehngbes@gmail.com" ||
        user.email?.toLowerCase() === "thepublishershouse007@gmail.com");

    if (!isAllowed) {
      return NextResponse.json(
        { error: "Unauthorized: CMS admin access required." },
        { status: 401 }
      );
    }

    const body = await req.json();
    const incoming = body?.config as Partial<AbujaSiteConfig> | undefined;
    if (!incoming || typeof incoming !== "object") {
      return NextResponse.json({ error: "Missing config payload." }, { status: 400 });
    }

    const merged = mergeAbujaConfig(incoming);
    const now = new Date().toISOString();
    const toSave: AbujaSiteConfig = {
      ...merged,
      updatedAt: now,
    };

    const db = getAdminDb();
    await db.collection("abujaSite").doc("main").set(toSave, { merge: true });

    try {
      await db.collection("audit_logs").add({
        action: "Updated TPH Abuja One-Pager CMS settings",
        actor: user.email || user.displayName || user.uid,
        category: "cms",
        timestamp: now,
      });
    } catch {}

    return NextResponse.json({
      ok: true,
      config: toSave,
      message: "TPH Abuja website updated successfully ✓",
    });
  } catch (err: any) {
    console.error("POST /api/cms/abuja error:", err);
    return NextResponse.json(
      { error: err?.message || "Failed to save TPH Abuja settings." },
      { status: 500 }
    );
  }
}
