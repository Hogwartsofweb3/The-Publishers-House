import { NextRequest, NextResponse } from "next/server";
import { getAdminDb } from "@/lib/firebaseAdmin";
import { requirePortalUser } from "@/lib/serverAuth";
import { normalizeUnitId, getHeadedUnits, type PortalUser } from "@/lib/portalAuth";
import { sendPushNotification } from "@/lib/pushUtils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export type UsherHeadcountStatus =
  | "pending_unit_head"
  | "submitted_to_admin"
  | "approved_by_admin"
  | "rejected";

export interface UsherHeadcountSubmission {
  id: string;
  date: string; // YYYY-MM-DD
  serviceName: string;
  men: number;
  women: number;
  children: number;
  total: number;
  notes: string;
  campus: "jos" | "abuja";
  status: UsherHeadcountStatus;
  submittedByUid: string;
  submittedByName: string;
  submittedByEmail: string;
  submittedByRole: "member" | "unit_head" | "admin";
  submittedAt: string;
  verifiedByUid?: string;
  verifiedByName?: string;
  verifiedByEmail?: string;
  pushedToAdminAt?: string;
  unitHeadNotes?: string;
  approvedByUid?: string;
  approvedByName?: string;
  approvedByEmail?: string;
  approvedAt?: string;
  adminNotes?: string;
  updatedAt: string;
}

const COLLECTION = "usher_headcount_submissions";

function isChurchAdmin(user: PortalUser): boolean {
  return (
    user.role === "super_admin" ||
    user.role === "admin" ||
    user.role === "portal_manager"
  );
}

function isUsheringHead(user: PortalUser): boolean {
  const headed = getHeadedUnits(user);
  if (headed.some((u) => u.id === "ushering")) return true;
  const isHead =
    user.role === "unit_head" ||
    Boolean(user.isUnitHead) ||
    Boolean(user.roles?.includes("unit_head"));
  return isHead && normalizeUnitId(user.assignedUnitId) === "ushering";
}

function isUsheringMember(user: PortalUser): boolean {
  return normalizeUnitId(user.assignedUnitId) === "ushering";
}

async function notifyRecipients(
  recipients: Array<{ uid?: string; email?: string }>,
  title: string,
  message: string,
  link: string,
  tag: string
) {
  if (recipients.length === 0) return;
  const db = getAdminDb();
  const now = new Date().toISOString();
  const uids: string[] = [];
  const emails: string[] = [];

  for (const r of recipients) {
    if (r.uid) uids.push(r.uid);
    if (r.email) emails.push(r.email.toLowerCase().trim());
    try {
      await db.collection("portal_notifications").add({
        userId: r.uid || "",
        userEmail: (r.email || "").toLowerCase().trim(),
        title,
        message,
        type: "attendance",
        link,
        read: false,
        createdAt: now,
      });
    } catch {}
  }

  try {
    await sendPushNotification({
      targetUids: uids.length > 0 ? uids : undefined,
      targetEmails: emails.length > 0 ? emails : undefined,
      title,
      message,
      link,
      tag,
    });
  } catch {}
}

async function getUsheringHeads(): Promise<Array<{ uid: string; email: string }>> {
  const db = getAdminDb();
  const list: Array<{ uid: string; email: string }> = [];
  const seen = new Set<string>();
  try {
    const snap = await db.collection("users").where("assignedUnitId", "==", "ushering").get();
    for (const d of snap.docs) {
      const data = d.data() || {};
      const isHead =
        data.role === "unit_head" ||
        data.isUnitHead === true ||
        (Array.isArray(data.roles) && data.roles.includes("unit_head"));
      if (isHead && !seen.has(d.id)) {
        seen.add(d.id);
        list.push({ uid: d.id, email: String(data.email || "") });
      }
    }
  } catch {}
  return list;
}

async function getChurchAdmins(): Promise<Array<{ uid: string; email: string }>> {
  const db = getAdminDb();
  const list: Array<{ uid: string; email: string }> = [];
  const seen = new Set<string>();
  try {
    const snap = await db
      .collection("users")
      .where("role", "in", ["super_admin", "admin", "portal_manager"])
      .get();
    for (const d of snap.docs) {
      const data = d.data() || {};
      if (!seen.has(d.id)) {
        seen.add(d.id);
        list.push({ uid: d.id, email: String(data.email || "") });
      }
    }
  } catch {}
  return list;
}

/**
 * GET /api/portal/usher-headcount
 * Query params:
 *   - status?: "pending_unit_head" | "submitted_to_admin" | "approved_by_admin" | "rejected"
 *   - date?: YYYY-MM-DD
 *   - limit?: number
 */
export async function GET(req: NextRequest) {
  try {
    const user = await requirePortalUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const admin = isChurchAdmin(user);
    const usherHead = isUsheringHead(user);
    const usherMember = isUsheringMember(user);
    const isSecretariat =
      user.role === "unit_head" && normalizeUnitId(user.assignedUnitId) === "secretariat";

    if (!admin && !usherHead && !usherMember && !isSecretariat) {
      return NextResponse.json(
        { error: "Forbidden: Only Ushering Unit personnel and Church Administrators can access usher headcounts." },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const statusFilter = searchParams.get("status") || "";
    const dateFilter = searchParams.get("date") || "";

    const db = getAdminDb();
    let docs: FirebaseFirestore.QueryDocumentSnapshot[] = [];

    try {
      const snap = await db
        .collection(COLLECTION)
        .orderBy("date", "desc")
        .limit(300)
        .get();
      docs = snap.docs;
    } catch {
      const snap = await db.collection(COLLECTION).limit(300).get();
      docs = snap.docs;
    }

    let records: UsherHeadcountSubmission[] = docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<UsherHeadcountSubmission, "id">),
    }));

    // Sort by date desc, then submittedAt desc
    records.sort((a, b) => {
      const dateCmp = String(b.date || "").localeCompare(String(a.date || ""));
      if (dateCmp !== 0) return dateCmp;
      return String(b.submittedAt || "").localeCompare(String(a.submittedAt || ""));
    });

    if (statusFilter) {
      records = records.filter((r) => r.status === statusFilter);
    }
    if (dateFilter) {
      records = records.filter((r) => r.date === dateFilter);
    }

    return NextResponse.json({
      ok: true,
      records,
      permissions: {
        isAdmin: admin,
        isUsheringHead: usherHead,
        isUsheringMember: usherMember,
      },
    });
  } catch (err: any) {
    console.error("GET /api/portal/usher-headcount error:", err);
    return NextResponse.json({ error: err.message || "Failed to load headcounts" }, { status: 500 });
  }
}

/**
 * POST /api/portal/usher-headcount
 * Create a new physical headcount entry:
 * - Ushering Unit Member -> always saved as "pending_unit_head" and sent to Head of Ushering Unit.
 * - Ushering Unit Head -> can save as "pending_unit_head" OR pass pushToAdmin: true to verify & push directly to Church Admins.
 */
export async function POST(req: NextRequest) {
  try {
    const user = await requirePortalUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const admin = isChurchAdmin(user);
    const usherHead = isUsheringHead(user);
    const usherMember = isUsheringMember(user);

    if (!admin && !usherHead && !usherMember) {
      return NextResponse.json(
        { error: "Forbidden: Only Ushering Unit members, Ushering Unit Head, or Admins can submit physical headcounts." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const date = String(body.date || "").trim();
    const serviceName = String(body.serviceName || "Sunday Word & Worship Celebration (9:00 AM WAT)").trim();
    const men = Math.max(0, Number(body.men || 0));
    const women = Math.max(0, Number(body.women || 0));
    const children = Math.max(0, Number(body.children || 0));
    const total = men + women + children;
    const notes = String(body.notes || "").trim();
    const campus: "jos" | "abuja" = body.campus === "abuja" ? "abuja" : "jos";
    const pushToAdminRequested = Boolean(body.pushToAdmin);

    if (!date) {
      return NextResponse.json({ error: "Service date is required." }, { status: 400 });
    }
    if (total <= 0) {
      return NextResponse.json(
        { error: "Please enter at least one count (Men, Women, or Children) greater than 0." },
        { status: 400 }
      );
    }

    // Only the Ushering Unit Head (or Admin acting on their behalf) can push directly to Admin
    const canPushDirectly = (usherHead || admin) && pushToAdminRequested;
    const now = new Date().toISOString();

    const record: Omit<UsherHeadcountSubmission, "id"> = {
      date,
      serviceName,
      men,
      women,
      children,
      total,
      notes,
      campus,
      status: canPushDirectly ? "submitted_to_admin" : "pending_unit_head",
      submittedByUid: user.uid,
      submittedByName: user.displayName || user.email || "Ushering Member",
      submittedByEmail: user.email || "",
      submittedByRole: usherHead ? "unit_head" : admin ? "admin" : "member",
      submittedAt: now,
      updatedAt: now,
    };

    if (canPushDirectly) {
      record.verifiedByUid = user.uid;
      record.verifiedByName = user.displayName || user.email || "Ushering Unit Head";
      record.verifiedByEmail = user.email || "";
      record.pushedToAdminAt = now;
    }

    const db = getAdminDb();
    const docRef = await db.collection(COLLECTION).add(record);

    // Send workflow notifications
    if (canPushDirectly) {
      const admins = await getChurchAdmins();
      await notifyRecipients(
        admins,
        "New Verified Usher Headcount",
        `${record.verifiedByName} (Ushering Head) submitted physical headcount for ${date}: ${total} total (${men} Men, ${women} Women, ${children} Kids). Ready for review & approval.`,
        "/portal/attendance",
        "usher-headcount-admin"
      );
    } else {
      const heads = await getUsheringHeads();
      await notifyRecipients(
        heads.filter((h) => h.uid !== user.uid),
        "New Physical Headcount from Usher",
        `${record.submittedByName} recorded ${total} (${men}M / ${women}W / ${children}K) for ${date}. Review and verify to push to Church Admins.`,
        "/portal/unit/headcount",
        "usher-headcount-unit"
      );
    }

    return NextResponse.json({
      ok: true,
      id: docRef.id,
      record: { id: docRef.id, ...record },
      message: canPushDirectly
        ? "Physical headcount saved and pushed to Church Admins for official approval."
        : "Physical headcount submitted to the Head of Ushering Unit for verification.",
    });
  } catch (err: any) {
    console.error("POST /api/portal/usher-headcount error:", err);
    return NextResponse.json({ error: err.message || "Failed to submit headcount" }, { status: 500 });
  }
}

/**
 * PATCH /api/portal/usher-headcount
 * Actions:
 *   - "push_to_admin" (Ushering Unit Head or Admin): verify/edit counts & push to Church Admins
 *   - "reject_by_unit_head" (Ushering Unit Head or Admin): reject/return a member submission
 *   - "approve_by_admin" (Church Admin only): approve and add to official attendance_headcounts/{date}
 *   - "send_back_by_admin" (Church Admin only): return to Ushering Unit Head for recount/correction
 */
export async function PATCH(req: NextRequest) {
  try {
    const user = await requirePortalUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const admin = isChurchAdmin(user);
    const usherHead = isUsheringHead(user);

    const body = await req.json();
    const { id, action } = body;

    if (!id || !action) {
      return NextResponse.json({ error: "Missing submission id or action." }, { status: 400 });
    }

    const db = getAdminDb();
    const docRef = db.collection(COLLECTION).doc(String(id));
    const snap = await docRef.get();
    if (!snap.exists) {
      return NextResponse.json({ error: "Headcount submission not found." }, { status: 404 });
    }

    const existing = snap.data() as Omit<UsherHeadcountSubmission, "id">;
    const now = new Date().toISOString();

    // 1. Ushering Unit Head verifies and pushes final data to Church Admins
    if (action === "push_to_admin") {
      if (!usherHead && !admin) {
        return NextResponse.json(
          { error: "Forbidden: Only the Head of Ushering Unit can verify and push final headcount to Church Admins." },
          { status: 403 }
        );
      }

      const men = body.men !== undefined ? Math.max(0, Number(body.men)) : existing.men;
      const women = body.women !== undefined ? Math.max(0, Number(body.women)) : existing.women;
      const children = body.children !== undefined ? Math.max(0, Number(body.children)) : existing.children;
      const total = men + women + children;
      const notes = typeof body.notes === "string" ? body.notes.trim() : existing.notes;
      const unitHeadNotes = typeof body.unitHeadNotes === "string" ? body.unitHeadNotes.trim() : existing.unitHeadNotes || "";
      const date = typeof body.date === "string" && body.date.trim() ? body.date.trim() : existing.date;
      const serviceName = typeof body.serviceName === "string" && body.serviceName.trim() ? body.serviceName.trim() : existing.serviceName;

      const updateData = {
        date,
        serviceName,
        men,
        women,
        children,
        total,
        notes,
        unitHeadNotes,
        status: "submitted_to_admin" as UsherHeadcountStatus,
        verifiedByUid: user.uid,
        verifiedByName: user.displayName || user.email || "Ushering Unit Head",
        verifiedByEmail: user.email || "",
        pushedToAdminAt: now,
        updatedAt: now,
      };

      await docRef.update(updateData);

      // Notify Church Admins
      const admins = await getChurchAdmins();
      await notifyRecipients(
        admins,
        "Verified Usher Headcount Ready",
        `${updateData.verifiedByName} verified & pushed physical headcount for ${date}: ${total} total (${men} Men, ${women} Women, ${children} Kids).`,
        "/portal/attendance",
        "usher-headcount-admin"
      );

      // Audit log
      try {
        await db.collection("audit_logs").add({
          action: `Ushering Head pushed verified headcount for ${date}: ${total} (${men}M/${women}W/${children}K)`,
          actor: user.email || user.displayName || user.uid,
          category: "attendance",
          timestamp: now,
        });
      } catch {}

      return NextResponse.json({
        ok: true,
        record: { id, ...existing, ...updateData },
        message: "Verified headcount pushed to Church Admins successfully.",
      });
    }

    // 2. Ushering Unit Head rejects a member's count
    if (action === "reject_by_unit_head") {
      if (!usherHead && !admin) {
        return NextResponse.json({ error: "Forbidden: Ushering Unit Head only." }, { status: 403 });
      }
      const unitHeadNotes = typeof body.unitHeadNotes === "string" ? body.unitHeadNotes.trim() : "";
      const updateData = {
        status: "rejected" as UsherHeadcountStatus,
        unitHeadNotes,
        verifiedByUid: user.uid,
        verifiedByName: user.displayName || user.email || "Ushering Unit Head",
        updatedAt: now,
      };
      await docRef.update(updateData);

      if (existing.submittedByUid && existing.submittedByUid !== user.uid) {
        await notifyRecipients(
          [{ uid: existing.submittedByUid, email: existing.submittedByEmail }],
          "Headcount Entry Returned",
          `Your headcount entry for ${existing.date} was marked as rejected by the Ushering Unit Head.${unitHeadNotes ? ` Note: ${unitHeadNotes}` : ""}`,
          "/portal/unit/headcount",
          "usher-headcount-unit"
        );
      }

      return NextResponse.json({
        ok: true,
        record: { id, ...existing, ...updateData },
        message: "Submission marked as rejected.",
      });
    }

    // 3. Church Admin approves and adds to official attendance_headcounts/{date}
    if (action === "approve_by_admin") {
      if (!admin) {
        return NextResponse.json(
          { error: "Forbidden: Only Church Administrators can approve and add headcounts to official attendance." },
          { status: 403 }
        );
      }

      const men = body.men !== undefined ? Math.max(0, Number(body.men)) : existing.men;
      const women = body.women !== undefined ? Math.max(0, Number(body.women)) : existing.women;
      const children = body.children !== undefined ? Math.max(0, Number(body.children)) : existing.children;
      const total = men + women + children;
      const notes = typeof body.notes === "string" ? body.notes.trim() : existing.notes;
      const adminNotes = typeof body.adminNotes === "string" ? body.adminNotes.trim() : "";

      const officialRecord = {
        date: existing.date,
        men,
        women,
        children,
        total,
        notes: [notes, existing.unitHeadNotes ? `Usher Head: ${existing.unitHeadNotes}` : "", adminNotes]
          .filter(Boolean)
          .join(" · "),
        serviceType: existing.serviceName || "Sunday Service",
        campus: existing.campus || "jos",
        verifiedByUsherHead: existing.verifiedByName || existing.submittedByName,
        approvedByAdmin: user.displayName || user.email || "Church Admin",
        submissionId: id,
        updatedAt: now,
      };

      // Write to official attendance_headcounts collection
      await db
        .collection("attendance_headcounts")
        .doc(existing.date)
        .set(officialRecord, { merge: true });

      const updateData = {
        men,
        women,
        children,
        total,
        notes,
        adminNotes,
        status: "approved_by_admin" as UsherHeadcountStatus,
        approvedByUid: user.uid,
        approvedByName: user.displayName || user.email || "Church Admin",
        approvedByEmail: user.email || "",
        approvedAt: now,
        updatedAt: now,
      };
      await docRef.update(updateData);

      // Notify Ushering Unit Head
      const recipients: Array<{ uid?: string; email?: string }> = [];
      if (existing.verifiedByUid) {
        recipients.push({ uid: existing.verifiedByUid, email: existing.verifiedByEmail });
      } else {
        const heads = await getUsheringHeads();
        recipients.push(...heads);
      }
      await notifyRecipients(
        recipients,
        "Headcount Approved & Added",
        `Church Admin (${updateData.approvedByName}) approved and added your ${existing.date} headcount (${total} total) to official attendance.`,
        "/portal/unit/headcount",
        "usher-headcount-approved"
      );

      // Audit log
      try {
        await db.collection("audit_logs").add({
          action: `Approved Usher Headcount for ${existing.date} and added to official attendance: ${total} (${men}M/${women}W/${children}K)`,
          actor: user.email || user.displayName || user.uid,
          category: "attendance",
          timestamp: now,
        });
      } catch {}

      return NextResponse.json({
        ok: true,
        record: { id, ...existing, ...updateData },
        officialHeadcount: officialRecord,
        message: `Headcount for ${existing.date} approved and added to Official Church Attendance ✓`,
      });
    }

    // 4. Church Admin sends back to Ushering Unit Head for review/correction
    if (action === "send_back_by_admin") {
      if (!admin) {
        return NextResponse.json({ error: "Forbidden: Church Administrators only." }, { status: 403 });
      }
      const adminNotes = typeof body.adminNotes === "string" ? body.adminNotes.trim() : "";
      const updateData = {
        status: "pending_unit_head" as UsherHeadcountStatus,
        adminNotes,
        updatedAt: now,
      };
      await docRef.update(updateData);

      const heads = await getUsheringHeads();
      await notifyRecipients(
        heads,
        "Headcount Returned by Admin",
        `Admin returned the ${existing.date} headcount for review.${adminNotes ? ` Note: ${adminNotes}` : ""}`,
        "/portal/unit/headcount",
        "usher-headcount-unit"
      );

      return NextResponse.json({
        ok: true,
        record: { id, ...existing, ...updateData },
        message: "Headcount returned to the Ushering Unit Head for review.",
      });
    }

    return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
  } catch (err: any) {
    console.error("PATCH /api/portal/usher-headcount error:", err);
    return NextResponse.json({ error: err.message || "Failed to update headcount" }, { status: 500 });
  }
}

/**
 * DELETE /api/portal/usher-headcount?id=...
 */
export async function DELETE(req: NextRequest) {
  try {
    const user = await requirePortalUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const admin = isChurchAdmin(user);
    const usherHead = isUsheringHead(user);
    if (!admin && !usherHead) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Missing id" }, { status: 400 });
    }

    const db = getAdminDb();
    const docRef = db.collection(COLLECTION).doc(id);
    const snap = await docRef.get();
    if (!snap.exists) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    const data = snap.data();
    if (data?.status === "approved_by_admin" && !admin) {
      return NextResponse.json(
        { error: "Approved records cannot be deleted by unit heads." },
        { status: 403 }
      );
    }

    await docRef.delete();
    return NextResponse.json({ ok: true, message: "Record deleted." });
  } catch (err: any) {
    console.error("DELETE /api/portal/usher-headcount error:", err);
    return NextResponse.json({ error: err.message || "Failed to delete" }, { status: 500 });
  }
}
