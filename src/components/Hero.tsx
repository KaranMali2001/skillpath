import { motion } from "framer-motion"

const ACCENT = "#E6B450"

export default function Hero() {
  return (
    <section style={S.section}>
      <div style={S.glow} aria-hidden />
      <div style={S.inner}>
        <motion.div
          style={S.content}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 90, damping: 18 }}
        >
          <span style={S.eyebrow}>Skillpath</span>
          <h1 style={S.headline}>
            Learn the skills that
            <br />
            actually pay the bills.
          </h1>
          <p style={S.sub}>
            Short, practical courses from creators who ship. No fluff, no 40-hour marathons —
            just the systems that move the needle.
          </p>
          <a
            href="#courses"
            style={S.cta}
            onMouseDown={(e) => (e.currentTarget.style.transform = "scale(0.98)")}
            onMouseUp={(e) => (e.currentTarget.style.transform = "scale(1)")}
            onMouseLeave={(e) => (e.currentTarget.style.transform = "scale(1)")}
          >
            Browse the catalog
          </a>
        </motion.div>
      </div>
    </section>
  )
}

const S: Record<string, React.CSSProperties> = {
  section: {
    position: "relative",
    overflow: "hidden",
    minHeight: "82vh",
    display: "flex",
    alignItems: "center",
    padding: "120px 24px 96px",
    background: "#0a0a0b",
  },
  glow: {
    position: "absolute",
    top: "-30%",
    right: "-10%",
    width: 720,
    height: 720,
    borderRadius: "50%",
    background: "radial-gradient(circle, rgba(230,180,80,0.14) 0%, rgba(230,180,80,0) 62%)",
    filter: "blur(20px)",
    pointerEvents: "none",
  },
  inner: { position: "relative", maxWidth: 1200, margin: "0 auto", width: "100%" },
  content: { maxWidth: 720 },
  eyebrow: {
    fontSize: 13,
    fontWeight: 600,
    letterSpacing: "0.16em",
    textTransform: "uppercase",
    color: ACCENT,
  },
  headline: {
    fontFamily: '"Space Grotesk", sans-serif',
    fontSize: "clamp(40px, 7vw, 72px)",
    fontWeight: 600,
    lineHeight: 1.02,
    letterSpacing: "-0.03em",
    margin: "20px 0 0",
    color: "#fafafa",
  },
  sub: {
    fontSize: 18,
    lineHeight: 1.6,
    color: "#a1a1aa",
    margin: "24px 0 0",
    maxWidth: "52ch",
  },
  cta: {
    display: "inline-block",
    marginTop: 36,
    padding: "15px 32px",
    borderRadius: 14,
    background: ACCENT,
    color: "#0a0a0b",
    fontWeight: 700,
    fontSize: 15,
    textDecoration: "none",
    transition: "transform 0.12s ease",
  },
}
