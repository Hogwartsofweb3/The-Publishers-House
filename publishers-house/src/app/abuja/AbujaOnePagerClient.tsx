"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import type { AbujaSiteConfig } from "@/lib/abujaDefaults";

const NAVY = "#151A54";
const NAVY_DEEP = "#0F1340";
const BLUE_700 = "#0140C1";
const BLUE_500 = "#2090FF";
const PAPER_100 = "#F4F6FB";
const PAPER_200 = "#E8ECF7";
const PAPER_300 = "#D3DAEC";
const SLATE_500 = "#6B7499";
const SLATE_600 = "#4A62A0";
const WHITE = "#FFFFFF";

const SANS = "var(--font-poppins, 'Poppins', sans-serif)";
const SERIF = "var(--font-playfair, 'Playfair Display', Georgia, serif)";

interface Props {
  config: AbujaSiteConfig;
}

export default function AbujaOnePagerClient({ config }: Props) {
  const { hero, gatheringsSection, aboutSection, connectSection, givingSection, contactSection, footer } =
    config;

  const slides = hero.slides && hero.slides.length > 0 ? hero.slides : [];
  const [activeSlide, setActiveSlide] = useState(0);
  const [exitingSlide, setExitingSlide] = useState<number | null>(null);
  const videoRefs = useRef<Record<number, HTMLVideoElement | null>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const goToSlide = useCallback(
    (nextIndex: number) => {
      if (slides.length <= 1) return;
      const normalized = ((nextIndex % slides.length) + slides.length) % slides.length;
      setActiveSlide((current) => {
        if (current === normalized) return current;
        setExitingSlide(current);
        return normalized;
      });
    },
    [slides.length]
  );

  const advanceSlide = useCallback(() => {
    if (slides.length <= 1) return;
    setActiveSlide((current) => {
      setExitingSlide(current);
      return (current + 1) % slides.length;
    });
  }, [slides.length]);

  // Clear exiting slide after the 900ms slide-out animation completes
  useEffect(() => {
    if (exitingSlide === null) return;
    const t = setTimeout(() => setExitingSlide(null), 950);
    return () => clearTimeout(t);
  }, [exitingSlide]);

  // Auto-advance for image slides; for video slides, play from start and advance onEnded
  useEffect(() => {
    if (slides.length <= 1) return;
    const current = slides[activeSlide];
    if (!current) return;

    if (current.type === "video") {
      const vid = videoRefs.current[activeSlide];
      if (vid) {
        try {
          vid.currentTime = 0;
          vid.play().catch(() => {});
        } catch {}
      }
      return;
    }

    const interval = Math.max(3000, Number(hero.slideIntervalMs) || 6000);
    const timer = setTimeout(() => {
      advanceSlide();
    }, interval);
    return () => clearTimeout(timer);
  }, [activeSlide, slides, hero.slideIntervalMs, advanceSlide]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 28);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleCopyAccount = async (id: string, accountNumber: string) => {
    try {
      await navigator.clipboard.writeText(accountNumber);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2600);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = accountNumber;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2600);
    }
  };

  const publishedGatherings = (gatheringsSection.items || []).filter((g) => g.published !== false);

  const socialLinks = [
    { label: "Instagram", url: connectSection.instagramUrl, icon: "📸" },
    { label: "Facebook", url: connectSection.facebookUrl, icon: "📘" },
    { label: "X / Twitter", url: connectSection.twitterUrl, icon: "𝕏" },
    { label: "TikTok", url: connectSection.tiktokUrl, icon: "🎵" },
    { label: "WhatsApp Community", url: connectSection.whatsappCommunityUrl, icon: "💬" },
  ].filter((s) => Boolean(s.url && s.url.trim()));

  const navItems = [
    { label: "Home", href: "#top" },
    { label: "This Week", href: "#gatherings" },
    { label: "About", href: "#about" },
    { label: "Watch & Connect", href: "#connect" },
    { label: "Visit & Map", href: "#contact" },
  ];

  const cleanWhatsapp = (contactSection.whatsappNumber || "").replace(/[^0-9]/g, "");

  return (
    <div id="top" style={{ minHeight: "100vh", backgroundColor: WHITE, color: NAVY }}>
      <style>{`
        html { scroll-behavior: smooth; }
        @keyframes tphSlideInRight {
          0% { transform: translateX(100%); }
          100% { transform: translateX(0%); }
        }
        @keyframes tphSlideOutLeft {
          0% { transform: translateX(0%); }
          100% { transform: translateX(-100%); }
        }
        .abuja-slide-enter {
          animation: tphSlideInRight 0.9s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        .abuja-slide-exit {
          animation: tphSlideOutLeft 0.9s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        .abuja-nav-link {
          color: rgba(255,255,255,0.85);
          text-decoration: none;
          font-family: ${SANS};
          font-size: 11px;
          font-weight: 600;
          letter-spacing: 0.16em;
          text-transform: uppercase;
          transition: color 0.15s ease;
        }
        .abuja-nav-link:hover { color: #FFFFFF; }
        .abuja-card-hover {
          transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
        }
        .abuja-card-hover:hover {
          transform: translateY(-3px);
          box-shadow: 0 14px 32px rgba(21, 26, 84, 0.09);
          border-color: #2090FF;
        }
        @media (max-width: 860px) {
          .abuja-desktop-nav { display: none !important; }
          .abuja-mobile-toggle { display: inline-flex !important; }
          .abuja-section-pad { padding: 64px 20px !important; }
          .abuja-hero-pad { padding: 120px 20px 76px !important; }
          .abuja-two-col { grid-template-columns: 1fr !important; gap: 32px !important; }
          .abuja-footer-grid { grid-template-columns: 1fr !important; gap: 28px !important; }
        }
      `}</style>

      {/* ─── Sticky One-Page Header ─── */}
      <header
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          zIndex: 50,
          backgroundColor: scrolled ? "rgba(21, 26, 84, 0.95)" : "rgba(21, 26, 84, 0.72)",
          backdropFilter: "blur(12px)",
          borderBottom: scrolled ? "1px solid rgba(255,255,255,0.12)" : "1px solid rgba(255,255,255,0.06)",
          transition: "background-color 0.2s ease, border-color 0.2s ease",
        }}
      >
        <div
          style={{
            maxWidth: "1200px",
            margin: "0 auto",
            padding: "14px 24px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "16px",
          }}
        >
          {/* Logo + Abuja Pill */}
          <a
            href="#top"
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              textDecoration: "none",
            }}
          >
            <img
              src="/images/FULL LOGO white.png"
              alt="The Publishers House Abuja"
              style={{ height: "34px", width: "auto", objectFit: "contain" }}
            />
            <span
              style={{
                fontFamily: SANS,
                fontSize: "9.5px",
                fontWeight: 700,
                letterSpacing: "0.2em",
                textTransform: "uppercase",
                color: "#93C5FD",
                borderLeft: "1px solid rgba(255,255,255,0.28)",
                paddingLeft: "10px",
              }}
            >
              ABUJA
            </span>
          </a>

          {/* Desktop Anchor Navigation */}
          <nav
            className="abuja-desktop-nav"
            style={{ display: "flex", alignItems: "center", gap: "26px" }}
          >
            {navItems.map((item) => (
              <a key={item.href} href={item.href} className="abuja-nav-link">
                {item.label}
              </a>
            ))}
            <a
              href="#giving"
              style={{
                padding: "9px 18px",
                backgroundColor: WHITE,
                color: NAVY,
                fontFamily: SANS,
                fontSize: "10.5px",
                fontWeight: 700,
                letterSpacing: "0.18em",
                textTransform: "uppercase",
                textDecoration: "none",
                borderRadius: "2px",
              }}
            >
              GIVE
            </a>
          </nav>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            className="abuja-mobile-toggle"
            aria-label="Toggle Menu"
            onClick={() => setMobileMenuOpen((v) => !v)}
            style={{
              display: "none",
              alignItems: "center",
              justifyContent: "center",
              width: "38px",
              height: "38px",
              borderRadius: "4px",
              border: "1px solid rgba(255,255,255,0.25)",
              backgroundColor: "transparent",
              color: WHITE,
              fontSize: "18px",
              cursor: "pointer",
            }}
          >
            {mobileMenuOpen ? "✕" : "☰"}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div
            style={{
              backgroundColor: NAVY,
              borderTop: "1px solid rgba(255,255,255,0.1)",
              padding: "16px 24px 22px",
              display: "flex",
              flexDirection: "column",
              gap: "14px",
            }}
          >
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="abuja-nav-link"
                onClick={() => setMobileMenuOpen(false)}
                style={{ padding: "6px 0", fontSize: "12px" }}
              >
                {item.label}
              </a>
            ))}
            <a
              href="#giving"
              onClick={() => setMobileMenuOpen(false)}
              style={{
                display: "inline-block",
                textAlign: "center",
                padding: "11px 16px",
                backgroundColor: WHITE,
                color: NAVY,
                fontFamily: SANS,
                fontSize: "11px",
                fontWeight: 700,
                letterSpacing: "0.18em",
                textTransform: "uppercase",
                textDecoration: "none",
                borderRadius: "3px",
              }}
            >
              GIVE TO TPH ABUJA
            </a>
          </div>
        )}
      </header>

      {/* ─── 1. HERO SECTION (Multi-Picture / Video Slideshow with TPH Blue Overlay) ─── */}
      <section
        className="abuja-hero-pad"
        style={{
          position: "relative",
          minHeight: "92vh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          padding: "140px 32px 96px",
          overflow: "hidden",
          backgroundColor: NAVY,
        }}
      >
        {/* Background Slideshow Layer (Slides in from Right -> Center -> Out to Left) */}
        <div style={{ position: "absolute", inset: 0, zIndex: 0, overflow: "hidden" }}>
          {slides.map((slide, idx) => {
            const isCurrent = idx === activeSlide;
            const isExiting = idx === exitingSlide;
            const isVisible = isCurrent || isExiting;
            const animClass =
              isCurrent && exitingSlide !== null
                ? "abuja-slide-enter"
                : isExiting
                ? "abuja-slide-exit"
                : "";

            return (
              <div
                key={slide.id || idx}
                className={animClass}
                style={{
                  position: "absolute",
                  inset: 0,
                  zIndex: isCurrent ? 2 : isExiting ? 1 : 0,
                  visibility: isVisible ? "visible" : "hidden",
                  transform: isVisible ? undefined : "translateX(100%)",
                  pointerEvents: "none",
                  willChange: "transform",
                }}
              >
                {slide.type === "video" ? (
                  <video
                    ref={(el) => {
                      videoRefs.current[idx] = el;
                    }}
                    src={slide.url}
                    autoPlay={isCurrent}
                    muted
                    loop={slides.length === 1}
                    playsInline
                    onEnded={() => {
                      if (isCurrent && slides.length > 1) {
                        advanceSlide();
                      }
                    }}
                    onError={() => {
                      if (isCurrent && slides.length > 1) {
                        advanceSlide();
                      }
                    }}
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                    }}
                  />
                ) : (
                  <img
                    src={slide.url}
                    alt={slide.caption || "The Publishers House Abuja"}
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                      objectPosition: "center 30%",
                    }}
                  />
                )}
              </div>
            );
          })}

          {/* Signature TPH Blue Gradient Overlay (Matches Figma Navy -> Royal -> Sky Blue) */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              background:
                "linear-gradient(180deg, rgba(21, 26, 84, 0.84) 0%, rgba(21, 26, 84, 0.70) 45%, rgba(1, 64, 193, 0.68) 78%, rgba(32, 144, 255, 0.86) 100%)",
            }}
          />
        </div>

        {/* Hero Foreground Content */}
        <div style={{ position: "relative", zIndex: 2, maxWidth: "820px", margin: "0 auto" }}>
          <div
            style={{
              fontFamily: SANS,
              fontSize: "11px",
              fontWeight: 700,
              letterSpacing: "0.26em",
              textTransform: "uppercase",
              color: "#93C5FD",
              marginBottom: "18px",
            }}
          >
            {hero.eyebrow}
          </div>

          <h1
            style={{
              fontFamily: SANS,
              fontWeight: 800,
              fontSize: "clamp(38px, 6.2vw, 68px)",
              lineHeight: 1.0,
              letterSpacing: "-0.02em",
              textTransform: "uppercase",
              color: WHITE,
              margin: "0 0 10px",
              textShadow: "0 6px 28px rgba(10, 14, 52, 0.35)",
            }}
          >
            {hero.headline}
          </h1>

          <div
            style={{
              fontFamily: SERIF,
              fontStyle: "italic",
              fontWeight: 400,
              fontSize: "clamp(26px, 3.6vw, 40px)",
              color: "rgba(255, 255, 255, 0.94)",
              marginBottom: "22px",
            }}
          >
            {hero.italicSubhead}
          </div>

          <p
            style={{
              fontFamily: SERIF,
              fontSize: "clamp(16px, 2vw, 19px)",
              lineHeight: 1.62,
              color: "rgba(244, 246, 251, 0.92)",
              maxWidth: "560px",
              margin: "0 auto 32px",
            }}
          >
            {hero.description}
          </p>

          {/* Primary CTAs */}
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "center",
              gap: "12px",
              marginBottom: "38px",
            }}
          >
            <a
              href="#contact"
              style={{
                padding: "14px 26px",
                backgroundColor: WHITE,
                color: NAVY,
                fontFamily: SANS,
                fontSize: "11px",
                fontWeight: 700,
                letterSpacing: "0.18em",
                textTransform: "uppercase",
                textDecoration: "none",
                borderRadius: "2px",
                boxShadow: "0 8px 24px rgba(15, 19, 64, 0.25)",
              }}
            >
              {hero.primaryCtaLabel}
            </a>

            <a
              href={connectSection.youtubeUrl || "#connect"}
              target={connectSection.youtubeUrl ? "_blank" : undefined}
              rel={connectSection.youtubeUrl ? "noopener noreferrer" : undefined}
              style={{
                padding: "14px 26px",
                backgroundColor: "rgba(255, 255, 255, 0.08)",
                color: WHITE,
                border: "1px solid rgba(255, 255, 255, 0.55)",
                fontFamily: SANS,
                fontSize: "11px",
                fontWeight: 700,
                letterSpacing: "0.18em",
                textTransform: "uppercase",
                textDecoration: "none",
                borderRadius: "2px",
                backdropFilter: "blur(6px)",
              }}
            >
              {hero.secondaryCtaLabel}
            </a>
          </div>

          {/* Service Time Glass Boxes (Adapts cleanly to Sunday-only or Sunday + Midweek) */}
          <div
            style={{
              display: "inline-grid",
              gridTemplateColumns: hero.midweekTime && hero.midweekTime.trim() ? "1fr 1fr" : "1fr",
              border: "1px solid rgba(255, 255, 255, 0.35)",
              backgroundColor: "rgba(21, 26, 84, 0.28)",
              backdropFilter: "blur(10px)",
              borderRadius: "3px",
              overflow: "hidden",
              minWidth: hero.midweekTime && hero.midweekTime.trim() ? "min(100%, 340px)" : "220px",
            }}
          >
            <div
              style={{
                padding: "16px 28px",
                borderRight:
                  hero.midweekTime && hero.midweekTime.trim()
                    ? "1px solid rgba(255, 255, 255, 0.25)"
                    : "none",
              }}
            >
              <div
                style={{
                  fontFamily: SANS,
                  fontSize: "9.5px",
                  fontWeight: 600,
                  letterSpacing: "0.18em",
                  textTransform: "uppercase",
                  color: "rgba(255, 255, 255, 0.8)",
                  marginBottom: "4px",
                }}
              >
                {hero.sundayLabel}
              </div>
              <div style={{ fontFamily: SANS, fontSize: "20px", fontWeight: 800, color: WHITE }}>
                {hero.sundayTime}
              </div>
            </div>

            {hero.midweekTime && hero.midweekTime.trim() && (
              <div style={{ padding: "16px 28px" }}>
                <div
                  style={{
                    fontFamily: SANS,
                    fontSize: "9.5px",
                    fontWeight: 600,
                    letterSpacing: "0.18em",
                    textTransform: "uppercase",
                    color: "rgba(255, 255, 255, 0.8)",
                    marginBottom: "4px",
                  }}
                >
                  {hero.midweekLabel}
                </div>
                <div style={{ fontFamily: SANS, fontSize: "20px", fontWeight: 800, color: WHITE }}>
                  {hero.midweekTime}
                </div>
              </div>
            )}
          </div>

          <div
            style={{
              marginTop: "16px",
              fontFamily: SANS,
              fontSize: "10px",
              fontWeight: 600,
              letterSpacing: "0.22em",
              textTransform: "uppercase",
              color: "rgba(255, 255, 255, 0.82)",
            }}
          >
            {hero.locationCaption}
          </div>

          {/* Slideshow Indicator Controls */}
          {slides.length > 1 && (
            <div
              style={{
                marginTop: "28px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
              }}
            >
              {slides.map((s, i) => (
                <button
                  key={s.id || i}
                  type="button"
                  aria-label={`View slide ${i + 1}`}
                  onClick={() => goToSlide(i)}
                  style={{
                    width: i === activeSlide ? "28px" : "8px",
                    height: "8px",
                    borderRadius: "999px",
                    border: "none",
                    backgroundColor: i === activeSlide ? WHITE : "rgba(255,255,255,0.42)",
                    cursor: "pointer",
                    transition: "all 0.25s ease",
                    padding: 0,
                  }}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ─── 2. THIS WEEK IN ABUJA (Gatherings) ─── */}
      <section
        id="gatherings"
        className="abuja-section-pad"
        style={{ padding: "88px 48px", backgroundColor: PAPER_100 }}
      >
        <div style={{ maxWidth: "1160px", margin: "0 auto" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-end",
              flexWrap: "wrap",
              gap: "12px",
              marginBottom: "36px",
            }}
          >
            <div>
              <div
                style={{
                  fontFamily: SANS,
                  fontSize: "10.5px",
                  fontWeight: 700,
                  letterSpacing: "0.22em",
                  textTransform: "uppercase",
                  color: BLUE_700,
                  marginBottom: "8px",
                }}
              >
                {gatheringsSection.eyebrow}
              </div>
              <h2
                style={{
                  fontFamily: SANS,
                  fontWeight: 800,
                  fontSize: "clamp(28px, 4vw, 40px)",
                  letterSpacing: "-0.02em",
                  textTransform: "uppercase",
                  color: NAVY,
                  margin: 0,
                }}
              >
                {gatheringsSection.title}
              </h2>
            </div>

            <a
              href="#contact"
              style={{
                fontFamily: SANS,
                fontSize: "11px",
                fontWeight: 700,
                letterSpacing: "0.16em",
                textTransform: "uppercase",
                color: BLUE_700,
                textDecoration: "none",
              }}
            >
              PLAN A VISIT →
            </a>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
              gap: "20px",
            }}
          >
            {publishedGatherings.map((item) => (
              <article
                key={item.id}
                className="abuja-card-hover"
                style={{
                  backgroundColor: WHITE,
                  border: `1px solid ${PAPER_300}`,
                  borderRadius: "4px",
                  padding: "24px",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  minHeight: "230px",
                }}
              >
                <div>
                  <div style={{ display: "flex", alignItems: "flex-start", gap: "14px", marginBottom: "16px" }}>
                    <div
                      style={{
                        minWidth: "50px",
                        padding: "7px 6px",
                        border: `1px solid ${PAPER_300}`,
                        backgroundColor: PAPER_100,
                        textAlign: "center",
                        borderRadius: "3px",
                      }}
                    >
                      <div
                        style={{
                          fontFamily: SANS,
                          fontSize: "9px",
                          fontWeight: 700,
                          letterSpacing: "0.12em",
                          textTransform: "uppercase",
                          color: BLUE_700,
                        }}
                      >
                        {item.dayBadge}
                      </div>
                      <div
                        style={{
                          fontFamily: SANS,
                          fontSize: "15px",
                          fontWeight: 800,
                          color: NAVY,
                          marginTop: "1px",
                        }}
                      >
                        {item.dateBadge}
                      </div>
                    </div>

                    <h3
                      style={{
                        fontFamily: SANS,
                        fontWeight: 800,
                        fontSize: "15.5px",
                        lineHeight: 1.25,
                        textTransform: "uppercase",
                        color: NAVY,
                        margin: "2px 0 0",
                      }}
                    >
                      {item.title}
                    </h3>
                  </div>

                  <p
                    style={{
                      fontFamily: SERIF,
                      fontSize: "14.5px",
                      lineHeight: 1.62,
                      color: SLATE_600,
                      margin: "0 0 20px",
                    }}
                  >
                    {item.description}
                  </p>
                </div>

                <div
                  style={{
                    borderTop: `1px solid ${PAPER_200}`,
                    paddingTop: "12px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "8px",
                    fontFamily: SANS,
                    fontSize: "10px",
                    fontWeight: 700,
                    letterSpacing: "0.1em",
                    textTransform: "uppercase",
                    color: SLATE_500,
                  }}
                >
                  <span style={{ color: BLUE_700 }}>{item.dayLabel}</span>
                  <span>{item.time}</span>
                  <span>{item.venue}</span>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ─── 3. ONE HOUSE, MANY CITIES (Editorial Split) ─── */}
      <section
        id="about"
        className="abuja-section-pad"
        style={{ padding: "88px 48px", backgroundColor: PAPER_200 }}
      >
        <div
          className="abuja-two-col"
          style={{
            maxWidth: "1160px",
            margin: "0 auto",
            display: "grid",
            gridTemplateColumns: "1.15fr 1fr",
            gap: "56px",
            alignItems: "center",
          }}
        >
          {/* Image Frame */}
          <div
            style={{
              position: "relative",
              borderRadius: "4px",
              overflow: "hidden",
              borderTop: `4px solid ${BLUE_500}`,
              boxShadow: "0 16px 40px rgba(21, 26, 84, 0.12)",
              backgroundColor: NAVY,
              aspectRatio: "16 / 10",
            }}
          >
            <img
              src={aboutSection.imageUrl || "/images/about-hero.webp"}
              alt={aboutSection.title}
              style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
            />
          </div>

          {/* Copy */}
          <div>
            <div
              style={{
                fontFamily: SANS,
                fontSize: "10.5px",
                fontWeight: 700,
                letterSpacing: "0.22em",
                textTransform: "uppercase",
                color: BLUE_700,
                marginBottom: "10px",
              }}
            >
              {aboutSection.eyebrow}
            </div>
            <h2
              style={{
                fontFamily: SANS,
                fontWeight: 800,
                fontSize: "clamp(28px, 3.8vw, 42px)",
                lineHeight: 1.06,
                letterSpacing: "-0.02em",
                textTransform: "uppercase",
                color: NAVY,
                margin: "0 0 18px",
              }}
            >
              {aboutSection.title}
            </h2>
            <p
              style={{
                fontFamily: SERIF,
                fontSize: "16.5px",
                lineHeight: 1.72,
                color: SLATE_600,
                margin: "0 0 28px",
              }}
            >
              {aboutSection.body}
            </p>
            <Link
              href={aboutSection.ctaHref || "/about"}
              style={{
                display: "inline-block",
                padding: "12px 22px",
                border: `1.5px solid ${NAVY}`,
                color: NAVY,
                fontFamily: SANS,
                fontSize: "11px",
                fontWeight: 700,
                letterSpacing: "0.16em",
                textTransform: "uppercase",
                textDecoration: "none",
                borderRadius: "2px",
              }}
            >
              {aboutSection.ctaLabel || "READ WHAT WE BELIEVE"}
            </Link>
          </div>
        </div>
      </section>

      {/* ─── 4. WATCH, LISTEN & CONNECT (YouTube Livestream, Telegram Sermons & Socials) ─── */}
      <section
        id="connect"
        className="abuja-section-pad"
        style={{ padding: "88px 48px", backgroundColor: WHITE }}
      >
        <div style={{ maxWidth: "1160px", margin: "0 auto" }}>
          <div style={{ maxWidth: "660px", marginBottom: "40px" }}>
            <div
              style={{
                fontFamily: SANS,
                fontSize: "10.5px",
                fontWeight: 700,
                letterSpacing: "0.22em",
                textTransform: "uppercase",
                color: BLUE_700,
                marginBottom: "8px",
              }}
            >
              {connectSection.eyebrow}
            </div>
            <h2
              style={{
                fontFamily: SANS,
                fontWeight: 800,
                fontSize: "clamp(28px, 3.8vw, 40px)",
                letterSpacing: "-0.02em",
                textTransform: "uppercase",
                color: NAVY,
                margin: "0 0 12px",
              }}
            >
              {connectSection.title}
            </h2>
            <p style={{ fontFamily: SERIF, fontSize: "16px", lineHeight: 1.65, color: SLATE_600, margin: 0 }}>
              {connectSection.subtitle}
            </p>
          </div>

          {/* Two Primary Channel Cards: YouTube Livestream + Telegram Sermons */}
          <div
            className="abuja-two-col"
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "24px",
              marginBottom: "28px",
            }}
          >
            {/* YouTube Livestream Card */}
            <div
              className="abuja-card-hover"
              style={{
                backgroundColor: PAPER_100,
                border: `1px solid ${PAPER_300}`,
                borderTop: "4px solid #DC2626",
                borderRadius: "6px",
                padding: "32px",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: "20px",
              }}
            >
              <div>
                <div
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "8px",
                    padding: "5px 12px",
                    borderRadius: "999px",
                    backgroundColor: "#FEE2E2",
                    color: "#B91C1C",
                    fontFamily: SANS,
                    fontSize: "10px",
                    fontWeight: 700,
                    letterSpacing: "0.14em",
                    textTransform: "uppercase",
                    marginBottom: "16px",
                  }}
                >
                  <span>▶</span> YOUTUBE LIVESTREAM
                </div>
                <h3
                  style={{
                    fontFamily: SANS,
                    fontWeight: 800,
                    fontSize: "22px",
                    color: NAVY,
                    margin: "0 0 10px",
                    textTransform: "uppercase",
                  }}
                >
                  Watch Services Live
                </h3>
                <p style={{ fontFamily: SERIF, fontSize: "15.5px", lineHeight: 1.65, color: SLATE_600, margin: 0 }}>
                  {connectSection.youtubeLiveNote}
                </p>
              </div>

              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "12px" }}>
                <span style={{ fontFamily: SANS, fontSize: "12px", fontWeight: 600, color: SLATE_500 }}>
                  {connectSection.youtubeHandle}
                </span>
                <a
                  href={connectSection.youtubeUrl || "#"}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    padding: "11px 20px",
                    backgroundColor: "#DC2626",
                    color: WHITE,
                    fontFamily: SANS,
                    fontSize: "11px",
                    fontWeight: 700,
                    letterSpacing: "0.14em",
                    textTransform: "uppercase",
                    textDecoration: "none",
                    borderRadius: "3px",
                  }}
                >
                  Open YouTube →
                </a>
              </div>
            </div>

            {/* Telegram Sermons Channel Card */}
            <div
              className="abuja-card-hover"
              style={{
                backgroundColor: PAPER_100,
                border: `1px solid ${PAPER_300}`,
                borderTop: `4px solid ${BLUE_500}`,
                borderRadius: "6px",
                padding: "32px",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: "20px",
              }}
            >
              <div>
                <div
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "8px",
                    padding: "5px 12px",
                    borderRadius: "999px",
                    backgroundColor: "#DBEAFE",
                    color: BLUE_700,
                    fontFamily: SANS,
                    fontSize: "10px",
                    fontWeight: 700,
                    letterSpacing: "0.14em",
                    textTransform: "uppercase",
                    marginBottom: "16px",
                  }}
                >
                  <span>✈</span> TELEGRAM SERMONS
                </div>
                <h3
                  style={{
                    fontFamily: SANS,
                    fontWeight: 800,
                    fontSize: "22px",
                    color: NAVY,
                    margin: "0 0 10px",
                    textTransform: "uppercase",
                  }}
                >
                  Download Audio Messages
                </h3>
                <p style={{ fontFamily: SERIF, fontSize: "15.5px", lineHeight: 1.65, color: SLATE_600, margin: 0 }}>
                  {connectSection.telegramNote}
                </p>
              </div>

              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "12px" }}>
                <span style={{ fontFamily: SANS, fontSize: "12px", fontWeight: 600, color: SLATE_500 }}>
                  {connectSection.telegramHandle}
                </span>
                <a
                  href={connectSection.telegramUrl || "#"}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    padding: "11px 20px",
                    backgroundColor: BLUE_700,
                    color: WHITE,
                    fontFamily: SANS,
                    fontSize: "11px",
                    fontWeight: 700,
                    letterSpacing: "0.14em",
                    textTransform: "uppercase",
                    textDecoration: "none",
                    borderRadius: "3px",
                  }}
                >
                  Join Telegram →
                </a>
              </div>
            </div>
          </div>

          {/* Official Social Handles Bar */}
          {socialLinks.length > 0 && (
            <div
              style={{
                backgroundColor: PAPER_100,
                border: `1px solid ${PAPER_300}`,
                borderRadius: "6px",
                padding: "20px 24px",
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "16px",
              }}
            >
              <div
                style={{
                  fontFamily: SANS,
                  fontSize: "11px",
                  fontWeight: 700,
                  letterSpacing: "0.18em",
                  textTransform: "uppercase",
                  color: NAVY,
                }}
              >
                Follow TPH Abuja on Social Media
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
                {socialLinks.map((soc) => (
                  <a
                    key={soc.label}
                    href={soc.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "7px",
                      padding: "9px 15px",
                      backgroundColor: WHITE,
                      border: `1px solid ${PAPER_300}`,
                      borderRadius: "4px",
                      color: NAVY,
                      fontFamily: SANS,
                      fontSize: "11.5px",
                      fontWeight: 600,
                      textDecoration: "none",
                    }}
                  >
                    <span>{soc.icon}</span>
                    <span>{soc.label}</span>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ─── 5. GIVING SECTION (Direct Bank Transfer Only — No Paystack) ─── */}
      <section
        id="giving"
        className="abuja-section-pad"
        style={{ padding: "92px 48px", backgroundColor: NAVY, color: WHITE }}
      >
        <div
          className="abuja-two-col"
          style={{
            maxWidth: "1160px",
            margin: "0 auto",
            display: "grid",
            gridTemplateColumns: "1fr 1.1fr",
            gap: "52px",
            alignItems: "center",
          }}
        >
          {/* Left: Giving Message & Categories */}
          <div>
            <div
              style={{
                fontFamily: SANS,
                fontSize: "10.5px",
                fontWeight: 700,
                letterSpacing: "0.24em",
                textTransform: "uppercase",
                color: "#93C5FD",
                marginBottom: "12px",
              }}
            >
              {givingSection.eyebrow}
            </div>
            <h2
              style={{
                fontFamily: SANS,
                fontWeight: 800,
                fontSize: "clamp(30px, 4vw, 44px)",
                lineHeight: 1.05,
                letterSpacing: "-0.02em",
                textTransform: "uppercase",
                color: WHITE,
                margin: "0 0 18px",
              }}
            >
              {givingSection.title}
            </h2>
            <p
              style={{
                fontFamily: SERIF,
                fontSize: "16.5px",
                lineHeight: 1.7,
                color: "rgba(232, 236, 247, 0.88)",
                margin: "0 0 26px",
              }}
            >
              {givingSection.description}
            </p>

            {/* Category Grid (Matches Figma 2x2 outlined tiles) */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "10px",
                marginBottom: "18px",
              }}
            >
              {givingSection.categories.map((cat) => (
                <div
                  key={cat}
                  style={{
                    padding: "12px 14px",
                    border: "1px solid rgba(255, 255, 255, 0.24)",
                    borderRadius: "2px",
                    textAlign: "center",
                    fontFamily: SANS,
                    fontSize: "10.5px",
                    fontWeight: 700,
                    letterSpacing: "0.18em",
                    textTransform: "uppercase",
                    color: "rgba(255, 255, 255, 0.92)",
                    backgroundColor: "rgba(255, 255, 255, 0.04)",
                  }}
                >
                  {cat}
                </div>
              ))}
            </div>

            {givingSection.note && (
              <p
                style={{
                  fontFamily: SANS,
                  fontSize: "11.5px",
                  lineHeight: 1.55,
                  color: "rgba(191, 219, 254, 0.8)",
                  margin: 0,
                }}
              >
                {givingSection.note}
              </p>
            )}
          </div>

          {/* Right: Direct Bank Account Card(s) with 1-Click Copy */}
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            {givingSection.accounts.map((acc) => {
              const isCopied = copiedId === acc.id;
              return (
                <div
                  key={acc.id}
                  style={{
                    backgroundColor: "rgba(255, 255, 255, 0.06)",
                    border: "1px solid rgba(255, 255, 255, 0.2)",
                    borderTop: `3px solid ${BLUE_500}`,
                    borderRadius: "6px",
                    padding: "28px",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "10px",
                      marginBottom: "18px",
                    }}
                  >
                    <span
                      style={{
                        fontFamily: SANS,
                        fontSize: "10.5px",
                        fontWeight: 700,
                        letterSpacing: "0.18em",
                        textTransform: "uppercase",
                        color: "#93C5FD",
                      }}
                    >
                      {acc.label}
                    </span>
                    {acc.currency && (
                      <span
                        style={{
                          padding: "3px 9px",
                          borderRadius: "999px",
                          backgroundColor: "rgba(32, 144, 255, 0.22)",
                          color: WHITE,
                          fontFamily: SANS,
                          fontSize: "10px",
                          fontWeight: 700,
                        }}
                      >
                        {acc.currency}
                      </span>
                    )}
                  </div>

                  <div style={{ display: "grid", gap: "14px", marginBottom: "22px" }}>
                    <div>
                      <div style={{ fontFamily: SANS, fontSize: "10px", letterSpacing: "0.14em", textTransform: "uppercase", color: "rgba(255,255,255,0.6)" }}>
                        Bank Name
                      </div>
                      <div style={{ fontFamily: SANS, fontSize: "16px", fontWeight: 700, color: WHITE, marginTop: "2px" }}>
                        {acc.bankName}
                      </div>
                    </div>

                    <div>
                      <div style={{ fontFamily: SANS, fontSize: "10px", letterSpacing: "0.14em", textTransform: "uppercase", color: "rgba(255,255,255,0.6)" }}>
                        Account Name
                      </div>
                      <div style={{ fontFamily: SANS, fontSize: "15.5px", fontWeight: 600, color: WHITE, marginTop: "2px" }}>
                        {acc.accountName}
                      </div>
                    </div>

                    <div>
                      <div style={{ fontFamily: SANS, fontSize: "10px", letterSpacing: "0.14em", textTransform: "uppercase", color: "rgba(255,255,255,0.6)" }}>
                        Account Number
                      </div>
                      <div
                        style={{
                          fontFamily: SANS,
                          fontSize: "clamp(24px, 3vw, 32px)",
                          fontWeight: 800,
                          letterSpacing: "0.08em",
                          color: WHITE,
                          marginTop: "2px",
                          fontVariantNumeric: "tabular-nums",
                        }}
                      >
                        {acc.accountNumber}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleCopyAccount(acc.id, acc.accountNumber)}
                    style={{
                      width: "100%",
                      padding: "13px 18px",
                      backgroundColor: isCopied ? "#16A34A" : WHITE,
                      color: isCopied ? WHITE : NAVY,
                      border: "none",
                      borderRadius: "3px",
                      fontFamily: SANS,
                      fontSize: "11px",
                      fontWeight: 700,
                      letterSpacing: "0.16em",
                      textTransform: "uppercase",
                      cursor: "pointer",
                      transition: "all 0.2s ease",
                    }}
                  >
                    {isCopied ? "✓ Account Number Copied" : "Copy Account Number"}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ─── 6. VISIT & MAP SECTION ─── */}
      <section
        id="contact"
        className="abuja-section-pad"
        style={{ padding: "88px 48px", backgroundColor: PAPER_100 }}
      >
        <div
          className="abuja-two-col"
          style={{
            maxWidth: "1160px",
            margin: "0 auto",
            display: "grid",
            gridTemplateColumns: "1fr 1.15fr",
            gap: "44px",
            alignItems: "stretch",
          }}
        >
          {/* Left: Contact & Venue Info */}
          <div
            style={{
              backgroundColor: WHITE,
              border: `1px solid ${PAPER_300}`,
              borderRadius: "6px",
              padding: "34px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              gap: "24px",
            }}
          >
            <div>
              <div
                style={{
                  fontFamily: SANS,
                  fontSize: "10.5px",
                  fontWeight: 700,
                  letterSpacing: "0.22em",
                  textTransform: "uppercase",
                  color: BLUE_700,
                  marginBottom: "8px",
                }}
              >
                {contactSection.eyebrow}
              </div>
              <h2
                style={{
                  fontFamily: SANS,
                  fontWeight: 800,
                  fontSize: "clamp(24px, 3.2vw, 34px)",
                  lineHeight: 1.08,
                  textTransform: "uppercase",
                  color: NAVY,
                  margin: "0 0 12px",
                }}
              >
                {contactSection.title}
              </h2>
              <p style={{ fontFamily: SERIF, fontSize: "15px", lineHeight: 1.65, color: SLATE_600, margin: "0 0 26px" }}>
                {contactSection.subtitle}
              </p>

              <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                <div>
                  <div style={{ fontFamily: SANS, fontSize: "10px", fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: BLUE_700 }}>
                    Sanctuary Address
                  </div>
                  <div style={{ fontFamily: SANS, fontSize: "14px", fontWeight: 700, color: NAVY, marginTop: "3px" }}>
                    {contactSection.venueName}
                  </div>
                  <div style={{ fontFamily: SERIF, fontSize: "14.5px", color: SLATE_600, marginTop: "2px" }}>
                    {contactSection.address}
                  </div>
                </div>

                <div>
                  <div style={{ fontFamily: SANS, fontSize: "10px", fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: BLUE_700 }}>
                    Service Times
                  </div>
                  <div style={{ fontFamily: SANS, fontSize: "13.5px", fontWeight: 600, color: NAVY, marginTop: "3px" }}>
                    {contactSection.serviceTimesSummary}
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                  <div>
                    <div style={{ fontFamily: SANS, fontSize: "10px", fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: BLUE_700 }}>
                      Phone
                    </div>
                    <a
                      href={`tel:${contactSection.phone}`}
                      style={{ fontFamily: SANS, fontSize: "13px", fontWeight: 600, color: NAVY, textDecoration: "none", display: "block", marginTop: "3px" }}
                    >
                      {contactSection.phone}
                    </a>
                  </div>
                  <div>
                    <div style={{ fontFamily: SANS, fontSize: "10px", fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: BLUE_700 }}>
                      Email
                    </div>
                    <a
                      href={`mailto:${contactSection.email}`}
                      style={{ fontFamily: SANS, fontSize: "13px", fontWeight: 600, color: NAVY, textDecoration: "none", display: "block", marginTop: "3px", wordBreak: "break-word" }}
                    >
                      {contactSection.email}
                    </a>
                  </div>
                </div>
              </div>
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
              {cleanWhatsapp && (
                <a
                  href={`https://wa.me/${cleanWhatsapp}?text=${encodeURIComponent("Hello The Publishers House Abuja, I would like to connect / plan a visit.")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    flex: 1,
                    minWidth: "160px",
                    textAlign: "center",
                    padding: "12px 16px",
                    backgroundColor: "#16A34A",
                    color: WHITE,
                    fontFamily: SANS,
                    fontSize: "11px",
                    fontWeight: 700,
                    letterSpacing: "0.14em",
                    textTransform: "uppercase",
                    textDecoration: "none",
                    borderRadius: "3px",
                  }}
                >
                  💬 Chat on WhatsApp
                </a>
              )}
              {contactSection.directionsUrl && (
                <a
                  href={contactSection.directionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    flex: 1,
                    minWidth: "160px",
                    textAlign: "center",
                    padding: "12px 16px",
                    backgroundColor: BLUE_700,
                    color: WHITE,
                    fontFamily: SANS,
                    fontSize: "11px",
                    fontWeight: 700,
                    letterSpacing: "0.14em",
                    textTransform: "uppercase",
                    textDecoration: "none",
                    borderRadius: "3px",
                  }}
                >
                  📍 Get Directions →
                </a>
              )}
            </div>
          </div>

          {/* Right: Embedded Google Map */}
          <div
            style={{
              backgroundColor: WHITE,
              border: `1px solid ${PAPER_300}`,
              borderRadius: "6px",
              overflow: "hidden",
              minHeight: "380px",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <iframe
              title="The Publishers House Abuja Map"
              src={contactSection.mapEmbedUrl || "https://www.google.com/maps?q=Abuja,Nigeria&output=embed"}
              width="100%"
              height="100%"
              style={{ border: 0, flex: 1, minHeight: "380px" }}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />
          </div>
        </div>
      </section>

      {/* ─── 7. FOOTER (Deep Navy Figma Style + Psalm 68:11 Colophon) ─── */}
      <footer style={{ backgroundColor: NAVY_DEEP, color: WHITE, padding: "56px 48px 36px" }}>
        <div style={{ maxWidth: "1160px", margin: "0 auto" }}>
          <div
            className="abuja-footer-grid"
            style={{
              display: "grid",
              gridTemplateColumns: "1.6fr 1fr 1fr",
              gap: "40px",
              paddingBottom: "36px",
              borderBottom: "1px solid rgba(255, 255, 255, 0.12)",
            }}
          >
            <div>
              <div
                style={{
                  fontFamily: SANS,
                  fontSize: "13px",
                  fontWeight: 800,
                  letterSpacing: "0.14em",
                  textTransform: "uppercase",
                  marginBottom: "10px",
                }}
              >
                THE PUBLISHERS HOUSE, ABUJA
              </div>
              <p
                style={{
                  fontFamily: SERIF,
                  fontSize: "13.5px",
                  lineHeight: 1.65,
                  color: "rgba(232, 236, 247, 0.78)",
                  margin: "0 0 8px",
                  maxWidth: "360px",
                }}
              >
                {contactSection.address}
                <br />
                A branch of The Publishers House, Jos.
              </p>
              <div style={{ fontFamily: SANS, fontSize: "11px", color: "#93C5FD", fontWeight: 600 }}>
                {contactSection.serviceTimesSummary}
              </div>
            </div>

            <div>
              <div
                style={{
                  fontFamily: SANS,
                  fontSize: "10px",
                  fontWeight: 700,
                  letterSpacing: "0.2em",
                  textTransform: "uppercase",
                  color: "#93C5FD",
                  marginBottom: "12px",
                }}
              >
                NAVIGATE
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                {navItems.map((n) => (
                  <a
                    key={n.href}
                    href={n.href}
                    style={{
                      color: "rgba(255,255,255,0.8)",
                      textDecoration: "none",
                      fontFamily: SANS,
                      fontSize: "12.5px",
                    }}
                  >
                    {n.label}
                  </a>
                ))}
                <Link
                  href="/"
                  style={{
                    color: "#93C5FD",
                    textDecoration: "none",
                    fontFamily: SANS,
                    fontSize: "12.5px",
                    marginTop: "4px",
                  }}
                >
                  ← TPH Jos Headquarters
                </Link>
              </div>
            </div>

            <div>
              <div
                style={{
                  fontFamily: SANS,
                  fontSize: "10px",
                  fontWeight: 700,
                  letterSpacing: "0.2em",
                  textTransform: "uppercase",
                  color: "#93C5FD",
                  marginBottom: "12px",
                }}
              >
                FOLLOW & LISTEN
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                {connectSection.youtubeUrl && (
                  <a
                    href={connectSection.youtubeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: "rgba(255,255,255,0.8)", textDecoration: "none", fontFamily: SANS, fontSize: "12.5px" }}
                  >
                    YouTube Livestream
                  </a>
                )}
                {connectSection.telegramUrl && (
                  <a
                    href={connectSection.telegramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: "rgba(255,255,255,0.8)", textDecoration: "none", fontFamily: SANS, fontSize: "12.5px" }}
                  >
                    Telegram Sermons
                  </a>
                )}
                {socialLinks.map((s) => (
                  <a
                    key={s.label}
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: "rgba(255,255,255,0.8)", textDecoration: "none", fontFamily: SANS, fontSize: "12.5px" }}
                  >
                    {s.label}
                  </a>
                ))}
              </div>
            </div>
          </div>

          <div style={{ textAlign: "center", paddingTop: "28px" }}>
            <p
              style={{
                fontFamily: SERIF,
                fontStyle: "italic",
                fontSize: "15.5px",
                color: "rgba(255, 255, 255, 0.9)",
                margin: "0 0 6px",
              }}
            >
              “{footer.scripture}”
            </p>
            <div
              style={{
                fontFamily: SANS,
                fontSize: "10px",
                fontWeight: 700,
                letterSpacing: "0.22em",
                textTransform: "uppercase",
                color: "#93C5FD",
              }}
            >
              {footer.scriptureRef}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
