"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  DEFAULT_ABUJA_SITE,
  type AbujaSiteConfig,
  type AbujaHeroSlide,
  type AbujaGathering,
  type AbujaBankAccount,
} from "@/lib/abujaDefaults";

type TabId = "hero" | "gatherings" | "about" | "connect" | "giving" | "contact";

const S = {
  Navy: "#151A54",
  Blue700: "#0140C1",
  Blue500: "#2090FF",
  Paper100: "#F4F6FB",
  Paper200: "#E8ECF7",
  Paper300: "#D3DAEC",
  White: "#FFFFFF",
  Slate500: "#6B7499",
  Slate600: "#4A62A0",
  Red: "#DC2626",
  Green: "#16A34A",
  sans: "'Poppins', sans-serif",
  label: {
    fontFamily: "'Poppins', sans-serif",
    fontWeight: 600 as const,
    fontSize: "10.5px",
    letterSpacing: "0.14em",
    textTransform: "uppercase" as const,
    display: "block",
    marginBottom: "6px",
    color: "#4A62A0",
  },
  input: {
    width: "100%",
    padding: "10px 12px",
    border: "1px solid #D3DAEC",
    borderRadius: "6px",
    fontFamily: "'Poppins', sans-serif",
    fontSize: "13.5px",
    color: "#151A54",
    outline: "none",
    backgroundColor: "#FFFFFF",
    boxSizing: "border-box" as const,
  },
  textarea: {
    width: "100%",
    padding: "10px 12px",
    border: "1px solid #D3DAEC",
    borderRadius: "6px",
    fontFamily: "'Poppins', sans-serif",
    fontSize: "13.5px",
    color: "#151A54",
    outline: "none",
    backgroundColor: "#FFFFFF",
    boxSizing: "border-box" as const,
    minHeight: "96px",
    resize: "vertical" as const,
  },
};

export default function AbujaCmsPage() {
  const [config, setConfig] = useState<AbujaSiteConfig>(DEFAULT_ABUJA_SITE);
  const [activeTab, setActiveTab] = useState<TabId>("hero");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await fetch("/api/cms/abuja", { cache: "no-store" });
        const data = await res.json();
        if (data?.config) {
          setConfig(data.config);
        }
      } catch (err: any) {
        setError(err?.message || "Could not load TPH Abuja settings.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setMsg("");
    setError("");
    try {
      const res = await fetch("/api/cms/abuja", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ config }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Failed to save TPH Abuja settings.");
      if (data?.config) setConfig(data.config);
      setMsg(data?.message || "TPH Abuja website updated successfully ✓");
      setTimeout(() => setMsg(""), 4500);
    } catch (err: any) {
      setError(err?.message || "Save failed.");
    } finally {
      setSaving(false);
    }
  };

  // Hero Slide helpers
  const addSlide = (type: "image" | "video") => {
    const newSlide: AbujaHeroSlide = {
      id: `slide-${Date.now()}`,
      type,
      url: "",
      caption: "",
    };
    setConfig((prev) => ({
      ...prev,
      hero: { ...prev.hero, slides: [...prev.hero.slides, newSlide] },
    }));
  };

  const updateSlide = (idx: number, patch: Partial<AbujaHeroSlide>) => {
    setConfig((prev) => {
      const next = [...prev.hero.slides];
      next[idx] = { ...next[idx], ...patch };
      return { ...prev, hero: { ...prev.hero, slides: next } };
    });
  };

  const removeSlide = (idx: number) => {
    setConfig((prev) => ({
      ...prev,
      hero: {
        ...prev.hero,
        slides: prev.hero.slides.filter((_, i) => i !== idx),
      },
    }));
  };

  const moveSlide = (idx: number, dir: -1 | 1) => {
    setConfig((prev) => {
      const arr = [...prev.hero.slides];
      const target = idx + dir;
      if (target < 0 || target >= arr.length) return prev;
      [arr[idx], arr[target]] = [arr[target], arr[idx]];
      return { ...prev, hero: { ...prev.hero, slides: arr } };
    });
  };

  // Gathering helpers
  const addGathering = () => {
    const g: AbujaGathering = {
      id: `g-${Date.now()}`,
      dayBadge: "SUN",
      dateBadge: "9AM",
      title: "NEW GATHERING",
      description: "Brief description of this gathering in Abuja.",
      dayLabel: "SUNDAY",
      time: "9:00 AM WAT",
      venue: "ABUJA",
      published: true,
    };
    setConfig((prev) => ({
      ...prev,
      gatheringsSection: {
        ...prev.gatheringsSection,
        items: [...prev.gatheringsSection.items, g],
      },
    }));
  };

  const updateGathering = (idx: number, patch: Partial<AbujaGathering>) => {
    setConfig((prev) => {
      const next = [...prev.gatheringsSection.items];
      next[idx] = { ...next[idx], ...patch };
      return { ...prev, gatheringsSection: { ...prev.gatheringsSection, items: next } };
    });
  };

  const removeGathering = (idx: number) => {
    setConfig((prev) => ({
      ...prev,
      gatheringsSection: {
        ...prev.gatheringsSection,
        items: prev.gatheringsSection.items.filter((_, i) => i !== idx),
      },
    }));
  };

  // Bank Account helpers
  const addBankAccount = () => {
    const acc: AbujaBankAccount = {
      id: `acc-${Date.now()}`,
      label: "Special Projects / Second Account",
      bankName: "",
      accountName: "The Publishers House Abuja",
      accountNumber: "",
      currency: "NGN",
    };
    setConfig((prev) => ({
      ...prev,
      givingSection: {
        ...prev.givingSection,
        accounts: [...prev.givingSection.accounts, acc],
      },
    }));
  };

  const updateBankAccount = (idx: number, patch: Partial<AbujaBankAccount>) => {
    setConfig((prev) => {
      const next = [...prev.givingSection.accounts];
      next[idx] = { ...next[idx], ...patch };
      return { ...prev, givingSection: { ...prev.givingSection, accounts: next } };
    });
  };

  const removeBankAccount = (idx: number) => {
    setConfig((prev) => ({
      ...prev,
      givingSection: {
        ...prev.givingSection,
        accounts: prev.givingSection.accounts.filter((_, i) => i !== idx),
      },
    }));
  };

  const generateMapFromAddress = () => {
    const addr = config.contactSection.address.trim() || "Abuja, Nigeria";
    const encoded = encodeURIComponent(addr);
    setConfig((prev) => ({
      ...prev,
      contactSection: {
        ...prev.contactSection,
        mapEmbedUrl: `https://www.google.com/maps?q=${encoded}&output=embed`,
        directionsUrl: `https://www.google.com/maps/search/?api=1&query=${encoded}`,
      },
    }));
  };

  const tabs: Array<{ id: TabId; label: string }> = [
    { id: "hero", label: "1. Hero & Slides" },
    { id: "gatherings", label: "2. This Week" },
    { id: "about", label: "3. One House" },
    { id: "connect", label: "4. Socials & Media" },
    { id: "giving", label: "5. Giving (Bank)" },
    { id: "contact", label: "6. Map & Contact" },
  ];

  return (
    <div style={{ padding: "36px 28px 80px", maxWidth: "1100px", margin: "0 auto", width: "100%", fontFamily: S.sans }}>
      {/* Top Action Header */}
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
          <Link
            href="/cms"
            style={{
              fontSize: "12px",
              fontWeight: 600,
              color: S.Blue700,
              textDecoration: "none",
              display: "inline-block",
              marginBottom: "8px",
            }}
          >
            ← Back to CMS Dashboard
          </Link>
          <h1 style={{ margin: 0, fontSize: "28px", fontWeight: 800, color: S.Navy }}>
            TPH Abuja — One-Pager CMS
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: "13px", color: S.Slate600 }}>
            Edit every section of <strong>thepublishershouse.org/abuja</strong> — hero slides/videos, weekly gatherings, socials, Telegram, YouTube, bank accounts, and map.
          </p>
        </div>

        <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
          <a
            href="/abuja"
            target="_blank"
            rel="noopener noreferrer"
            style={{
              padding: "10px 16px",
              borderRadius: "6px",
              border: `1px solid ${S.Paper300}`,
              backgroundColor: S.White,
              color: S.Navy,
              fontSize: "12px",
              fontWeight: 700,
              textDecoration: "none",
            }}
          >
            View Live /abuja ↗
          </a>
          <button
            type="button"
            disabled={saving || loading}
            onClick={handleSave}
            style={{
              padding: "10px 22px",
              borderRadius: "6px",
              border: "none",
              backgroundColor: S.Blue700,
              color: S.White,
              fontSize: "12.5px",
              fontWeight: 700,
              cursor: saving ? "not-allowed" : "pointer",
              opacity: saving ? 0.7 : 1,
            }}
          >
            {saving ? "Saving..." : "Save & Publish Changes"}
          </button>
        </div>
      </div>

      {msg && (
        <div
          style={{
            marginBottom: "18px",
            padding: "12px 16px",
            borderRadius: "8px",
            backgroundColor: "#DCFCE7",
            border: "1px solid #86EFAC",
            color: "#166534",
            fontSize: "13px",
            fontWeight: 600,
          }}
        >
          {msg}
        </div>
      )}

      {error && (
        <div
          style={{
            marginBottom: "18px",
            padding: "12px 16px",
            borderRadius: "8px",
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

      {/* Section Tabs */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "8px",
          marginBottom: "24px",
          borderBottom: `1px solid ${S.Paper300}`,
          paddingBottom: "14px",
        }}
      >
        {tabs.map((t) => {
          const isActive = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              style={{
                padding: "9px 14px",
                borderRadius: "6px",
                border: isActive ? `1.5px solid ${S.Blue700}` : `1px solid ${S.Paper300}`,
                backgroundColor: isActive ? S.Blue700 : S.White,
                color: isActive ? S.White : S.Navy,
                fontSize: "12px",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div style={{ padding: "48px", textAlign: "center", color: S.Slate500 }}>
          Loading TPH Abuja configuration...
        </div>
      ) : (
        <div
          style={{
            backgroundColor: S.White,
            border: `1px solid ${S.Paper300}`,
            borderRadius: "10px",
            padding: "28px",
          }}
        >
          {/* ─── TAB 1: HERO & MEDIA SLIDES ─── */}
          {activeTab === "hero" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
              <h2 style={{ margin: 0, fontSize: "18px", fontWeight: 800, color: S.Navy }}>
                Hero Copy, Service Times & Media Slideshow
              </h2>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
                <div>
                  <label style={S.label}>Eyebrow Scripture / Tag</label>
                  <input
                    style={S.input}
                    value={config.hero.eyebrow}
                    onChange={(e) => setConfig({ ...config, hero: { ...config.hero, eyebrow: e.target.value } })}
                  />
                </div>
                <div>
                  <label style={S.label}>Location Sub-Caption</label>
                  <input
                    style={S.input}
                    value={config.hero.locationCaption}
                    onChange={(e) => setConfig({ ...config, hero: { ...config.hero, locationCaption: e.target.value } })}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: "14px" }}>
                <div>
                  <label style={S.label}>Main Headline</label>
                  <input
                    style={S.input}
                    value={config.hero.headline}
                    onChange={(e) => setConfig({ ...config, hero: { ...config.hero, headline: e.target.value } })}
                  />
                </div>
                <div>
                  <label style={S.label}>Italic Serif Sub-Headline</label>
                  <input
                    style={S.input}
                    value={config.hero.italicSubhead}
                    onChange={(e) => setConfig({ ...config, hero: { ...config.hero, italicSubhead: e.target.value } })}
                  />
                </div>
              </div>

              <div>
                <label style={S.label}>Hero Description</label>
                <textarea
                  style={S.textarea}
                  value={config.hero.description}
                  onChange={(e) => setConfig({ ...config, hero: { ...config.hero, description: e.target.value } })}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: "12px" }}>
                <div>
                  <label style={S.label}>Box 1 Label</label>
                  <input
                    style={S.input}
                    value={config.hero.sundayLabel}
                    onChange={(e) => setConfig({ ...config, hero: { ...config.hero, sundayLabel: e.target.value } })}
                  />
                </div>
                <div>
                  <label style={S.label}>Box 1 Time</label>
                  <input
                    style={S.input}
                    value={config.hero.sundayTime}
                    onChange={(e) => setConfig({ ...config, hero: { ...config.hero, sundayTime: e.target.value } })}
                  />
                </div>
                <div>
                  <label style={S.label}>Box 2 Label</label>
                  <input
                    style={S.input}
                    value={config.hero.midweekLabel}
                    onChange={(e) => setConfig({ ...config, hero: { ...config.hero, midweekLabel: e.target.value } })}
                  />
                </div>
                <div>
                  <label style={S.label}>Box 2 Time</label>
                  <input
                    style={S.input}
                    value={config.hero.midweekTime}
                    onChange={(e) => setConfig({ ...config, hero: { ...config.hero, midweekTime: e.target.value } })}
                  />
                </div>
              </div>

              {/* Hero Slideshow Manager */}
              <div style={{ borderTop: `1px solid ${S.Paper200}`, paddingTop: "20px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px", marginBottom: "14px" }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: "15px", fontWeight: 800, color: S.Navy }}>
                      Hero Background Media (Pictures &/or Videos)
                    </h3>
                    <div style={{ fontSize: "12px", color: S.Slate500, marginTop: "2px" }}>
                      Add multiple pictures for a slideshow, mix images & videos, or keep a single looping video. The TPH blue overlay is applied automatically.
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: "8px" }}>
                    <button
                      type="button"
                      onClick={() => addSlide("image")}
                      style={{ padding: "8px 12px", borderRadius: "6px", border: `1px solid ${S.Blue700}`, backgroundColor: "#EEF4FF", color: S.Blue700, fontSize: "12px", fontWeight: 700, cursor: "pointer" }}
                    >
                      + Add Picture Slide
                    </button>
                    <button
                      type="button"
                      onClick={() => addSlide("video")}
                      style={{ padding: "8px 12px", borderRadius: "6px", border: `1px solid ${S.Navy}`, backgroundColor: S.Paper100, color: S.Navy, fontSize: "12px", fontWeight: 700, cursor: "pointer" }}
                    >
                      + Add Video Slide
                    </button>
                  </div>
                </div>

                <div style={{ marginBottom: "14px", maxWidth: "240px" }}>
                  <label style={S.label}>Slide Duration (milliseconds)</label>
                  <input
                    type="number"
                    min={3000}
                    step={500}
                    style={S.input}
                    value={config.hero.slideIntervalMs}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        hero: { ...config.hero, slideIntervalMs: Number(e.target.value) || 6000 },
                      })
                    }
                  />
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  {config.hero.slides.map((slide, idx) => (
                    <div
                      key={slide.id || idx}
                      style={{
                        border: `1px solid ${S.Paper300}`,
                        borderRadius: "8px",
                        padding: "14px",
                        backgroundColor: S.Paper100,
                        display: "grid",
                        gridTemplateColumns: "96px 1fr auto",
                        gap: "14px",
                        alignItems: "center",
                      }}
                    >
                      {/* Thumbnail Preview */}
                      <div
                        style={{
                          width: "96px",
                          height: "64px",
                          borderRadius: "6px",
                          overflow: "hidden",
                          backgroundColor: S.Navy,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          color: S.White,
                          fontSize: "11px",
                        }}
                      >
                        {slide.url ? (
                          slide.type === "video" ? (
                            <video src={slide.url} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                          ) : (
                            <img src={slide.url} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                          )
                        ) : (
                          <span>{slide.type.toUpperCase()}</span>
                        )}
                      </div>

                      <div style={{ display: "grid", gridTemplateColumns: "110px 1fr 1fr", gap: "10px" }}>
                        <div>
                          <label style={S.label}>Type</label>
                          <select
                            style={S.input}
                            value={slide.type}
                            onChange={(e) => updateSlide(idx, { type: e.target.value as "image" | "video" })}
                          >
                            <option value="image">Picture</option>
                            <option value="video">Video (MP4)</option>
                          </select>
                        </div>
                        <div>
                          <label style={S.label}>Media URL</label>
                          <input
                            style={S.input}
                            placeholder="/images/abuja-1.jpg or https://..."
                            value={slide.url}
                            onChange={(e) => updateSlide(idx, { url: e.target.value })}
                          />
                        </div>
                        <div>
                          <label style={S.label}>Caption / Alt Text</label>
                          <input
                            style={S.input}
                            placeholder="Optional caption"
                            value={slide.caption || ""}
                            onChange={(e) => updateSlide(idx, { caption: e.target.value })}
                          />
                        </div>
                      </div>

                      <div style={{ display: "flex", gap: "6px" }}>
                        <button
                          type="button"
                          onClick={() => moveSlide(idx, -1)}
                          disabled={idx === 0}
                          style={{ padding: "6px 9px", borderRadius: "5px", border: `1px solid ${S.Paper300}`, backgroundColor: S.White, cursor: "pointer" }}
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          onClick={() => moveSlide(idx, 1)}
                          disabled={idx === config.hero.slides.length - 1}
                          style={{ padding: "6px 9px", borderRadius: "5px", border: `1px solid ${S.Paper300}`, backgroundColor: S.White, cursor: "pointer" }}
                        >
                          ↓
                        </button>
                        <button
                          type="button"
                          onClick={() => removeSlide(idx)}
                          style={{ padding: "6px 10px", borderRadius: "5px", border: "1px solid #FECACA", backgroundColor: "#FEF2F2", color: S.Red, fontWeight: 700, cursor: "pointer" }}
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ─── TAB 2: THIS WEEK IN ABUJA ─── */}
          {activeTab === "gatherings" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
                <h2 style={{ margin: 0, fontSize: "18px", fontWeight: 800, color: S.Navy }}>
                  This Week in Abuja — Gatherings
                </h2>
                <button
                  type="button"
                  onClick={addGathering}
                  style={{ padding: "9px 14px", borderRadius: "6px", border: "none", backgroundColor: S.Blue700, color: S.White, fontSize: "12px", fontWeight: 700, cursor: "pointer" }}
                >
                  + Add Gathering Card
                </button>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
                <div>
                  <label style={S.label}>Section Eyebrow</label>
                  <input
                    style={S.input}
                    value={config.gatheringsSection.eyebrow}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        gatheringsSection: { ...config.gatheringsSection, eyebrow: e.target.value },
                      })
                    }
                  />
                </div>
                <div>
                  <label style={S.label}>Section Title</label>
                  <input
                    style={S.input}
                    value={config.gatheringsSection.title}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        gatheringsSection: { ...config.gatheringsSection, title: e.target.value },
                      })
                    }
                  />
                </div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                {config.gatheringsSection.items.map((item, idx) => (
                  <div
                    key={item.id || idx}
                    style={{
                      border: `1px solid ${S.Paper300}`,
                      borderRadius: "8px",
                      padding: "16px",
                      backgroundColor: S.Paper100,
                      display: "flex",
                      flexDirection: "column",
                      gap: "12px",
                    }}
                  >
                    <div style={{ display: "grid", gridTemplateColumns: "90px 90px 1fr auto", gap: "10px", alignItems: "end" }}>
                      <div>
                        <label style={S.label}>Day Badge</label>
                        <input
                          style={S.input}
                          value={item.dayBadge}
                          onChange={(e) => updateGathering(idx, { dayBadge: e.target.value })}
                        />
                      </div>
                      <div>
                        <label style={S.label}>Date / Time</label>
                        <input
                          style={S.input}
                          value={item.dateBadge}
                          onChange={(e) => updateGathering(idx, { dateBadge: e.target.value })}
                        />
                      </div>
                      <div>
                        <label style={S.label}>Gathering Title</label>
                        <input
                          style={S.input}
                          value={item.title}
                          onChange={(e) => updateGathering(idx, { title: e.target.value })}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => removeGathering(idx)}
                        style={{ padding: "10px 12px", borderRadius: "6px", border: "1px solid #FECACA", backgroundColor: "#FEF2F2", color: S.Red, fontSize: "12px", fontWeight: 700, cursor: "pointer" }}
                      >
                        Delete
                      </button>
                    </div>

                    <div>
                      <label style={S.label}>Description</label>
                      <input
                        style={S.input}
                        value={item.description}
                        onChange={(e) => updateGathering(idx, { description: e.target.value })}
                      />
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr auto", gap: "10px", alignItems: "center" }}>
                      <div>
                        <label style={S.label}>Footer Day Label</label>
                        <input
                          style={S.input}
                          value={item.dayLabel}
                          onChange={(e) => updateGathering(idx, { dayLabel: e.target.value })}
                        />
                      </div>
                      <div>
                        <label style={S.label}>Time</label>
                        <input
                          style={S.input}
                          value={item.time}
                          onChange={(e) => updateGathering(idx, { time: e.target.value })}
                        />
                      </div>
                      <div>
                        <label style={S.label}>Venue / City</label>
                        <input
                          style={S.input}
                          value={item.venue}
                          onChange={(e) => updateGathering(idx, { venue: e.target.value })}
                        />
                      </div>
                      <label style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12px", fontWeight: 600, color: S.Navy, marginTop: "18px", cursor: "pointer" }}>
                        <input
                          type="checkbox"
                          checked={item.published !== false}
                          onChange={(e) => updateGathering(idx, { published: e.target.checked })}
                        />
                        Visible
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ─── TAB 3: ONE HOUSE (ABOUT) ─── */}
          {activeTab === "about" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <h2 style={{ margin: 0, fontSize: "18px", fontWeight: 800, color: S.Navy }}>
                One House, Many Cities — About Abuja
              </h2>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
                <div>
                  <label style={S.label}>Eyebrow</label>
                  <input
                    style={S.input}
                    value={config.aboutSection.eyebrow}
                    onChange={(e) => setConfig({ ...config, aboutSection: { ...config.aboutSection, eyebrow: e.target.value } })}
                  />
                </div>
                <div>
                  <label style={S.label}>Headline</label>
                  <input
                    style={S.input}
                    value={config.aboutSection.title}
                    onChange={(e) => setConfig({ ...config, aboutSection: { ...config.aboutSection, title: e.target.value } })}
                  />
                </div>
              </div>
              <div>
                <label style={S.label}>Body Text</label>
                <textarea
                  style={S.textarea}
                  value={config.aboutSection.body}
                  onChange={(e) => setConfig({ ...config, aboutSection: { ...config.aboutSection, body: e.target.value } })}
                />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1.5fr 1fr 1fr", gap: "14px" }}>
                <div>
                  <label style={S.label}>Featured Photo URL</label>
                  <input
                    style={S.input}
                    value={config.aboutSection.imageUrl}
                    onChange={(e) => setConfig({ ...config, aboutSection: { ...config.aboutSection, imageUrl: e.target.value } })}
                  />
                </div>
                <div>
                  <label style={S.label}>Button Label</label>
                  <input
                    style={S.input}
                    value={config.aboutSection.ctaLabel}
                    onChange={(e) => setConfig({ ...config, aboutSection: { ...config.aboutSection, ctaLabel: e.target.value } })}
                  />
                </div>
                <div>
                  <label style={S.label}>Button Link</label>
                  <input
                    style={S.input}
                    value={config.aboutSection.ctaHref}
                    onChange={(e) => setConfig({ ...config, aboutSection: { ...config.aboutSection, ctaHref: e.target.value } })}
                  />
                </div>
              </div>
            </div>
          )}

          {/* ─── TAB 4: SOCIALS, TELEGRAM & YOUTUBE ─── */}
          {activeTab === "connect" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
              <h2 style={{ margin: 0, fontSize: "18px", fontWeight: 800, color: S.Navy }}>
                Socials, Telegram Sermons & YouTube Livestream
              </h2>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
                <div>
                  <label style={S.label}>YouTube Livestream URL</label>
                  <input
                    style={S.input}
                    placeholder="https://www.youtube.com/@..."
                    value={config.connectSection.youtubeUrl}
                    onChange={(e) => setConfig({ ...config, connectSection: { ...config.connectSection, youtubeUrl: e.target.value } })}
                  />
                </div>
                <div>
                  <label style={S.label}>YouTube Handle Label</label>
                  <input
                    style={S.input}
                    value={config.connectSection.youtubeHandle}
                    onChange={(e) => setConfig({ ...config, connectSection: { ...config.connectSection, youtubeHandle: e.target.value } })}
                  />
                </div>
              </div>
              <div>
                <label style={S.label}>YouTube Card Description</label>
                <input
                  style={S.input}
                  value={config.connectSection.youtubeLiveNote}
                  onChange={(e) => setConfig({ ...config, connectSection: { ...config.connectSection, youtubeLiveNote: e.target.value } })}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px", paddingTop: "10px", borderTop: `1px solid ${S.Paper200}` }}>
                <div>
                  <label style={S.label}>Telegram Sermons Channel URL</label>
                  <input
                    style={S.input}
                    placeholder="https://t.me/..."
                    value={config.connectSection.telegramUrl}
                    onChange={(e) => setConfig({ ...config, connectSection: { ...config.connectSection, telegramUrl: e.target.value } })}
                  />
                </div>
                <div>
                  <label style={S.label}>Telegram Handle Label</label>
                  <input
                    style={S.input}
                    value={config.connectSection.telegramHandle}
                    onChange={(e) => setConfig({ ...config, connectSection: { ...config.connectSection, telegramHandle: e.target.value } })}
                  />
                </div>
              </div>
              <div>
                <label style={S.label}>Telegram Card Description</label>
                <input
                  style={S.input}
                  value={config.connectSection.telegramNote}
                  onChange={(e) => setConfig({ ...config, connectSection: { ...config.connectSection, telegramNote: e.target.value } })}
                />
              </div>

              <div style={{ paddingTop: "10px", borderTop: `1px solid ${S.Paper200}` }}>
                <h3 style={{ margin: "0 0 12px", fontSize: "14px", fontWeight: 700, color: S.Navy }}>
                  Social Media Links (leave blank to hide)
                </h3>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                  <div>
                    <label style={S.label}>Instagram URL</label>
                    <input
                      style={S.input}
                      value={config.connectSection.instagramUrl}
                      onChange={(e) => setConfig({ ...config, connectSection: { ...config.connectSection, instagramUrl: e.target.value } })}
                    />
                  </div>
                  <div>
                    <label style={S.label}>Facebook URL</label>
                    <input
                      style={S.input}
                      value={config.connectSection.facebookUrl}
                      onChange={(e) => setConfig({ ...config, connectSection: { ...config.connectSection, facebookUrl: e.target.value } })}
                    />
                  </div>
                  <div>
                    <label style={S.label}>X (Twitter) URL</label>
                    <input
                      style={S.input}
                      value={config.connectSection.twitterUrl}
                      onChange={(e) => setConfig({ ...config, connectSection: { ...config.connectSection, twitterUrl: e.target.value } })}
                    />
                  </div>
                  <div>
                    <label style={S.label}>TikTok URL</label>
                    <input
                      style={S.input}
                      value={config.connectSection.tiktokUrl}
                      onChange={(e) => setConfig({ ...config, connectSection: { ...config.connectSection, tiktokUrl: e.target.value } })}
                    />
                  </div>
                  <div style={{ gridColumn: "1 / -1" }}>
                    <label style={S.label}>WhatsApp Community / Channel URL</label>
                    <input
                      style={S.input}
                      value={config.connectSection.whatsappCommunityUrl}
                      onChange={(e) => setConfig({ ...config, connectSection: { ...config.connectSection, whatsappCommunityUrl: e.target.value } })}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ─── TAB 5: GIVING (BANK ACCOUNTS ONLY) ─── */}
          {activeTab === "giving" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
                <div>
                  <h2 style={{ margin: 0, fontSize: "18px", fontWeight: 800, color: S.Navy }}>
                    Giving Section (Direct Bank Transfer Only)
                  </h2>
                  <div style={{ fontSize: "12px", color: S.Slate500 }}>
                    No Paystack integration — displays Abuja bank details with 1-click Copy Account Number.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={addBankAccount}
                  style={{ padding: "9px 14px", borderRadius: "6px", border: "none", backgroundColor: S.Blue700, color: S.White, fontSize: "12px", fontWeight: 700, cursor: "pointer" }}
                >
                  + Add Bank Account
                </button>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
                <div>
                  <label style={S.label}>Headline</label>
                  <input
                    style={S.input}
                    value={config.givingSection.title}
                    onChange={(e) => setConfig({ ...config, givingSection: { ...config.givingSection, title: e.target.value } })}
                  />
                </div>
                <div>
                  <label style={S.label}>Transfer Narration Note</label>
                  <input
                    style={S.input}
                    value={config.givingSection.note}
                    onChange={(e) => setConfig({ ...config, givingSection: { ...config.givingSection, note: e.target.value } })}
                  />
                </div>
              </div>

              <div>
                <label style={S.label}>Giving Description</label>
                <textarea
                  style={S.textarea}
                  value={config.givingSection.description}
                  onChange={(e) => setConfig({ ...config, givingSection: { ...config.givingSection, description: e.target.value } })}
                />
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                {config.givingSection.accounts.map((acc, idx) => (
                  <div
                    key={acc.id || idx}
                    style={{
                      border: `1px solid ${S.Paper300}`,
                      borderRadius: "8px",
                      padding: "16px",
                      backgroundColor: S.Paper100,
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      gap: "12px",
                    }}
                  >
                    <div>
                      <label style={S.label}>Account Label</label>
                      <input
                        style={S.input}
                        value={acc.label}
                        onChange={(e) => updateBankAccount(idx, { label: e.target.value })}
                      />
                    </div>
                    <div>
                      <label style={S.label}>Currency (e.g. NGN, USD)</label>
                      <input
                        style={S.input}
                        value={acc.currency || "NGN"}
                        onChange={(e) => updateBankAccount(idx, { currency: e.target.value })}
                      />
                    </div>
                    <div>
                      <label style={S.label}>Bank Name</label>
                      <input
                        style={S.input}
                        value={acc.bankName}
                        onChange={(e) => updateBankAccount(idx, { bankName: e.target.value })}
                      />
                    </div>
                    <div>
                      <label style={S.label}>Account Name</label>
                      <input
                        style={S.input}
                        value={acc.accountName}
                        onChange={(e) => updateBankAccount(idx, { accountName: e.target.value })}
                      />
                    </div>
                    <div>
                      <label style={S.label}>Account Number</label>
                      <input
                        style={{ ...S.input, fontWeight: 700, letterSpacing: "0.08em" }}
                        value={acc.accountNumber}
                        onChange={(e) => updateBankAccount(idx, { accountNumber: e.target.value })}
                      />
                    </div>
                    <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "flex-end" }}>
                      {config.givingSection.accounts.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeBankAccount(idx)}
                          style={{ padding: "10px 14px", borderRadius: "6px", border: "1px solid #FECACA", backgroundColor: "#FEF2F2", color: S.Red, fontSize: "12px", fontWeight: 700, cursor: "pointer" }}
                        >
                          Remove Account
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ─── TAB 6: MAP & CONTACT ─── */}
          {activeTab === "contact" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <h2 style={{ margin: 0, fontSize: "18px", fontWeight: 800, color: S.Navy }}>
                Venue Address, Map & Contact Details
              </h2>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
                <div>
                  <label style={S.label}>Venue Name</label>
                  <input
                    style={S.input}
                    value={config.contactSection.venueName}
                    onChange={(e) => setConfig({ ...config, contactSection: { ...config.contactSection, venueName: e.target.value } })}
                  />
                </div>
                <div>
                  <label style={S.label}>Service Times Summary</label>
                  <input
                    style={S.input}
                    value={config.contactSection.serviceTimesSummary}
                    onChange={(e) => setConfig({ ...config, contactSection: { ...config.contactSection, serviceTimesSummary: e.target.value } })}
                  />
                </div>
              </div>

              <div>
                <label style={S.label}>Full Venue Address</label>
                <div style={{ display: "flex", gap: "10px" }}>
                  <input
                    style={{ ...S.input, flex: 1 }}
                    value={config.contactSection.address}
                    onChange={(e) => setConfig({ ...config, contactSection: { ...config.contactSection, address: e.target.value } })}
                  />
                  <button
                    type="button"
                    onClick={generateMapFromAddress}
                    style={{
                      padding: "10px 14px",
                      borderRadius: "6px",
                      border: `1px solid ${S.Blue700}`,
                      backgroundColor: "#EEF4FF",
                      color: S.Blue700,
                      fontSize: "11.5px",
                      fontWeight: 700,
                      cursor: "pointer",
                      whiteSpace: "nowrap",
                    }}
                  >
                    Auto-Fill Map from Address
                  </button>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "14px" }}>
                <div>
                  <label style={S.label}>Phone Number</label>
                  <input
                    style={S.input}
                    value={config.contactSection.phone}
                    onChange={(e) => setConfig({ ...config, contactSection: { ...config.contactSection, phone: e.target.value } })}
                  />
                </div>
                <div>
                  <label style={S.label}>WhatsApp Number (digits w/ country code)</label>
                  <input
                    style={S.input}
                    placeholder="2348012345678"
                    value={config.contactSection.whatsappNumber}
                    onChange={(e) => setConfig({ ...config, contactSection: { ...config.contactSection, whatsappNumber: e.target.value } })}
                  />
                </div>
                <div>
                  <label style={S.label}>Contact Email</label>
                  <input
                    style={S.input}
                    value={config.contactSection.email}
                    onChange={(e) => setConfig({ ...config, contactSection: { ...config.contactSection, email: e.target.value } })}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
                <div>
                  <label style={S.label}>Google Maps Embed URL</label>
                  <input
                    style={S.input}
                    value={config.contactSection.mapEmbedUrl}
                    onChange={(e) => setConfig({ ...config, contactSection: { ...config.contactSection, mapEmbedUrl: e.target.value } })}
                  />
                </div>
                <div>
                  <label style={S.label}>Google Maps Directions Link</label>
                  <input
                    style={S.input}
                    value={config.contactSection.directionsUrl}
                    onChange={(e) => setConfig({ ...config, contactSection: { ...config.contactSection, directionsUrl: e.target.value } })}
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
