"use client";

import { useState, useEffect, Suspense } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { signOut, updatePassword } from "firebase/auth";
import { auth } from "@/lib/firebaseAuth";
import { clearSession } from "@/lib/clientSession";
import type { PortalUser, UserRole, Campus } from "@/lib/portalAuth";
import { getRoleLabel, normalizeUnitId, UNITS, DUAL_ROLE_PASTORS } from "@/lib/portalAuth";
import { PortalProvider, usePortal } from "@/lib/portalContext";
import NotificationBell from "@/components/portal/NotificationBell";
import PwaInstallPrompt from "@/components/portal/PwaInstallPrompt";
import PushNotificationPrompt from "@/components/portal/PushNotificationPrompt";
import Sidebar from "@/components/portal/Sidebar";
import { usePushNotifications } from "@/hooks/usePushNotifications";

function PortalHeaderAndContent({
  user,
  children,
}: {
  user: PortalUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    campus,
    setCampus,
    previewRole,
    previewUnitId,
    previewLeaderKey,
    startPreview,
    startLeaderPreview,
    exitPreview,
    effectiveUser,
    isSuperAdmin,
  } = usePortal();

  // Force Password Change Modal State
  const [showPasswordModal, setShowPasswordModal] = useState(
    Boolean(user.mustChangePassword)
  );

  // Push notification subscription — exposes permissionState and manual enable trigger
  const { permissionState, requestPermissionAndSubscribe } = usePushNotifications({
    uid: user.uid,
    email: user.email,
    enabled: true,
  });
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showModalPassword, setShowModalPassword] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState(false);

  // Mobile Drawer & Sidebar Collapse State
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // Pastoral Inquiries Notification State
  const [pendingInquiriesCount, setPendingInquiriesCount] = useState(0);

  useEffect(() => {
    if (
      effectiveUser.role === "super_admin" ||
      effectiveUser.role === "admin" ||
      effectiveUser.role === "portal_manager"
    ) {
      fetch("/api/portal/inquiries?countOnly=true")
        .then((res) => res.json())
        .then((data) => {
          if (data.ok && typeof data.count === "number") {
            setPendingInquiriesCount(data.count);
          }
        })
        .catch(() => {});
    }
  }, [effectiveUser.role, pathname]);

  const handleSignOut = async () => {
    try {
      await clearSession();
      await signOut(auth);
    } catch {}
    window.location.href = "/portal/login";
  };

  const handleSaveNewPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError("");
    if (!newPassword || newPassword.length < 6) {
      setPasswordError("Password must be at least 6 characters long.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("Passwords do not match.");
      return;
    }

    setPasswordLoading(true);
    try {
      if (auth.currentUser) {
        await updatePassword(auth.currentUser, newPassword).catch(() => undefined);
      }
      const res = await fetch("/api/portal/members", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "password_changed",
          uid: user.uid,
          newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to update password");
      }

      setPasswordSuccess(true);
      setTimeout(() => {
        setShowPasswordModal(false);
      }, 1500);
    } catch (err: any) {
      setPasswordError("Failed to update password: " + err.message);
    } finally {
      setPasswordLoading(false);
    }
  };

  const getSectionTitle = () => {
    const segments = pathname.split("/").filter(Boolean);
    if (segments.length <= 1) return "Dashboard";
    const sub = segments[1];
    switch (sub) {
      case "members": return "Members Directory";
      case "units": return "Church Units";
      case "attendance": return "Attendance & Headcounts";
      case "events": return "Events & Calendar";
      case "finance": return "Finance Overview";
      case "pastoral": return "Pastoral Care";
      case "testimonies": return "Testimonies & Prayers";
      case "courses": return "Theological Courses";
      case "facility": return "Facility & Assets";
      case "audit": return "Audit Log";
      case "reports": return "Monthly Executive Reports";
      case "settings": return "Settings & Church Profile";
      case "unit": return "Unit Management";
      case "member": return "Member Portal";
      default: return sub.charAt(0).toUpperCase() + sub.slice(1);
    }
  };

  const isModerator =
    user.email.toLowerCase() === "thepublishershouse007@gmail.com";
  const canImpersonate = isModerator;

  return (
    <div style={{ display: "flex", minHeight: "100vh", backgroundColor: "#F4F6FB", overflowX: "hidden" }}>
      <Sidebar
        user={effectiveUser}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        collapsed={sidebarCollapsed}
        setCollapsed={setSidebarCollapsed}
      />
      <main className={`portal-main-content ${sidebarCollapsed ? "collapsed" : ""}`}>
        
        {/* Impersonation Banner */}
        {previewRole && (
          <div
            style={{
              backgroundColor: "#7C3AED",
              color: "#FFFFFF",
              padding: "10px 40px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              fontSize: "12.5px",
              fontFamily: "var(--font-montserrat-family, 'Montserrat', sans-serif)",
              fontWeight: 600,
              boxShadow: "0 2px 8px rgba(124, 58, 237, 0.25)",
              position: "sticky",
              top: 0,
              zIndex: 35,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
              <span>👁️ Impersonation Mode Active:</span>
              <span style={{ backgroundColor: "rgba(255,255,255,0.2)", padding: "2px 8px", borderRadius: "4px" }}>
                Viewing as {effectiveUser.displayName || getRoleLabel(previewRole)} ({getRoleLabel(effectiveUser.role)}{effectiveUser.assignedUnitId ? ` · ${effectiveUser.assignedUnitId}` : ""})
              </span>
            </div>
            <button
              onClick={exitPreview}
              style={{
                backgroundColor: "#FFFFFF",
                color: "#7C3AED",
                border: "none",
                borderRadius: "6px",
                padding: "4px 12px",
                fontSize: "11px",
                fontWeight: 700,
                textTransform: "uppercase",
                cursor: "pointer",
              }}
            >
              Exit Preview Mode ✕
            </button>
          </div>
        )}

        {/* Top bar matching Figma */}
        <div
          className="portal-topbar"
          style={{
            position: "sticky",
            top: previewRole ? "40px" : 0,
            zIndex: 30,
          }}
        >
          {/* Left: Mobile Hamburger & Section Breadcrumb */}
          <div style={{ display: "flex", alignItems: "center", gap: "10px", minWidth: 0 }}>
            <button
              onClick={() => setMobileOpen(true)}
              className="portal-mobile-hamburger"
              aria-label="Open sidebar menu"
              title="Open Navigation Drawer"
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="3" y1="12" x2="21" y2="12"></line>
                <line x1="3" y1="6" x2="21" y2="6"></line>
                <line x1="3" y1="18" x2="21" y2="18"></line>
              </svg>
            </button>

            <div
              style={{
                fontFamily: "var(--font-montserrat-family, 'Montserrat', sans-serif)",
                fontSize: "11px",
                fontWeight: 600,
                letterSpacing: "0.14em",
                textTransform: "uppercase",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              <span style={{ color: "#1F46C8" }}>TPH</span>
              <span style={{ color: "#D5DCF2", margin: "0 6px" }}>/</span>
              <span style={{ color: "#141C6E" }}>{getSectionTitle()}</span>
            </div>

            {/* Quick Context Switcher for Dual-Role Admins & Unit Heads (3-Way Seamless Switcher) */}
            {(() => {
              const emailClean = (effectiveUser.email || "").trim().toLowerCase();
              const dualMatch = DUAL_ROLE_PASTORS[emailClean];
              const resolvedUnitId = dualMatch ? dualMatch.unitId : normalizeUnitId(effectiveUser.assignedUnitId);
              const userUnit = UNITS.find((u) => u.id === resolvedUnitId);

              const isSuperOrAdmin =
                effectiveUser.role === "super_admin" ||
                effectiveUser.role === "admin" ||
                effectiveUser.role === "portal_manager";

              const isUnitHead = Boolean(
                effectiveUser.role === "unit_head" ||
                effectiveUser.isUnitHead ||
                effectiveUser.roles?.includes("unit_head") ||
                dualMatch
              );

              const isDualAdmin = (isSuperOrAdmin && isUnitHead && Boolean(userUnit)) || Boolean(dualMatch);

              const isUnitRoute = pathname.startsWith("/portal/unit");
              const isMemberRoute = pathname.startsWith("/portal/member");
              const isAdminRoute = !isUnitRoute && !isMemberRoute && pathname.startsWith("/portal");

              if (isDualAdmin && userUnit) {
                return (
                  <div
                    className="portal-desktop-only"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      backgroundColor: "#EEF2FF",
                      borderRadius: "10px",
                      padding: "3px",
                      border: "1px solid #C7D2FE",
                      marginLeft: "14px",
                      gap: "2px",
                    }}
                  >
                    {/* 1. Admin Dashboard */}
                    <Link
                      href="/portal"
                      title="Church Administration Dashboard"
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "5px",
                        padding: "5px 12px",
                        borderRadius: "7px",
                        backgroundColor: isAdminRoute ? "#1F46C8" : "transparent",
                        color: isAdminRoute ? "#FFFFFF" : "#3730A3",
                        fontSize: "11px",
                        fontWeight: 700,
                        textDecoration: "none",
                        fontFamily: "var(--font-montserrat-family, 'Montserrat', sans-serif)",
                        transition: "all 0.15s ease",
                      }}
                    >
                      <span>🏛️ Admin</span>
                    </Link>

                    {/* 2. Unit Command Center */}
                    <Link
                      href="/portal/unit"
                      title={`${userUnit.name} Unit Command Center`}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "5px",
                        padding: "5px 12px",
                        borderRadius: "7px",
                        backgroundColor: isUnitRoute ? "#1F46C8" : "transparent",
                        color: isUnitRoute ? "#FFFFFF" : "#3730A3",
                        fontSize: "11px",
                        fontWeight: 700,
                        textDecoration: "none",
                        fontFamily: "var(--font-montserrat-family, 'Montserrat', sans-serif)",
                        transition: "all 0.15s ease",
                      }}
                    >
                      <span>🛡️ {userUnit.name}</span>
                    </Link>

                    {/* 3. My Member Profile */}
                    <Link
                      href="/portal/member"
                      title="Personal Member Profile & Spiritual Walk"
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "5px",
                        padding: "5px 12px",
                        borderRadius: "7px",
                        backgroundColor: isMemberRoute ? "#1F46C8" : "transparent",
                        color: isMemberRoute ? "#FFFFFF" : "#3730A3",
                        fontSize: "11px",
                        fontWeight: 700,
                        textDecoration: "none",
                        fontFamily: "var(--font-montserrat-family, 'Montserrat', sans-serif)",
                        transition: "all 0.15s ease",
                      }}
                    >
                      <span>👤 Member</span>
                    </Link>
                  </div>
                );
              }

              if (isUnitHead && userUnit) {
                return (
                  <div className="portal-desktop-only" style={{ display: "flex", alignItems: "center", gap: "6px", marginLeft: "14px" }}>
                    <Link
                      href={isUnitRoute ? "/portal/member" : "/portal/unit"}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "6px",
                        padding: "4px 12px",
                        backgroundColor: "#EEF2FF",
                        border: "1px solid #C7D2FE",
                        borderRadius: "20px",
                        color: "#3730A3",
                        fontSize: "11px",
                        fontWeight: 700,
                        textDecoration: "none",
                        fontFamily: "var(--font-montserrat-family, 'Montserrat', sans-serif)",
                      }}
                    >
                      <span>{isUnitRoute ? "👤 Switch to Member Profile →" : `🛡️ Switch to ${userUnit.name} Command →`}</span>
                    </Link>
                  </div>
                );
              }

              return null;
            })()}
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "8px", justifyContent: "flex-end" }}>
            
            {/* Moderator-Only Controls (Desktop Topbar View) */}
            {isModerator && (
              <div className="portal-desktop-only" style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                {/* Campus Filter Dropdown */}
                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  <span style={{ fontSize: "11px", fontWeight: 600, color: "#747CA1", textTransform: "uppercase" }}>Campus:</span>
                  <select
                    value={campus}
                    onChange={(e) => setCampus(e.target.value as any)}
                    style={{
                      padding: "6px 10px",
                      borderRadius: "8px",
                      border: "1px solid #D5DCF2",
                      backgroundColor: "#F4F6FB",
                      fontFamily: "var(--font-montserrat-family, 'Montserrat', sans-serif)",
                      fontSize: "12px",
                      fontWeight: 600,
                      color: "#141C6E",
                      outline: "none",
                      cursor: "pointer",
                    }}
                  >
                    <option value="all">🌐 All Campuses</option>
                    <option value="jos">📍 Jos Headquarters</option>
                    <option value="abuja">📍 Abuja Campus</option>
                  </select>
                </div>

                {/* Role Preview Mode Impersonation Dropdown (All Units & Key Leadership Profiles) */}
                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  <select
                    value={previewLeaderKey || (previewRole ? (previewUnitId ? `${previewRole}_${previewUnitId}` : previewRole) : "")}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (!val) {
                        exitPreview();
                      } else if (val === "leader_theophilus") {
                        startLeaderPreview("leader_theophilus", {
                          displayName: "Pastor Theophilus Makinde",
                          email: "tmakind@gmail.com",
                          phone: "+234 8162264549",
                          role: "admin",
                          roles: ["admin", "unit_head"],
                          isUnitHead: true,
                          assignedUnitId: "media_technical",
                          headedUnitIds: ["media_technical"],
                        });
                      } else if (val === "leader_ngbede") {
                        startLeaderPreview("leader_ngbede", {
                          displayName: "Pastor Ngbede Odeh",
                          email: "odehngbes@gmail.com",
                          phone: "+234 8186335861",
                          role: "super_admin",
                          roles: ["super_admin", "unit_head"],
                          isUnitHead: true,
                          assignedUnitId: "editorial",
                          headedUnitIds: ["editorial"],
                        });
                      } else if (val === "leader_damilare") {
                        startLeaderPreview("leader_damilare", {
                          displayName: "Pastor Ayodele Oluwadamilare",
                          email: "ayodeledare86@gmail.com",
                          phone: "+234 8035036498",
                          role: "admin",
                          roles: ["admin", "unit_head"],
                          isUnitHead: true,
                          assignedUnitId: "prayer",
                          headedUnitIds: ["prayer"],
                        });
                      } else if (val === "leader_ifedayo") {
                        startLeaderPreview("leader_ifedayo", {
                          displayName: "Ifedayo Mary Agunbiade",
                          email: "maryomoyele@gmail.com",
                          phone: "+234 8108697026",
                          role: "unit_head",
                          roles: ["unit_head"],
                          isUnitHead: true,
                          assignedUnitId: "welfare",
                          headedUnitIds: ["welfare", "children"],
                        });
                      } else if (val === "leader_david_jatto") {
                        startLeaderPreview("leader_david_jatto", {
                          displayName: "David Jatto",
                          email: "davidjatto2020@gmail.com",
                          phone: "+234 8139063144",
                          role: "unit_head",
                          roles: ["unit_head"],
                          isUnitHead: true,
                          assignedUnitId: "protocol",
                          headedUnitIds: ["protocol", "transportation", "sanctuary"],
                        });
                      } else if (val === "leader_cyprian") {
                        startLeaderPreview("leader_cyprian", {
                          displayName: "Cyprian Dalong",
                          email: "cyprian@thepublishershouse.org",
                          phone: "+234 8139063144",
                          role: "unit_head",
                          roles: ["unit_head"],
                          isUnitHead: true,
                          assignedUnitId: "followup_hospitality",
                          headedUnitIds: ["followup_hospitality"],
                        });
                      } else if (val === "leader_alex") {
                        startLeaderPreview("leader_alex", {
                          displayName: "Alex Rindap",
                          email: "alex@thepublishershouse.org",
                          phone: "+234 8139063144",
                          role: "unit_head",
                          roles: ["unit_head"],
                          isUnitHead: true,
                          assignedUnitId: "discipleship_evangelism",
                          headedUnitIds: ["discipleship_evangelism"],
                        });
                      } else if (val.startsWith("unit_head_")) {
                        const unitId = val.replace("unit_head_", "");
                        startPreview("unit_head", unitId);
                      } else if (val.startsWith("member_")) {
                        const unitId = val.replace("member_", "");
                        startPreview("member", unitId);
                      } else {
                        startPreview(val as UserRole);
                      }
                    }}
                    style={{
                      padding: "6px 12px",
                      borderRadius: "8px",
                      border: "1px solid #C4B5FD",
                      backgroundColor: (previewRole || previewLeaderKey) ? "#EDE9FE" : "#F4F6FB",
                      color: (previewRole || previewLeaderKey) ? "#6D28D9" : "#141C6E",
                      fontFamily: "var(--font-montserrat-family, 'Montserrat', sans-serif)",
                      fontSize: "12px",
                      fontWeight: 600,
                      outline: "none",
                      cursor: "pointer",
                      maxWidth: "260px",
                    }}
                  >
                    <option value="">👁️ Role Preview: Normal</option>
                    <optgroup label="── DUAL-ROLE PASTORS & SPECIFIC LEADERS ──">
                      <option value="leader_theophilus">Pastor Theophilus Makinde (Admin · Media & Tech Head)</option>
                      <option value="leader_ngbede">Pastor Ngbede Odeh (Super Admin · Editorial Head)</option>
                      <option value="leader_damilare">Pastor Damilare Ayodele (Admin · Prayer Head)</option>
                      <option value="leader_ifedayo">Ifedayo Mary Agunbiade (Head of Welfare & Children)</option>
                      <option value="leader_david_jatto">David Jatto (Protocol, Transportation & Sanctuary)</option>
                      <option value="leader_cyprian">Cyprian Dalong (Head of Follow-Up & Hospitality)</option>
                      <option value="leader_alex">Alex Rindap (Head of Discipleship & Evangelism)</option>
                    </optgroup>
                    <optgroup label="── GENERIC LEADERSHIP TIERS ──">
                      <option value="super_admin">Viewing as Super Admin</option>
                      <option value="admin">Viewing as Administrator</option>
                      <option value="portal_manager">Viewing as Portal Manager (007)</option>
                    </optgroup>
                    <optgroup label={`── PREVIEW AS UNIT HEAD (${UNITS.length} UNITS) ──`}>
                      {UNITS.map((u) => (
                        <option key={`head_${u.id}`} value={`unit_head_${u.id}`}>
                          Head of {u.name}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label={`── PREVIEW AS UNIT WORKER (${UNITS.length} UNITS) ──`}>
                      {UNITS.map((u) => (
                        <option key={`mem_${u.id}`} value={`member_${u.id}`}>
                          Worker in {u.name}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="── GENERAL CONGREGATION ──">
                      <option value="member">Regular Member (No Unit Assigned)</option>
                    </optgroup>
                  </select>
                </div>
              </div>
            )}

            {/* Enable Push Notifications Button — only shown when permission not yet granted */}
            {permissionState !== "granted" && permissionState !== "denied" && permissionState !== "unsupported" && (
              <button
                onClick={requestPermissionAndSubscribe}
                title="Enable push notifications so you get alerts on your phone"
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "5px",
                  padding: "6px 12px",
                  backgroundColor: "#1F46C8",
                  color: "#FFFFFF",
                  border: "none",
                  borderRadius: "8px",
                  fontSize: "11.5px",
                  fontWeight: 700,
                  cursor: "pointer",
                  fontFamily: "var(--font-montserrat-family, 'Montserrat', sans-serif)",
                  whiteSpace: "nowrap",
                }}
              >
                🔔 Enable Notifications
              </button>
            )}

            {/* PWA App Install Button */}
            <PwaInstallPrompt />

            {/* Notification Center */}
            <NotificationBell />

            {/* User Name Badge (Desktop only) */}
            <span
              className="portal-desktop-only"
              style={{
                fontFamily: "var(--font-montserrat-family, 'Montserrat', sans-serif)",
                fontSize: "12.5px",
                fontWeight: 600,
                color: "#141C6E",
              }}
            >
              {effectiveUser.displayName}
            </span>

            {/* Mobile / Header User Avatar Pill with green online status dot */}
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                width: "32px",
                height: "32px",
                position: "relative",
                flexShrink: 0,
              }}
              title={effectiveUser.displayName}
            >
              <div
                style={{
                  width: "100%",
                  height: "100%",
                  borderRadius: "50%",
                  backgroundColor: "#1F46C8",
                  color: "#FFFFFF",
                  fontSize: "12px",
                  fontWeight: 700,
                  fontFamily: "var(--font-montserrat-family, 'Montserrat', sans-serif)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  overflow: "hidden",
                }}
              >
                {effectiveUser.photoURL ? (
                  <img
                    src={effectiveUser.photoURL}
                    alt={effectiveUser.displayName}
                    style={{
                      width: "100%",
                      height: "100%",
                      borderRadius: "50%",
                      objectFit: "cover",
                    }}
                  />
                ) : (
                  <span>{effectiveUser.displayName?.[0]?.toUpperCase() || "M"}</span>
                )}
              </div>
              <span
                style={{
                  position: "absolute",
                  bottom: "-1px",
                  right: "-1px",
                  width: "8px",
                  height: "8px",
                  borderRadius: "50%",
                  backgroundColor: "#10B981",
                  border: "1.5px solid #FFFFFF",
                  zIndex: 2,
                }}
              />
            </div>

            {/* Pastoral Inquiries Notification Bell for Pastors & Leadership */}
            {(effectiveUser.role === "super_admin" || effectiveUser.role === "admin" || effectiveUser.role === "portal_manager") && (
              <Link
                href="/portal/pastoral?tab=inquiries"
                title={pendingInquiriesCount > 0 ? `${pendingInquiriesCount} Pending Member Inquiry${pendingInquiriesCount > 1 ? "ies" : ""}` : "Pastoral Inquiries"}
                style={{
                  position: "relative",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: "34px",
                  height: "34px",
                  borderRadius: "8px",
                  backgroundColor: pendingInquiriesCount > 0 ? "#FEF3C7" : "#F4F6FB",
                  border: pendingInquiriesCount > 0 ? "1px solid #F59E0B" : "1px solid #D5DCF2",
                  color: pendingInquiriesCount > 0 ? "#B45309" : "#141C6E",
                  textDecoration: "none",
                  cursor: "pointer",
                  transition: "all 0.15s ease",
                  flexShrink: 0,
                }}
              >
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
                  <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
                </svg>
                {pendingInquiriesCount > 0 && (
                  <span
                    style={{
                      position: "absolute",
                      top: "-4px",
                      right: "-4px",
                      backgroundColor: "#DC2626",
                      color: "#FFFFFF",
                      fontSize: "10px",
                      fontWeight: 800,
                      padding: "1px 5px",
                      borderRadius: "10px",
                      lineHeight: "14px",
                      minWidth: "16px",
                      textAlign: "center",
                      boxShadow: "0 2px 4px rgba(220,38,38,0.3)",
                    }}
                  >
                    {pendingInquiriesCount}
                  </span>
                )}
              </Link>
            )}

            {/* Sign Out Button */}
            <button
              onClick={handleSignOut}
              title="Sign Out of Portal"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                padding: "7px 10px",
                backgroundColor: "#FEE2E2",
                border: "1px solid #FECACA",
                borderRadius: "8px",
                color: "#DC2626",
                fontFamily: "var(--font-montserrat-family, 'Montserrat', sans-serif)",
                fontSize: "12px",
                fontWeight: 600,
                cursor: "pointer",
                transition: "all 0.15s ease",
              }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
                <polyline points="16 17 21 12 16 7"></polyline>
                <line x1="21" y1="12" x2="9" y2="12"></line>
              </svg>
              <span className="portal-desktop-only">Sign Out</span>
            </button>
          </div>
        </div>

        {/* Moderator Strip for Mobile View */}
        {isModerator && (
          <div
            className="portal-moderator-strip"
            style={{
              padding: "8px 14px",
              backgroundColor: "#EEF2FB",
              borderBottom: "1px solid #D5DCF2",
              alignItems: "center",
              gap: "8px",
              overflowX: "auto",
              whiteSpace: "nowrap",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "6px", flexShrink: 0 }}>
              <span style={{ fontSize: "10.5px", fontWeight: 700, color: "#4A5490", textTransform: "uppercase" }}>Campus:</span>
              <select
                value={campus}
                onChange={(e) => setCampus(e.target.value as any)}
                style={{
                  padding: "5px 8px",
                  borderRadius: "6px",
                  border: "1px solid #D5DCF2",
                  backgroundColor: "#FFFFFF",
                  fontFamily: "var(--font-montserrat-family, 'Montserrat', sans-serif)",
                  fontSize: "11.5px",
                  fontWeight: 600,
                  color: "#141C6E",
                  outline: "none",
                }}
              >
                <option value="all">🌐 All Campuses</option>
                <option value="jos">📍 Jos</option>
                <option value="abuja">📍 Abuja</option>
              </select>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "6px", flexShrink: 0 }}>
              <span style={{ fontSize: "10.5px", fontWeight: 700, color: "#4A5490", textTransform: "uppercase" }}>Role:</span>
              <select
                value={previewRole ? (previewUnitId ? `${previewRole}_${previewUnitId}` : previewRole) : ""}
                onChange={(e) => {
                  const val = e.target.value;
                  if (!val) {
                    exitPreview();
                  } else if (val.startsWith("unit_head_")) {
                    const unitId = val.replace("unit_head_", "");
                    startPreview("unit_head", unitId);
                  } else if (val.startsWith("member_")) {
                    const unitId = val.replace("member_", "");
                    startPreview("member", unitId);
                  } else {
                    startPreview(val as UserRole);
                  }
                }}
                style={{
                  padding: "5px 8px",
                  borderRadius: "6px",
                  border: "1px solid #C4B5FD",
                  backgroundColor: previewRole ? "#EDE9FE" : "#FFFFFF",
                  color: previewRole ? "#6D28D9" : "#141C6E",
                  fontFamily: "var(--font-montserrat-family, 'Montserrat', sans-serif)",
                  fontSize: "11.5px",
                  fontWeight: 600,
                  outline: "none",
                }}
              >
                <option value="">👁️ Normal</option>
                <optgroup label="👑 Leadership">
                  <option value="super_admin">Super Admin</option>
                  <option value="admin">Administrator</option>
                  <option value="portal_manager">Portal Manager</option>
                </optgroup>
                <optgroup label="🛡️ Preview as Unit Head (13 Units)">
                  {UNITS.map((u) => (
                    <option key={`m_head_${u.id}`} value={`unit_head_${u.id}`}>
                      Head of {u.name}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="👥 Preview as Unit Worker (13 Units)">
                  {UNITS.map((u) => (
                    <option key={`m_mem_${u.id}`} value={`member_${u.id}`}>
                      Worker in {u.name}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>
          </div>
        )}

        {/* Content Page area */}
        <div className="portal-content-pad" style={{ maxWidth: "1600px", margin: "0 auto" }}>
          {children}
        </div>

        {/* First-Time Mobile Push Notification Sheet */}
        <PushNotificationPrompt user={effectiveUser} />

        {/* ── MOBILE APP BOTTOM NAVIGATION BAR (Role-Adaptive, Piggyvest Standard) ── */}
        <nav
          className="portal-mobile-bottom-nav"
          style={{
            position: "fixed",
            bottom: 0,
            left: 0,
            right: 0,
            height: "62px",
            backgroundColor: "#FFFFFF",
            borderTop: "1px solid #D5DCF2",
            boxShadow: "0 -4px 18px rgba(14, 21, 86, 0.08)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-around",
            zIndex: 100,
            padding: "0 4px",
          }}
        >
          {(() => {
            const isAdminRole =
              effectiveUser.role === "admin" ||
              effectiveUser.role === "super_admin" ||
              effectiveUser.role === "portal_manager";
            const isUnitHeadRole = effectiveUser.role === "unit_head";

            const items = isAdminRole
              ? [
                  {
                    href: "/portal",
                    label: "Overview",
                    icon: (active: boolean) => (
                      <svg width="19" height="19" viewBox="0 0 24 24" fill={active ? "#1F46C8" : "none"} stroke={active ? "#1F46C8" : "#64748B"} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                        <polyline points="9 22 9 12 15 12 15 22" />
                      </svg>
                    ),
                  },
                  {
                    href: "/portal/members",
                    label: "Members",
                    icon: (active: boolean) => (
                      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke={active ? "#1F46C8" : "#64748B"} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                        <circle cx="9" cy="7" r="4" />
                        <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                      </svg>
                    ),
                  },
                  {
                    href: "/portal/attendance",
                    label: "Attendance",
                    icon: (active: boolean) => (
                      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke={active ? "#1F46C8" : "#64748B"} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M9 11l3 3L22 4" />
                        <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
                      </svg>
                    ),
                  },
                  {
                    href: "/portal/events",
                    label: "Events",
                    icon: (active: boolean) => (
                      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke={active ? "#1F46C8" : "#64748B"} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                        <line x1="16" y1="2" x2="16" y2="6" />
                        <line x1="8" y1="2" x2="8" y2="6" />
                        <line x1="3" y1="10" x2="21" y2="10" />
                      </svg>
                    ),
                  },
                  {
                    href: "/portal/settings",
                    label: "Settings",
                    icon: (active: boolean) => (
                      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke={active ? "#1F46C8" : "#64748B"} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="12" r="3" />
                        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
                      </svg>
                    ),
                  },
                ]
              : isUnitHeadRole
              ? [
                  {
                    href: "/portal/unit",
                    label: "Unit Home",
                    icon: (active: boolean) => (
                      <svg width="19" height="19" viewBox="0 0 24 24" fill={active ? "#1F46C8" : "none"} stroke={active ? "#1F46C8" : "#64748B"} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                        <polyline points="9 22 9 12 15 12 15 22" />
                      </svg>
                    ),
                  },
                  {
                    href: "/portal/unit/roster",
                    label: "Roster",
                    icon: (active: boolean) => (
                      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke={active ? "#1F46C8" : "#64748B"} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
                        <rect x="8" y="2" width="8" height="4" rx="1" ry="1" />
                      </svg>
                    ),
                  },
                  {
                    href: "/portal/unit/swaps",
                    label: "Swaps",
                    icon: (active: boolean) => (
                      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke={active ? "#1F46C8" : "#64748B"} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="17 1 21 5 17 9" />
                        <path d="M3 11V9a4 4 0 0 1 4-4h14" />
                        <polyline points="7 23 3 19 7 15" />
                        <path d="M21 13v2a4 4 0 0 1-4 4H3" />
                      </svg>
                    ),
                  },
                  {
                    href: "/portal/unit/attendance",
                    label: "Attendance",
                    icon: (active: boolean) => (
                      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke={active ? "#1F46C8" : "#64748B"} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M9 11l3 3L22 4" />
                        <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
                      </svg>
                    ),
                  },
                  {
                    href: "/portal/settings",
                    label: "Settings",
                    icon: (active: boolean) => (
                      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke={active ? "#1F46C8" : "#64748B"} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="12" r="3" />
                        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
                      </svg>
                    ),
                  },
                ]
              : [
                  {
                    href: "/portal/member",
                    label: "Home",
                    icon: (active: boolean) => (
                      <svg width="19" height="19" viewBox="0 0 24 24" fill={active ? "#1F46C8" : "none"} stroke={active ? "#1F46C8" : "#64748B"} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                        <polyline points="9 22 9 12 15 12 15 22" />
                      </svg>
                    ),
                  },
                  {
                    href: "/portal/member/courses",
                    label: "Growth",
                    icon: (active: boolean) => (
                      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke={active ? "#1F46C8" : "#64748B"} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
                      </svg>
                    ),
                  },
                  {
                    href: "/portal/member/media",
                    label: "Media",
                    icon: (active: boolean) => (
                      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke={active ? "#1F46C8" : "#64748B"} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="12" r="10" />
                        <polygon points="10 8 16 12 10 16 10 8" />
                      </svg>
                    ),
                  },
                  {
                    href: "/portal/member/prayers",
                    label: "Prayers",
                    icon: (active: boolean) => (
                      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke={active ? "#1F46C8" : "#64748B"} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                      </svg>
                    ),
                  },
                  {
                    href: "/portal/settings",
                    label: "Settings",
                    icon: (active: boolean) => (
                      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke={active ? "#1F46C8" : "#64748B"} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="12" r="3" />
                        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
                      </svg>
                    ),
                  },
                ];

            return items.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "3px",
                    textDecoration: "none",
                    flex: 1,
                    padding: "6px 0",
                    transition: "transform 0.15s ease",
                  }}
                >
                  {item.icon(isActive)}
                  <span
                    style={{
                      fontFamily: "var(--font-montserrat-family, 'Montserrat', sans-serif)",
                      fontSize: "10px",
                      fontWeight: isActive ? 700 : 500,
                      color: isActive ? "#1F46C8" : "#64748B",
                    }}
                  >
                    {item.label}
                  </span>
                </Link>
              );
            });
          })()}
        </nav>
      </main>

      {/* Force Change Password Modal for First-time Sign In */}
      {showPasswordModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(14, 21, 86, 0.7)",
            backdropFilter: "blur(6px)",
            zIndex: 1000,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
          }}
        >
          <div
            style={{
              backgroundColor: "#FFFFFF",
              borderRadius: "16px",
              padding: "36px",
              maxWidth: "460px",
              width: "100%",
              boxShadow: "0 20px 40px rgba(14, 21, 86, 0.25)",
              border: "1px solid #D5DCF2",
            }}
          >
            <div style={{ textAlign: "center", marginBottom: "24px" }}>
              <div style={{ fontSize: "36px", marginBottom: "12px" }}>🔐</div>
              <h2
                style={{
                  fontFamily: "var(--font-montserrat-family, 'Montserrat', sans-serif)",
                  fontWeight: 800,
                  fontSize: "20px",
                  color: "#141C6E",
                  margin: "0 0 8px",
                }}
              >
                Set Your Permanent Password
              </h2>
              <p
                style={{
                  fontFamily: "var(--font-montserrat-family, 'Montserrat', sans-serif)",
                  fontSize: "13px",
                  color: "#4A5490",
                  lineHeight: "1.5",
                  margin: 0,
                }}
              >
                Welcome, <strong>{user.displayName}</strong>. You signed in using a temporary credentials invitation. To protect your account, please set a new personal password now.
              </p>
            </div>

            {passwordSuccess ? (
              <div style={{ padding: "20px", textAlign: "center", backgroundColor: "#E4F5EA", borderRadius: "10px", color: "#0F6B38", fontWeight: 700 }}>
                ✓ Password updated successfully! Welcome aboard.
              </div>
            ) : (
              <form onSubmit={handleSaveNewPassword} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                    <label style={{ fontSize: "11px", fontWeight: 600, color: "#4A5490", textTransform: "uppercase" }}>
                      New Password (Min. 6 Characters) *
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowModalPassword(!showModalPassword)}
                      style={{ background: "none", border: "none", color: "#1F46C8", fontSize: "11px", fontWeight: 600, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: "4px" }}
                    >
                      {showModalPassword ? "Hide" : "Show"}
                    </button>
                  </div>
                  <div style={{ position: "relative" }}>
                    <input
                      type={showModalPassword ? "text" : "password"}
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Enter new password"
                      style={{
                        width: "100%",
                        padding: "10px 40px 10px 14px",
                        borderRadius: "8px",
                        border: "1px solid #D5DCF2",
                        fontSize: "14px",
                        outline: "none",
                        boxSizing: "border-box",
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowModalPassword(!showModalPassword)}
                      style={{ position: "absolute", right: "12px", top: "50%", transform: "translateY(-50%)", background: "none", border: "none", color: "#64748B", cursor: "pointer", padding: "4px", display: "flex", alignItems: "center" }}
                      aria-label={showModalPassword ? "Hide password" : "Show password"}
                    >
                      {showModalPassword ? (
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>
                      ) : (
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "11px", fontWeight: 600, color: "#4A5490", textTransform: "uppercase", marginBottom: "6px" }}>
                    Confirm New Password *
                  </label>
                  <div style={{ position: "relative" }}>
                    <input
                      type={showModalPassword ? "text" : "password"}
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repeat new password"
                      style={{
                        width: "100%",
                        padding: "10px 40px 10px 14px",
                        borderRadius: "8px",
                        border: "1px solid #D5DCF2",
                        fontSize: "14px",
                        outline: "none",
                        boxSizing: "border-box",
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowModalPassword(!showModalPassword)}
                      style={{ position: "absolute", right: "12px", top: "50%", transform: "translateY(-50%)", background: "none", border: "none", color: "#64748B", cursor: "pointer", padding: "4px", display: "flex", alignItems: "center" }}
                      aria-label={showModalPassword ? "Hide password" : "Show password"}
                    >
                      {showModalPassword ? (
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>
                      ) : (
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
                      )}
                    </button>
                  </div>
                </div>

                {passwordError && (
                  <div style={{ fontSize: "12px", color: "#DC2626", fontWeight: 600 }}>
                    {passwordError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={passwordLoading}
                  style={{
                    backgroundColor: "#1F46C8",
                    color: "#FFFFFF",
                    border: "none",
                    borderRadius: "8px",
                    padding: "12px",
                    fontWeight: 700,
                    fontSize: "13px",
                    textTransform: "uppercase",
                    letterSpacing: "0.06em",
                    cursor: passwordLoading ? "not-allowed" : "pointer",
                    marginTop: "8px",
                  }}
                >
                  {passwordLoading ? "Saving Password..." : "Update Password & Enter Portal"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

    </div>
  );
}

export default function PortalShell({
  user,
  children,
}: {
  user: PortalUser;
  children: React.ReactNode;
}) {
  return (
    <PortalProvider user={user}>
      <PortalHeaderAndContent user={user}>{children}</PortalHeaderAndContent>
    </PortalProvider>
  );
}
