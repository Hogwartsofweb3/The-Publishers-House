"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { usePortal } from "@/lib/portalContext";
import { normalizeUnitId, getHeadedUnits } from "@/lib/portalAuth";

type HeadcountStatus =
  | "pending_unit_head"
  | "submitted_to_admin"
  | "approved_by_admin"
  | "rejected";

interface UsherHeadcountRecord {
  id: string;
  date: string;
  serviceName: string;
  men: number;
  women: number;
  children: number;
  total: number;
  notes: string;
  campus: "jos" | "abuja";
  status: HeadcountStatus;
  submittedByUid: string;
  submittedByName: string;
  submittedByEmail: string;
  submittedByRole: "member" | "unit_head" | "admin";
  submittedAt: string;
  verifiedByName?: string;
  pushedToAdminAt?: string;
  unitHeadNotes?: string;
  approvedByName?: string;
  approvedAt?: string;
  adminNotes?: string;
}

const FONT = "var(--font-montserrat-family, 'Montserrat', sans-serif)";

const SERVICE_OPTIONS = [
  "Sunday Word & Worship Celebration (9:00 AM WAT)",
  "Thursday Doctrine & Prayer Encounter (4:30 PM WAT)",
  "The Forge — Monthly Thursday Encounter (4:30 PM WAT)",
  "The Forge — Monthly Friday Vigil (8:00 PM WAT)",
  "Festival of Light (FOL)",
  "Merismos Prophetic Conference",
  "Special Gathering / Custom",
];

function getStatusBadge(status: HeadcountStatus) {
  switch (status) {
    case "pending_unit_head":
      return {
        label: "Pending Unit Head",
        bg: "#FEF3C7",
        color: "#92400E",
        border: "#FDE68A",
      };
    case "submitted_to_admin":
      return {
        label: "Sent to Church Admin",
        bg: "#DBEAFE",
        color: "#1E40AF",
        border: "#BFDBFE",
      };
    case "approved_by_admin":
      return {
        label: "Approved & Added ✓",
        bg: "#DCFCE7",
        color: "#166534",
        border: "#BBF7D0",
      };
    case "rejected":
      return {
        label: "Returned / Rejected",
        bg: "#FEE2E2",
        color: "#991B1B",
        border: "#FECACA",
      };
  }
}

export default function UsheringHeadcountPage() {
  const { effectiveUser, activeUnitId } = usePortal();

  const [records, setRecords] = useState<UsherHeadcountRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [bannerMsg, setBannerMsg] = useState("");

  // New Entry Form State
  const [date, setDate] = useState("");
  const [serviceName, setServiceName] = useState(SERVICE_OPTIONS[0]);
  const [customService, setCustomService] = useState("");
  const [men, setMen] = useState<string>("");
  const [women, setWomen] = useState<string>("");
  const [children, setChildren] = useState<string>("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Unit Head Inline Edit / Verify State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editMen, setEditMen] = useState<number>(0);
  const [editWomen, setEditWomen] = useState<number>(0);
  const [editChildren, setEditChildren] = useState<number>(0);
  const [editNotes, setEditNotes] = useState<string>("");
  const [editUnitHeadNotes, setEditUnitHeadNotes] = useState<string>("");
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);

  // Archive Filters
  const [statusFilter, setStatusFilter] = useState<"all" | HeadcountStatus>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [monthFilter, setMonthFilter] = useState("all");

  // Determine effective permissions (works smoothly in normal & admin preview mode)
  const headedUnits = getHeadedUnits(effectiveUser);
  const normUnit = normalizeUnitId(activeUnitId || effectiveUser?.assignedUnitId);
  const isAdmin = Boolean(
    effectiveUser &&
      ["super_admin", "admin", "portal_manager"].includes(effectiveUser.role)
  );
  const isUsheringHead = Boolean(
    isAdmin ||
      headedUnits.some((u) => u.id === "ushering") ||
      (effectiveUser &&
        (effectiveUser.role === "unit_head" ||
          effectiveUser.isUnitHead ||
          effectiveUser.roles?.includes("unit_head")) &&
        normUnit === "ushering")
  );
  const isUsheringMember = normUnit === "ushering";
  const hasAccess = isAdmin || isUsheringHead || isUsheringMember;

  useEffect(() => {
    setDate(new Date().toISOString().split("T")[0]);
  }, []);

  const fetchRecords = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/portal/usher-headcount", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to load ushering headcounts.");
      }
      setRecords(Array.isArray(data.records) ? data.records : []);
    } catch (err: any) {
      setError(err.message || "Could not load records.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (hasAccess) {
      fetchRecords();
    } else {
      setLoading(false);
    }
  }, [hasAccess]);

  const liveTotal =
    Math.max(0, Number(men || 0)) +
    Math.max(0, Number(women || 0)) +
    Math.max(0, Number(children || 0));

  const handleSubmitNew = async (pushToAdmin: boolean) => {
    setError("");
    setBannerMsg("");

    if (!date) {
      setError("Please select the service date.");
      return;
    }
    if (liveTotal <= 0) {
      setError("Please enter a valid headcount (Men, Women, or Children must be greater than 0).");
      return;
    }

    const finalService =
      serviceName === "Special Gathering / Custom"
        ? customService.trim() || "Special Gathering"
        : serviceName;

    setSubmitting(true);
    try {
      const res = await fetch("/api/portal/usher-headcount", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date,
          serviceName: finalService,
          men: Math.max(0, Number(men || 0)),
          women: Math.max(0, Number(women || 0)),
          children: Math.max(0, Number(children || 0)),
          notes: notes.trim(),
          campus: effectiveUser?.campus || "jos",
          pushToAdmin: isUsheringHead && pushToAdmin,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to submit headcount.");
      }

      setMen("");
      setWomen("");
      setChildren("");
      setNotes("");
      setCustomService("");
      setBannerMsg(data.message || "Physical headcount recorded ✓");
      await fetchRecords();
      setTimeout(() => setBannerMsg(""), 5000);
    } catch (err: any) {
      setError(err.message || "Submission failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const startEdit = (rec: UsherHeadcountRecord) => {
    setEditingId(rec.id);
    setEditMen(rec.men);
    setEditWomen(rec.women);
    setEditChildren(rec.children);
    setEditNotes(rec.notes || "");
    setEditUnitHeadNotes(rec.unitHeadNotes || "");
  };

  const handlePushToAdmin = async (rec: UsherHeadcountRecord, useEditedValues: boolean) => {
    setActionBusyId(rec.id);
    setError("");
    setBannerMsg("");
    try {
      const payload = useEditedValues
        ? {
            id: rec.id,
            action: "push_to_admin",
            men: editMen,
            women: editWomen,
            children: editChildren,
            notes: editNotes,
            unitHeadNotes: editUnitHeadNotes,
          }
        : {
            id: rec.id,
            action: "push_to_admin",
          };

      const res = await fetch("/api/portal/usher-headcount", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to push to admins.");

      setEditingId(null);
      setBannerMsg(data.message || "Verified headcount pushed to Church Admins ✓");
      await fetchRecords();
      setTimeout(() => setBannerMsg(""), 5000);
    } catch (err: any) {
      setError(err.message || "Action failed.");
    } finally {
      setActionBusyId(null);
    }
  };

  const handleRejectByUnitHead = async (rec: UsherHeadcountRecord) => {
    const reason = prompt(
      `Optional note for returning ${rec.submittedByName}'s count (${rec.date}):`,
      rec.unitHeadNotes || ""
    );
    if (reason === null) return;

    setActionBusyId(rec.id);
    setError("");
    try {
      const res = await fetch("/api/portal/usher-headcount", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: rec.id,
          action: "reject_by_unit_head",
          unitHeadNotes: reason,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to reject entry.");
      setBannerMsg("Entry marked as returned/rejected.");
      await fetchRecords();
      setTimeout(() => setBannerMsg(""), 4000);
    } catch (err: any) {
      setError(err.message || "Failed to update entry.");
    } finally {
      setActionBusyId(null);
    }
  };

  // Pending queue for Ushering Unit Head
  const pendingQueue = useMemo(
    () => records.filter((r) => r.status === "pending_unit_head"),
    [records]
  );

  // Available months for dropdown filter
  const availableMonths = useMemo(() => {
    const set = new Set<string>();
    records.forEach((r) => {
      if (r.date && r.date.length >= 7) set.add(r.date.slice(0, 7));
    });
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [records]);

  // Filtered archive records
  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (monthFilter !== "all" && !r.date.startsWith(monthFilter)) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${r.date} ${r.serviceName} ${r.submittedByName} ${r.verifiedByName || ""} ${r.notes || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [records, statusFilter, monthFilter, searchQuery]);

  // Summary metrics across filtered records
  const summaryStats = useMemo(() => {
    const valid = filteredRecords.filter((r) => r.status !== "rejected");
    const totalServices = valid.length;
    const totalMen = valid.reduce((sum, r) => sum + Number(r.men || 0), 0);
    const totalWomen = valid.reduce((sum, r) => sum + Number(r.women || 0), 0);
    const totalKids = valid.reduce((sum, r) => sum + Number(r.children || 0), 0);
    const grandTotal = totalMen + totalWomen + totalKids;
    const avgTurnout = totalServices > 0 ? Math.round(grandTotal / totalServices) : 0;
    return { totalServices, totalMen, totalWomen, totalKids, grandTotal, avgTurnout };
  }, [filteredRecords]);

  // Export Ushering Headcount Archive to CSV
  const handleExportCSV = () => {
    if (filteredRecords.length === 0) {
      alert("No headcount records available to export.");
      return;
    }
    const headers = [
      "Date",
      "Service",
      "Men",
      "Women",
      "Children",
      "Total",
      "Status",
      "Submitted By",
      "Verified By (Ushering Head)",
      "Approved By (Church Admin)",
      "Notes",
    ];
    const escape = (val: string | number | undefined) => {
      const str = String(val ?? "").replace(/"/g, '""');
      return `"${str}"`;
    };
    const rows = filteredRecords.map((r) =>
      [
        escape(r.date),
        escape(r.serviceName),
        r.men,
        r.women,
        r.children,
        r.total,
        escape(getStatusBadge(r.status).label),
        escape(r.submittedByName),
        escape(r.verifiedByName || "—"),
        escape(r.approvedByName || "—"),
        escape([r.notes, r.unitHeadNotes].filter(Boolean).join(" | ")),
      ].join(",")
    );

    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    const suffix = monthFilter !== "all" ? monthFilter : new Date().toISOString().split("T")[0];
    link.setAttribute("download", `tph_ushering_headcounts_${suffix}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  if (!hasAccess) {
    return (
      <div
        style={{
          backgroundColor: "#FFFFFF",
          border: "1px solid #D5DCF2",
          borderRadius: "14px",
          padding: "40px 24px",
          textAlign: "center",
          fontFamily: FONT,
        }}
      >
        <div style={{ fontSize: "32px", marginBottom: "10px" }}>🛡️</div>
        <h2 style={{ margin: "0 0 8px", color: "#141C6E", fontSize: "18px", fontWeight: 800 }}>
          Ushering Department Only
        </h2>
        <p style={{ margin: "0 0 18px", color: "#4A5490", fontSize: "13px" }}>
          Physical sanctuary headcount submission is restricted to Ushering Unit members, the Head of Ushering Unit, and Church Administration.
        </p>
        <Link
          href="/portal/member"
          style={{
            display: "inline-block",
            padding: "10px 18px",
            borderRadius: "8px",
            backgroundColor: "#1F46C8",
            color: "#FFFFFF",
            textDecoration: "none",
            fontWeight: 600,
            fontSize: "13px",
          }}
        >
          ← Back to Portal
        </Link>
      </div>
    );
  }

  return (
    <div style={{ fontFamily: FONT }}>
      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          flexWrap: "wrap",
          gap: "16px",
          marginBottom: "24px",
        }}
      >
        <div>
          <div
            style={{
              fontSize: "11px",
              fontWeight: 700,
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              color: "#1F46C8",
              marginBottom: "6px",
            }}
          >
            Ushering Unit · Physical Sanctuary Count
          </div>
          <h1
            style={{
              margin: 0,
              fontSize: "clamp(22px, 3vw, 28px)",
              fontWeight: 800,
              color: "#141C6E",
              letterSpacing: "-0.02em",
            }}
          >
            Physical Headcount & Archive
          </h1>
          <p style={{ margin: "6px 0 0", fontSize: "13px", color: "#4A5490" }}>
            {isUsheringHead
              ? "Record physical headcounts, verify submissions from ushering team members, push final figures to Church Admins, and export records."
              : "Record the physical headcount for church services and submit it directly to the Head of Ushering Unit for verification."}
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCSV}
          style={{
            padding: "10px 16px",
            borderRadius: "8px",
            border: "1px solid #D5DCF2",
            backgroundColor: "#FFFFFF",
            color: "#141C6E",
            fontFamily: FONT,
            fontSize: "12.5px",
            fontWeight: 700,
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
          }}
        >
          📥 Download CSV Archive
        </button>
      </div>

      {/* Workflow Step Indicator */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
          gap: "12px",
          marginBottom: "22px",
        }}
      >
        {[
          {
            step: "STEP 1",
            title: "Usher Records Count",
            desc: "Men, Women & Kids counted in church and submitted to the Ushering Head.",
            active: !isUsheringHead,
          },
          {
            step: "STEP 2",
            title: "Ushering Head Verifies",
            desc: "Only the Head of Ushering verifies the figures and pushes final data to Church Admins.",
            active: isUsheringHead && !isAdmin,
          },
          {
            step: "STEP 3",
            title: "Church Admin Approves",
            desc: "Pastors / Admin review and add verified numbers to Official Church Attendance.",
            active: isAdmin,
          },
        ].map((s) => (
          <div
            key={s.step}
            style={{
              backgroundColor: s.active ? "#EEF3FF" : "#FFFFFF",
              border: s.active ? "1.5px solid #1F46C8" : "1px solid #D5DCF2",
              borderRadius: "10px",
              padding: "12px 14px",
            }}
          >
            <div style={{ fontSize: "10px", fontWeight: 800, color: "#1F46C8", letterSpacing: "0.12em" }}>
              {s.step}
            </div>
            <div style={{ fontSize: "13px", fontWeight: 700, color: "#141C6E", marginTop: "2px" }}>
              {s.title}
            </div>
            <div style={{ fontSize: "11.5px", color: "#4A5490", marginTop: "3px", lineHeight: 1.45 }}>
              {s.desc}
            </div>
          </div>
        ))}
      </div>

      {bannerMsg && (
        <div
          style={{
            marginBottom: "18px",
            padding: "12px 16px",
            borderRadius: "10px",
            backgroundColor: "#DCFCE7",
            border: "1px solid #86EFAC",
            color: "#166534",
            fontSize: "13px",
            fontWeight: 600,
          }}
        >
          {bannerMsg}
        </div>
      )}

      {error && (
        <div
          style={{
            marginBottom: "18px",
            padding: "12px 16px",
            borderRadius: "10px",
            backgroundColor: "#FEE2E2",
            border: "1px solid #FCA5A5",
            color: "#991B1B",
            fontSize: "13px",
            fontWeight: 600,
          }}
        >
          {error}
        </div>
      )}

      {/* Main Grid: Entry Form + Unit Head Review Queue */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: isUsheringHead ? "repeat(auto-fit, minmax(340px, 1fr))" : "1fr",
          gap: "20px",
          marginBottom: "28px",
        }}
      >
        {/* 1. Submit Physical Headcount Card */}
        <div
          style={{
            backgroundColor: "#FFFFFF",
            border: "1px solid #D5DCF2",
            borderRadius: "14px",
            padding: "22px",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
            <h2 style={{ margin: 0, fontSize: "16px", fontWeight: 800, color: "#141C6E" }}>
              Record Physical Headcount
            </h2>
            <span
              style={{
                fontSize: "11px",
                fontWeight: 700,
                padding: "4px 10px",
                borderRadius: "20px",
                backgroundColor: "#EEF3FF",
                color: "#1F46C8",
              }}
            >
              Total: {liveTotal}
            </span>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
              <div>
                <label
                  style={{
                    display: "block",
                    fontSize: "11px",
                    fontWeight: 700,
                    color: "#4A5490",
                    textTransform: "uppercase",
                    marginBottom: "6px",
                  }}
                >
                  Service Date *
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "10px 12px",
                    borderRadius: "8px",
                    border: "1px solid #D5DCF2",
                    fontSize: "13px",
                    color: "#141C6E",
                    fontFamily: FONT,
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div>
                <label
                  style={{
                    display: "block",
                    fontSize: "11px",
                    fontWeight: 700,
                    color: "#4A5490",
                    textTransform: "uppercase",
                    marginBottom: "6px",
                  }}
                >
                  Service / Gathering
                </label>
                <select
                  value={serviceName}
                  onChange={(e) => setServiceName(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "10px 12px",
                    borderRadius: "8px",
                    border: "1px solid #D5DCF2",
                    fontSize: "12.5px",
                    color: "#141C6E",
                    fontFamily: FONT,
                    backgroundColor: "#FFFFFF",
                    boxSizing: "border-box",
                  }}
                >
                  {SERVICE_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {serviceName === "Special Gathering / Custom" && (
              <div>
                <label
                  style={{
                    display: "block",
                    fontSize: "11px",
                    fontWeight: 700,
                    color: "#4A5490",
                    textTransform: "uppercase",
                    marginBottom: "6px",
                  }}
                >
                  Custom Service Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Easter Sunday Service, Special Evening Encounter"
                  value={customService}
                  onChange={(e) => setCustomService(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "10px 12px",
                    borderRadius: "8px",
                    border: "1px solid #D5DCF2",
                    fontSize: "13px",
                    color: "#141C6E",
                    fontFamily: FONT,
                    boxSizing: "border-box",
                  }}
                />
              </div>
            )}

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "12px" }}>
              <div>
                <label
                  style={{
                    display: "block",
                    fontSize: "11px",
                    fontWeight: 700,
                    color: "#4A5490",
                    textTransform: "uppercase",
                    marginBottom: "6px",
                  }}
                >
                  Men
                </label>
                <input
                  type="number"
                  min="0"
                  placeholder="0"
                  value={men}
                  onChange={(e) => setMen(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "11px 12px",
                    borderRadius: "8px",
                    border: "1px solid #D5DCF2",
                    fontSize: "15px",
                    fontWeight: 700,
                    color: "#141C6E",
                    fontFamily: FONT,
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div>
                <label
                  style={{
                    display: "block",
                    fontSize: "11px",
                    fontWeight: 700,
                    color: "#4A5490",
                    textTransform: "uppercase",
                    marginBottom: "6px",
                  }}
                >
                  Women
                </label>
                <input
                  type="number"
                  min="0"
                  placeholder="0"
                  value={women}
                  onChange={(e) => setWomen(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "11px 12px",
                    borderRadius: "8px",
                    border: "1px solid #D5DCF2",
                    fontSize: "15px",
                    fontWeight: 700,
                    color: "#141C6E",
                    fontFamily: FONT,
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div>
                <label
                  style={{
                    display: "block",
                    fontSize: "11px",
                    fontWeight: 700,
                    color: "#4A5490",
                    textTransform: "uppercase",
                    marginBottom: "6px",
                  }}
                >
                  Children / Kids
                </label>
                <input
                  type="number"
                  min="0"
                  placeholder="0"
                  value={children}
                  onChange={(e) => setChildren(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "11px 12px",
                    borderRadius: "8px",
                    border: "1px solid #D5DCF2",
                    fontSize: "15px",
                    fontWeight: 700,
                    color: "#141C6E",
                    fontFamily: FONT,
                    boxSizing: "border-box",
                  }}
                />
              </div>
            </div>

            <div>
              <label
                style={{
                  display: "block",
                  fontSize: "11px",
                  fontWeight: 700,
                  color: "#4A5490",
                  textTransform: "uppercase",
                  marginBottom: "6px",
                }}
              >
                Notes / Section Counted (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. Peak count during sermon, gallery included, rainy morning"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  borderRadius: "8px",
                  border: "1px solid #D5DCF2",
                  fontSize: "13px",
                  color: "#141C6E",
                  fontFamily: FONT,
                  boxSizing: "border-box",
                }}
              />
            </div>

            {isUsheringHead ? (
              <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", marginTop: "4px" }}>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleSubmitNew(true)}
                  style={{
                    flex: 1,
                    minWidth: "200px",
                    padding: "11px 16px",
                    borderRadius: "8px",
                    border: "none",
                    backgroundColor: "#1F46C8",
                    color: "#FFFFFF",
                    fontFamily: FONT,
                    fontSize: "13px",
                    fontWeight: 700,
                    cursor: submitting ? "not-allowed" : "pointer",
                    opacity: submitting ? 0.7 : 1,
                  }}
                >
                  {submitting ? "Submitting..." : "Verify & Push to Church Admins →"}
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleSubmitNew(false)}
                  style={{
                    padding: "11px 14px",
                    borderRadius: "8px",
                    border: "1px solid #D5DCF2",
                    backgroundColor: "#F8FAFD",
                    color: "#141C6E",
                    fontFamily: FONT,
                    fontSize: "12.5px",
                    fontWeight: 600,
                    cursor: submitting ? "not-allowed" : "pointer",
                  }}
                >
                  Save Draft in Unit Log
                </button>
              </div>
            ) : (
              <div>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleSubmitNew(false)}
                  style={{
                    width: "100%",
                    padding: "12px 16px",
                    borderRadius: "8px",
                    border: "none",
                    backgroundColor: "#1F46C8",
                    color: "#FFFFFF",
                    fontFamily: FONT,
                    fontSize: "13px",
                    fontWeight: 700,
                    cursor: submitting ? "not-allowed" : "pointer",
                    opacity: submitting ? 0.7 : 1,
                  }}
                >
                  {submitting ? "Sending to Ushering Head..." : "Submit Physical Count to Ushering Head →"}
                </button>
                <div style={{ fontSize: "11.5px", color: "#64748B", marginTop: "8px" }}>
                  Your submission goes to the <strong>Head of Ushering Unit</strong> for verification. Only the Unit Head can push final numbers to Church Admins.
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 2. Unit Head Verification Queue (Ushering Head only) */}
        {isUsheringHead && (
          <div
            style={{
              backgroundColor: "#FFFFFF",
              border: pendingQueue.length > 0 ? "1.5px solid #F59E0B" : "1px solid #D5DCF2",
              borderRadius: "14px",
              padding: "22px",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
              <div>
                <h2 style={{ margin: 0, fontSize: "16px", fontWeight: 800, color: "#141C6E" }}>
                  Pending Verification Queue
                </h2>
                <div style={{ fontSize: "11.5px", color: "#4A5490", marginTop: "2px" }}>
                  Counts submitted by ushering members awaiting your final push to Church Admins
                </div>
              </div>
              <span
                style={{
                  fontSize: "11px",
                  fontWeight: 800,
                  padding: "4px 10px",
                  borderRadius: "20px",
                  backgroundColor: pendingQueue.length > 0 ? "#FEF3C7" : "#F1F5F9",
                  color: pendingQueue.length > 0 ? "#92400E" : "#64748B",
                }}
              >
                {pendingQueue.length} Pending
              </span>
            </div>

            {pendingQueue.length === 0 ? (
              <div
                style={{
                  flex: 1,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: "28px 16px",
                  textAlign: "center",
                  backgroundColor: "#F8FAFD",
                  borderRadius: "10px",
                  border: "1px dashed #CBD5E1",
                }}
              >
                <div style={{ fontSize: "24px", marginBottom: "6px" }}>✅</div>
                <div style={{ fontSize: "13px", fontWeight: 700, color: "#141C6E" }}>
                  All caught up!
                </div>
                <div style={{ fontSize: "12px", color: "#64748B", marginTop: "4px" }}>
                  When an ushering unit member submits a headcount, it will appear here for you to verify and push to Church Admins.
                </div>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "12px", maxHeight: "420px", overflowY: "auto" }}>
                {pendingQueue.map((rec) => {
                  const isEditing = editingId === rec.id;
                  const busy = actionBusyId === rec.id;
                  return (
                    <div
                      key={rec.id}
                      style={{
                        border: "1px solid #E2E8F0",
                        borderRadius: "10px",
                        padding: "14px",
                        backgroundColor: "#FAFBFD",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "8px", marginBottom: "8px" }}>
                        <div>
                          <div style={{ fontSize: "13px", fontWeight: 800, color: "#141C6E" }}>
                            {rec.date} · {rec.serviceName}
                          </div>
                          <div style={{ fontSize: "11.5px", color: "#4A5490", marginTop: "2px" }}>
                            Submitted by <strong>{rec.submittedByName}</strong>
                          </div>
                        </div>
                        <span
                          style={{
                            fontSize: "12px",
                            fontWeight: 800,
                            padding: "3px 9px",
                            borderRadius: "6px",
                            backgroundColor: "#EEF3FF",
                            color: "#1F46C8",
                            whiteSpace: "nowrap",
                          }}
                        >
                          Total: {isEditing ? editMen + editWomen + editChildren : rec.total}
                        </span>
                      </div>

                      {rec.adminNotes && (
                        <div
                          style={{
                            marginBottom: "8px",
                            padding: "8px 10px",
                            borderRadius: "6px",
                            backgroundColor: "#FFF7ED",
                            border: "1px solid #FDBA74",
                            fontSize: "11.5px",
                            color: "#9A3412",
                          }}
                        >
                          <strong>Admin Note (Returned):</strong> {rec.adminNotes}
                        </div>
                      )}

                      {isEditing ? (
                        <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginTop: "8px" }}>
                          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "8px" }}>
                            <div>
                              <label style={{ fontSize: "10px", fontWeight: 700, color: "#4A5490" }}>MEN</label>
                              <input
                                type="number"
                                min="0"
                                value={editMen}
                                onChange={(e) => setEditMen(Number(e.target.value))}
                                style={{ width: "100%", padding: "7px 8px", borderRadius: "6px", border: "1px solid #CBD5E1", fontWeight: 700, boxSizing: "border-box" }}
                              />
                            </div>
                            <div>
                              <label style={{ fontSize: "10px", fontWeight: 700, color: "#4A5490" }}>WOMEN</label>
                              <input
                                type="number"
                                min="0"
                                value={editWomen}
                                onChange={(e) => setEditWomen(Number(e.target.value))}
                                style={{ width: "100%", padding: "7px 8px", borderRadius: "6px", border: "1px solid #CBD5E1", fontWeight: 700, boxSizing: "border-box" }}
                              />
                            </div>
                            <div>
                              <label style={{ fontSize: "10px", fontWeight: 700, color: "#4A5490" }}>KIDS</label>
                              <input
                                type="number"
                                min="0"
                                value={editChildren}
                                onChange={(e) => setEditChildren(Number(e.target.value))}
                                style={{ width: "100%", padding: "7px 8px", borderRadius: "6px", border: "1px solid #CBD5E1", fontWeight: 700, boxSizing: "border-box" }}
                              />
                            </div>
                          </div>
                          <input
                            type="text"
                            placeholder="Verification note for Church Admins (optional)..."
                            value={editUnitHeadNotes}
                            onChange={(e) => setEditUnitHeadNotes(e.target.value)}
                            style={{ width: "100%", padding: "8px 10px", borderRadius: "6px", border: "1px solid #CBD5E1", fontSize: "12px", boxSizing: "border-box" }}
                          />
                          <div style={{ display: "flex", gap: "8px" }}>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handlePushToAdmin(rec, true)}
                              style={{
                                flex: 1,
                                padding: "8px 12px",
                                borderRadius: "6px",
                                border: "none",
                                backgroundColor: "#16A34A",
                                color: "#FFFFFF",
                                fontSize: "12px",
                                fontWeight: 700,
                                cursor: "pointer",
                              }}
                            >
                              {busy ? "Pushing..." : "Save & Push to Admins ✓"}
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              style={{
                                padding: "8px 12px",
                                borderRadius: "6px",
                                border: "1px solid #CBD5E1",
                                backgroundColor: "#FFFFFF",
                                color: "#475569",
                                fontSize: "12px",
                                fontWeight: 600,
                                cursor: "pointer",
                              }}
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div
                            style={{
                              display: "flex",
                              gap: "12px",
                              fontSize: "12.5px",
                              fontWeight: 700,
                              color: "#1E293B",
                              marginBottom: "6px",
                            }}
                          >
                            <span>Men: {rec.men}</span>
                            <span>·</span>
                            <span>Women: {rec.women}</span>
                            <span>·</span>
                            <span>Kids: {rec.children}</span>
                          </div>
                          {rec.notes && (
                            <div style={{ fontSize: "11.5px", color: "#64748B", marginBottom: "10px" }}>
                              Note: {rec.notes}
                            </div>
                          )}
                          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginTop: "8px" }}>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handlePushToAdmin(rec, false)}
                              style={{
                                flex: 1,
                                padding: "8px 12px",
                                borderRadius: "6px",
                                border: "none",
                                backgroundColor: "#1F46C8",
                                color: "#FFFFFF",
                                fontSize: "12px",
                                fontWeight: 700,
                                cursor: "pointer",
                              }}
                            >
                              {busy ? "Pushing..." : "Verify & Push to Admins →"}
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => startEdit(rec)}
                              style={{
                                padding: "8px 12px",
                                borderRadius: "6px",
                                border: "1px solid #CBD5E1",
                                backgroundColor: "#FFFFFF",
                                color: "#141C6E",
                                fontSize: "12px",
                                fontWeight: 600,
                                cursor: "pointer",
                              }}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleRejectByUnitHead(rec)}
                              style={{
                                padding: "8px 12px",
                                borderRadius: "6px",
                                border: "1px solid #FECACA",
                                backgroundColor: "#FEF2F2",
                                color: "#DC2626",
                                fontSize: "12px",
                                fontWeight: 600,
                                cursor: "pointer",
                              }}
                            >
                              Reject
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Ushering Historical KPI Summary */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
          gap: "12px",
          marginBottom: "18px",
        }}
      >
        {[
          { label: "Services Logged", value: summaryStats.totalServices, color: "#141C6E" },
          { label: "Avg Turnout", value: summaryStats.avgTurnout, color: "#1F46C8" },
          { label: "Cumulative Men", value: summaryStats.totalMen.toLocaleString(), color: "#0F766E" },
          { label: "Cumulative Women", value: summaryStats.totalWomen.toLocaleString(), color: "#7C3AED" },
          { label: "Cumulative Kids", value: summaryStats.totalKids.toLocaleString(), color: "#D97706" },
        ].map((kpi) => (
          <div
            key={kpi.label}
            style={{
              backgroundColor: "#FFFFFF",
              border: "1px solid #D5DCF2",
              borderRadius: "12px",
              padding: "14px 16px",
            }}
          >
            <div style={{ fontSize: "10.5px", fontWeight: 700, color: "#4A5490", textTransform: "uppercase" }}>
              {kpi.label}
            </div>
            <div style={{ fontSize: "22px", fontWeight: 800, color: kpi.color, marginTop: "4px" }}>
              {kpi.value}
            </div>
          </div>
        ))}
      </div>

      {/* Permanent Ushering Headcount Archive Table */}
      <div
        style={{
          backgroundColor: "#FFFFFF",
          border: "1px solid #D5DCF2",
          borderRadius: "14px",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            padding: "18px 20px",
            borderBottom: "1px solid #E8ECF7",
            display: "flex",
            flexWrap: "wrap",
            gap: "12px",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div>
            <h2 style={{ margin: 0, fontSize: "15.5px", fontWeight: 800, color: "#141C6E" }}>
              Ushering Headcount Record Archive
            </h2>
            <div style={{ fontSize: "11.5px", color: "#4A5490", marginTop: "2px" }}>
              Permanent day-by-day record of Men, Women, and Kids physical counts
            </div>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", alignItems: "center" }}>
            <input
              type="text"
              placeholder="Search date, service, usher..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                padding: "8px 12px",
                borderRadius: "8px",
                border: "1px solid #D5DCF2",
                fontSize: "12px",
                color: "#141C6E",
                fontFamily: FONT,
                minWidth: "180px",
              }}
            />

            <select
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
              style={{
                padding: "8px 10px",
                borderRadius: "8px",
                border: "1px solid #D5DCF2",
                fontSize: "12px",
                color: "#141C6E",
                fontFamily: FONT,
                backgroundColor: "#FFFFFF",
              }}
            >
              <option value="all">All Months</option>
              {availableMonths.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              style={{
                padding: "8px 10px",
                borderRadius: "8px",
                border: "1px solid #D5DCF2",
                fontSize: "12px",
                color: "#141C6E",
                fontFamily: FONT,
                backgroundColor: "#FFFFFF",
              }}
            >
              <option value="all">All Statuses</option>
              <option value="pending_unit_head">Pending Unit Head</option>
              <option value="submitted_to_admin">Sent to Church Admin</option>
              <option value="approved_by_admin">Approved & Added</option>
              <option value="rejected">Returned / Rejected</option>
            </select>
          </div>
        </div>

        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: "780px" }}>
            <thead>
              <tr style={{ backgroundColor: "#F8FAFD", borderBottom: "1px solid #E8ECF7", textAlign: "left" }}>
                {["Date", "Service", "Men", "Women", "Kids", "Total", "Submitted By", "Verified By", "Status"].map(
                  (h) => (
                    <th
                      key={h}
                      style={{
                        padding: "12px 14px",
                        fontSize: "10.5px",
                        fontWeight: 700,
                        color: "#4A5490",
                        textTransform: "uppercase",
                        letterSpacing: "0.06em",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {h}
                    </th>
                  )
                )}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={9} style={{ padding: "36px", textAlign: "center", color: "#64748B", fontSize: "13px" }}>
                    Loading ushering headcount records...
                  </td>
                </tr>
              ) : filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ padding: "36px", textAlign: "center", color: "#64748B", fontSize: "13px" }}>
                    No physical headcount records found for the current filters.
                  </td>
                </tr>
              ) : (
                filteredRecords.map((r) => {
                  const badge = getStatusBadge(r.status);
                  return (
                    <tr key={r.id} style={{ borderBottom: "1px solid #F1F5F9" }}>
                      <td style={{ padding: "12px 14px", fontSize: "12.5px", fontWeight: 700, color: "#141C6E", whiteSpace: "nowrap" }}>
                        {r.date}
                      </td>
                      <td style={{ padding: "12px 14px", fontSize: "12px", color: "#1E293B", maxWidth: "240px" }}>
                        <div style={{ fontWeight: 600 }}>{r.serviceName}</div>
                        {r.notes && (
                          <div style={{ fontSize: "11px", color: "#64748B", marginTop: "2px" }}>{r.notes}</div>
                        )}
                      </td>
                      <td style={{ padding: "12px 14px", fontSize: "13px", fontWeight: 700, color: "#0F766E" }}>
                        {r.men}
                      </td>
                      <td style={{ padding: "12px 14px", fontSize: "13px", fontWeight: 700, color: "#7C3AED" }}>
                        {r.women}
                      </td>
                      <td style={{ padding: "12px 14px", fontSize: "13px", fontWeight: 700, color: "#D97706" }}>
                        {r.children}
                      </td>
                      <td style={{ padding: "12px 14px", fontSize: "13.5px", fontWeight: 800, color: "#141C6E" }}>
                        {r.total}
                      </td>
                      <td style={{ padding: "12px 14px", fontSize: "12px", color: "#475569" }}>
                        {r.submittedByName}
                      </td>
                      <td style={{ padding: "12px 14px", fontSize: "12px", color: "#475569" }}>
                        {r.verifiedByName || "—"}
                      </td>
                      <td style={{ padding: "12px 14px", whiteSpace: "nowrap" }}>
                        <span
                          style={{
                            display: "inline-block",
                            padding: "4px 9px",
                            borderRadius: "20px",
                            fontSize: "11px",
                            fontWeight: 700,
                            backgroundColor: badge.bg,
                            color: badge.color,
                            border: `1px solid ${badge.border}`,
                          }}
                        >
                          {badge.label}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
