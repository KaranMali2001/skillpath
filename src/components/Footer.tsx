export default function Footer() {
  return (
    <footer style={S.footer}>
      <div style={S.inner}>
        <span style={S.brand}>Skillpath</span>
        <nav style={S.links}>
          <a href="#courses" style={S.link}>
            Courses
          </a>
          <a href="#about" style={S.link}>
            About
          </a>
          <a href="#contact" style={S.link}>
            Contact
          </a>
        </nav>
        <span style={S.copy}>© {new Date().getFullYear()} Skillpath. All rights reserved.</span>
      </div>
    </footer>
  )
}

const S: Record<string, React.CSSProperties> = {
  footer: {
    background: "#0a0a0b",
    borderTop: "1px solid rgba(255,255,255,0.08)",
    padding: "40px 24px",
  },
  inner: {
    maxWidth: 1200,
    margin: "0 auto",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 24,
    flexWrap: "wrap",
  },
  brand: {
    fontFamily: '"Space Grotesk", sans-serif',
    fontSize: 18,
    fontWeight: 700,
    letterSpacing: "-0.01em",
  },
  links: { display: "flex", gap: 28 },
  link: { fontSize: 14, color: "#a1a1aa", textDecoration: "none" },
  copy: { fontSize: 13, color: "#71717a" },
}
