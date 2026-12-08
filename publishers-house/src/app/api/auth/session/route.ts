import { NextResponse } from "next/server";
import { getAdminAuth, getAdminDb } from "@/lib/firebaseAdmin";
import { SESSION_COOKIE, SESSION_MAX_AGE_MS } from "@/lib/sessionCookie";
import {
  DUAL_ROLE_PASTORS,
  MULTI_UNIT_HEADS_DEFAULT,
  DESIGNATED_UNIT_HEADS,
} from "@/lib/portalAuth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ROLES = ["super_admin", "admin", "portal_manager", "unit_head", "member"];

function getCanonicalLeaderFallback(email: string): {
  displayName: string;
  role: string;
  isUnitHead?: boolean;
  roles?: string[];
  assignedUnitId?: string;
} | null {
  if (email === "joshuaagunbiade@gmail.com") {
    return { displayName: "Rev. Joshua Agunbiade", role: "super_admin", assignedUnitId: "pastoral" };
  }
  if (email === "odehngbes@gmail.com") {
    return {
      displayName: "Pastor Ngbede Odeh",
      role: "super_admin",
      isUnitHead: true,
      roles: ["super_admin", "unit_head"],
      assignedUnitId: "editorial",
    };
  }
  if (email === "thepublishershouse007@gmail.com") {
    return { displayName: "TPH Content Manager", role: "portal_manager", assignedUnitId: "media_technical" };
  }
  if (email === "onahboniface9@gmail.com") {
    return { displayName: "Pastor Boniface Onah", role: "admin" };
  }
  if (DUAL_ROLE_PASTORS[email]) {
    return {
      displayName: DUAL_ROLE_PASTORS[email].name,
      role: "admin",
      isUnitHead: true,
      roles: ["admin", "unit_head"],
      assignedUnitId: DUAL_ROLE_PASTORS[email].unitId,
    };
  }
  if (MULTI_UNIT_HEADS_DEFAULT[email]) {
    return {
      displayName: MULTI_UNIT_HEADS_DEFAULT[email].name,
      role: "unit_head",
      isUnitHead: true,
      roles: ["unit_head"],
      assignedUnitId: MULTI_UNIT_HEADS_DEFAULT[email].primaryUnitId,
    };
  }
  for (const [unitId, head] of Object.entries(DESIGNATED_UNIT_HEADS)) {
    if (head.email.toLowerCase() === email) {
      return {
        displayName: head.name,
        role: "unit_head",
        isUnitHead: true,
        roles: ["unit_head"],
        assignedUnitId: unitId,
      };
    }
  }
  return null;
}

export async function POST(req: Request) {
  const hasB64 = Boolean(process.env.FIREBASE_SERVICE_ACCOUNT_KEY);
  const hasIndividual = Boolean(process.env.FIREBASE_ADMIN_PRIVATE_KEY && process.env.FIREBASE_ADMIN_CLIENT_EMAIL);
  if (!hasB64 && !hasIndividual) {
    return NextResponse.json(
      { error: "Sign-in is not configured on the server yet. Add the Firebase Admin credentials." },
      { status: 500 }
    );
  }

  try {
    const body = await req.json();
    const idToken = body?.idToken;
    if (typeof idToken !== "string" || !idToken) {
      return NextResponse.json({ error: "Missing token" }, { status: 400 });
    }

    const auth = getAdminAuth();
    const decoded = await auth.verifyIdToken(idToken);
    const userEmail = (decoded.email || "").trim().toLowerCase();
    const isJoshua = userEmail === "joshuaagunbiade@gmail.com";
    const isNgbede = userEmail === "odehngbes@gmail.com";
    const isSuperAdminEmail = isJoshua || isNgbede;
    const isPortalManager = userEmail === "thepublishershouse007@gmail.com";
    const leaderFallback = getCanonicalLeaderFallback(userEmail);

    let userData: any = null;
    let userDocId: string | null = null;
    let dbLookupFailed = false;
    try {
      const snap = await getAdminDb().collection("users").doc(decoded.uid).get();
      if (snap.exists) {
        userData = snap.data();
        userDocId = snap.id;
      }

      // Fallback: If not found by UID, search by email to link pre-created member records
      if (!userData && userEmail) {
        let emailQuery = await getAdminDb()
          .collection("users")
          .where("email", "==", userEmail)
          .limit(1)
          .get();

        if (emailQuery.empty && decoded.email && decoded.email !== userEmail) {
          emailQuery = await getAdminDb()
            .collection("users")
            .where("email", "==", decoded.email)
            .limit(1)
            .get();
        }

        if (!emailQuery.empty) {
          const docSnap = emailQuery.docs[0];
          userData = docSnap.data();
          userDocId = docSnap.id;
        } else {
          // Fallback scan in case an admin stored the email with different casing/whitespace
          const allUsersSnap = await getAdminDb().collection("users").get();
          for (const d of allUsersSnap.docs) {
            const data = d.data();
            if ((data?.email || "").trim().toLowerCase() === userEmail) {
              userData = data;
              userDocId = d.id;
              break;
            }
          }
        }

        // If found by email, link Firebase Auth UID and mark hasAccount = true
        if (userData && userDocId) {
          const linkPayload = {
            uid: decoded.uid,
            email: userEmail,
            hasAccount: true,
            lastLogin: new Date().toISOString(),
            photoURL: decoded.picture || userData.photoURL || null,
          };
          await getAdminDb().collection("users").doc(userDocId).set(linkPayload, { merge: true }).catch(() => {});

          // If doc ID was not decoded.uid (e.g. member-173...), mirror to decoded.uid for fast subsequent lookups
          if (userDocId !== decoded.uid) {
            await getAdminDb().collection("users").doc(decoded.uid).set(
              {
                ...userData,
                ...linkPayload,
              },
              { merge: true }
            ).catch(() => {});
          }
        }
      }
    } catch (dbErr) {
      dbLookupFailed = true;
      console.warn("Firestore lookup error during session creation:", dbErr);
    }

    // If Firestore had a transient error/quota issue and this isn't a canonical leader,
    // return 503 retryable error — NEVER delete a Firebase Auth account!
    if (!userData && dbLookupFailed && !leaderFallback) {
      return NextResponse.json(
        {
          error: "Our member directory is momentarily busy. Please wait a few seconds and try signing in again.",
          code: "TEMP_DB_ERROR",
        },
        { status: 503 }
      );
    }

    // STRICT ACCESS CONTROL (only when Firestore confirmed the user is not registered):
    // Reject access WITHOUT deleting their Firebase Auth record.
    if (!userData && !leaderFallback) {
      return NextResponse.json(
        {
          error: `Access Denied: The email "${userEmail}" has not been registered by a church administrator. Member portal access is by invitation only. Please contact the church office to set up your account.`,
          code: "NOT_REGISTERED",
        },
        { status: 403 }
      );
    }

    let role = userData?.role;

    if (!userData && leaderFallback) {
      role = leaderFallback.role;
      try {
        const now = new Date().toISOString();
        const autoData: Record<string, any> = {
          uid: decoded.uid,
          email: decoded.email || userEmail,
          displayName: leaderFallback.displayName,
          role,
          activityTier: "leader",
          campus: "jos",
          hasAccount: true,
          createdAt: now,
          lastLogin: now,
          photoURL: decoded.picture || null,
        };
        if (leaderFallback.isUnitHead) autoData.isUnitHead = true;
        if (leaderFallback.roles) autoData.roles = leaderFallback.roles;
        if (leaderFallback.assignedUnitId) autoData.assignedUnitId = leaderFallback.assignedUnitId;
        await getAdminDb().collection("users").doc(decoded.uid).set(autoData, { merge: true }).catch(() => {});
      } catch {}
    } else if (userData) {
      // Sync canonical roles for leadership
      if (isSuperAdminEmail && role !== "super_admin") {
        role = "super_admin";
        const patch: Record<string, any> = { role: "super_admin", hasAccount: true };
        if (isNgbede) {
          patch.isUnitHead = true;
          patch.roles = ["super_admin", "unit_head"];
          patch.assignedUnitId = userData.assignedUnitId || "editorial";
        }
        getAdminDb().collection("users").doc(decoded.uid).set(patch, { merge: true }).catch(() => {});
      } else if (isPortalManager && role !== "portal_manager") {
        role = "portal_manager";
        getAdminDb().collection("users").doc(decoded.uid).set({ role: "portal_manager", hasAccount: true }, { merge: true }).catch(() => {});
      }
    }

    if (typeof role !== "string" || !ROLES.includes(role)) {
      role = isSuperAdminEmail ? "super_admin" : (isPortalManager ? "portal_manager" : "member");
    }

    const sessionCookie = await auth.createSessionCookie(idToken, { expiresIn: SESSION_MAX_AGE_MS });
    const res = NextResponse.json({
      ok: true,
      role,
      email: userEmail,
      assignedUnitId: userData?.assignedUnitId || leaderFallback?.assignedUnitId || null,
    });
    const host = req.headers.get("host") || "";
    const isApexOrSub = host.includes("thepublishershouse.org");
    res.cookies.set(SESSION_COOKIE, sessionCookie, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      domain: isApexOrSub ? ".thepublishershouse.org" : undefined,
      maxAge: SESSION_MAX_AGE_MS / 1000,
    });
    return res;
  } catch (error: any) {
    console.error("Failed to create session:", error);
    const detail = error?.message ? `: ${error.message}` : "";
    return NextResponse.json({ error: `Could not start a secure session${detail}` }, { status: 401 });
  }
}
