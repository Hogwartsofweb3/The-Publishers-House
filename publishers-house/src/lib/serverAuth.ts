import { cookies } from "next/headers";
import { getAdminAuth, getAdminDb } from "@/lib/firebaseAdmin";
import { SESSION_COOKIE } from "@/lib/sessionCookie";
import type { ActivityTier, PortalUser, UserRole } from "@/lib/portalAuth";
import { normalizeUnitId, DUAL_ROLE_PASTORS } from "@/lib/portalAuth";

const ROLES: UserRole[] = ["super_admin", "admin", "portal_manager", "unit_head", "member"];
const TIERS: ActivityTier[] = ["seeker", "regular", "active", "leader"];

export async function requirePortalUser(): Promise<PortalUser | null> {
  try {
    const cookieStore = await cookies();
    const session = cookieStore.get(SESSION_COOKIE)?.value;
    if (!session) return null;

    const decoded = await getAdminAuth().verifySessionCookie(session, true);
    let data: any = null;
    try {
      const snap = await getAdminDb().collection("users").doc(decoded.uid).get();
      if (snap.exists) {
        data = snap.data();
      } else if (decoded.email) {
        const cleanEmail = decoded.email.trim().toLowerCase();
        const emailSnap = await getAdminDb()
          .collection("users")
          .where("email", "==", cleanEmail)
          .limit(1)
          .get();
        if (!emailSnap.empty) {
          data = emailSnap.docs[0].data();
        }
      }
    } catch (e) {
      console.warn("Firestore user lookup failed in requirePortalUser:", e);
    }

    const email = (decoded.email || data?.email || "").trim().toLowerCase();
    const isJoshua = email === "joshuaagunbiade@gmail.com";
    const isNgbede = email === "odehngbes@gmail.com";
    const isSuperAdminEmail = isJoshua || isNgbede;
    const isPortalManager = email === "thepublishershouse007@gmail.com";
    const dualInfo = DUAL_ROLE_PASTORS[email];
    const isDualPastor = Boolean(dualInfo);

    // STRICT ACCESS CONTROL:
    // If the account has not been registered in Firestore and is not a canonical leader, deny portal entry.
    if (!data && !isSuperAdminEmail && !isPortalManager && !isDualPastor) {
      return null;
    }

    let role: UserRole = "member";
    if (isSuperAdminEmail) {
      role = "super_admin";
    } else if (data?.role && ROLES.includes(data.role as UserRole)) {
      role = data.role as UserRole;
    } else if (isPortalManager) {
      role = "portal_manager";
    } else if (isDualPastor) {
      role = "admin";
    }

    const rawTier = data?.activityTier as ActivityTier;
    const activityTier: ActivityTier = TIERS.includes(rawTier)
      ? rawTier
      : (isSuperAdminEmail || isPortalManager || isDualPastor ? "leader" : "regular");

    const assignedUnitId = typeof data?.assignedUnitId === "string" && data.assignedUnitId
      ? data.assignedUnitId
      : (isDualPastor ? dualInfo.unitId : undefined);

    const isUnitHead = Boolean(
      data?.isUnitHead ||
      data?.role === "unit_head" ||
      (Array.isArray(data?.roles) && data.roles.includes("unit_head")) ||
      isDualPastor
    );

    const rawRoles: UserRole[] = Array.isArray(data?.roles) && data.roles.length > 0
      ? data.roles
      : (isDualPastor || isUnitHead) && role !== "unit_head"
      ? [role, "unit_head"]
      : [role];
    const roles: UserRole[] = isSuperAdminEmail && !rawRoles.includes("super_admin")
      ? ["super_admin", ...rawRoles.filter((r) => r !== "admin")]
      : rawRoles;

    return {
      uid: decoded.uid,
      email: decoded.email || email,
      displayName: typeof data?.displayName === "string"
        ? data.displayName
        : (isJoshua ? "Rev. Joshua Agunbiade" : isNgbede ? "Pastor Ngbede Odeh" : (isPortalManager ? "TPH Content Manager" : decoded.name || "Member")),
      phone: typeof data?.phone === "string" ? data.phone : undefined,
      role,
      isUnitHead,
      roles,
      assignedUnitId,
      activityTier,
      campus: data?.campus || "jos",
      mustChangePassword: Boolean(data?.mustChangePassword),
      createdAt: typeof data?.createdAt === "string" ? data.createdAt : "",
      lastLogin: typeof data?.lastLogin === "string" ? data.lastLogin : "",
      photoURL: typeof data?.photoURL === "string" ? data.photoURL : (decoded.picture || undefined),
    };
  } catch (error) {
    console.error("Session verification failed:", error);
    return null;
  }
}

export function portalHomeFor(role: UserRole, assignedUnitId?: string): string {
  if (role === "super_admin" || role === "admin" || role === "portal_manager") return "/portal";
  if (role === "unit_head") {
    if (normalizeUnitId(assignedUnitId) === "secretariat") return "/portal";
    return "/portal/unit";
  }
  return "/portal/member";
}

export function canAccessPortal(pathname: string, role: UserRole, assignedUnitId?: string): boolean {
  if (pathname === "/portal/login") return true;

  const isSecretariat = role === "unit_head" && normalizeUnitId(assignedUnitId) === "secretariat";
  const isSuperOrAdminOrManager =
    role === "super_admin" || role === "admin" || role === "portal_manager" || isSecretariat;

  if (pathname === "/portal" || pathname === "/portal/") {
    return isSuperOrAdminOrManager;
  }

  if (pathname === "/portal/units" || pathname.startsWith("/portal/units/")) {
    return isSuperOrAdminOrManager;
  }

  if (pathname === "/portal/unit" || pathname.startsWith("/portal/unit/")) {
    // Members assigned to a unit have access to view duty roster and request swaps
    if (pathname.startsWith("/portal/unit/swaps") || pathname.startsWith("/portal/unit/roster")) {
      if (Boolean(assignedUnitId)) return true;
    }
    // Ushering unit members & heads have access to the Physical Headcount workflow
    if (pathname.startsWith("/portal/unit/headcount")) {
      if (normalizeUnitId(assignedUnitId) === "ushering") return true;
    }
    return role === "unit_head" || isSuperOrAdminOrManager;
  }

  if (pathname === "/portal/member" || pathname.startsWith("/portal/member/")) {
    return true;
  }

  // All logged-in users have access to personal settings (rendered as MemberSettings for non-admins)
  if (pathname === "/portal/settings" || pathname.startsWith("/portal/settings/")) {
    return true;
  }

  const managementPrefixes = [
    "/portal/members",
    "/portal/attendance",
    "/portal/events",
    "/portal/finance",
    "/portal/testimonies",
    "/portal/pastoral",
    "/portal/courses",
    "/portal/facility",
    "/portal/audit",
  ];

  if (managementPrefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))) {
    return isSuperOrAdminOrManager;
  }

  return isSuperOrAdminOrManager;
}
