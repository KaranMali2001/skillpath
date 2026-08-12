import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { addPropertyControls, ControlType } from "framer"

/**
 * CoursesSection — a self-contained Framer code component.
 *
 * It is deliberately written with inline styles + one self-injected <style> tag
 * (no Tailwind, no external CSS) so the exact same file runs in the local Vite
 * app AND pastes into a Framer code component unchanged.
 *
 * The section fetches live data from a deliberately flaky API (~1 in 3 GETs fail)
 * and handles all four states: loading, error, empty, and working.
 */

const API_BASE = "https://syncsphere-hiv6.onrender.com"

type Region = "IN" | "US"

interface Course {
  courseName: string
  courseCode: string
  description: string
  mainCategory: string
  shortCourse: string
  courseType: string
  pricePaise: number
  priceUsdCents: number
  mangoId: string
  refundable: boolean
}

type SortMode = "default" | "price-asc" | "price-desc"

// --- pure helpers (unit-testable, no React) ---------------------------------

const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
})
const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
})

// pricePaise is in *paise* (199900 -> ₹1,999); priceUsdCents is in *cents*
// (3999 -> $39.99). Divide by 100 before formatting — this is the whole ball game.
function formatPrice(course: Course, region: Region): string {
  return region === "US"
    ? usd.format(course.priceUsdCents / 100)
    : inr.format(course.pricePaise / 100)
}

function priceValue(course: Course, region: Region): number {
  return region === "US" ? course.priceUsdCents : course.pricePaise
}

// GET-only fetch with a small retry budget so transient 404/500s self-heal before
// the user ever sees an error. AbortSignal short-circuits on unmount/re-fetch.
async function getJSON<T>(path: string, signal: AbortSignal, attempts = 3): Promise<T> {
  let lastError: unknown
  for (let attempt = 0; attempt < attempts; attempt++) {
    try {
      const res = await fetch(API_BASE + path, { signal })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      return (await res.json()) as T
    } catch (err) {
      if (signal.aborted) throw err
      lastError = err
      if (attempt < attempts - 1) {
        await new Promise((r) => setTimeout(r, 350 * (attempt + 1)))
      }
    }
  }
  throw lastError
}

// --- responsive columns via container width (not viewport media queries) -----
// Container-based so it behaves correctly inside Framer's canvas at any size and
// never breaks "in between" breakpoints. 3 / 2 / 1 as required.
function useColumns(ref: React.RefObject<HTMLElement>): number {
  const [cols, setCols] = useState(3)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const update = (width: number) => setCols(width >= 1024 ? 3 : width >= 640 ? 2 : 1)
    update(el.getBoundingClientRect().width)
    const ro = new ResizeObserver((entries) => update(entries[0].contentRect.width))
    ro.observe(el)
    return () => ro.disconnect()
  }, [ref])
  return cols
}

// --- component ---------------------------------------------------------------

interface CoursesSectionProps {
  sectionTitle: string
  accentColor: string
  style?: CSSProperties
}

type Status = "loading" | "error" | "ready"

/**
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight any-prefer-fixed
 */
export default function CoursesSection(props: CoursesSectionProps) {
  const {
    sectionTitle = "Courses built to ship, not to sit in a tab",
    accentColor = "#E6B450",
    style,
  } = props

  const [status, setStatus] = useState<Status>("loading")
  const [courses, setCourses] = useState<Course[]>([])
  const [region, setRegion] = useState<Region>("IN")
  const [regionKnown, setRegionKnown] = useState(true)

  const [query, setQuery] = useState("")
  const [sort, setSort] = useState<SortMode>("default")

  const gridWrapRef = useRef<HTMLDivElement>(null)
  const columns = useColumns(gridWrapRef)

  // Courses and region are fetched independently: a failing region lookup must
  // never blank the courses, and vice-versa.
  const load = useCallback((signal: AbortSignal) => {
    setStatus("loading")
    const startedAt = Date.now()

    // Delay the courses result until the skeleton has been shown for MIN_LOADING_MS.
    const afterMinDelay = (apply: () => void) => {
      const remaining = Math.max(0, MIN_LOADING_MS - (Date.now() - startedAt))
      const timer = setTimeout(() => {
        if (!signal.aborted) apply()
      }, remaining)
      signal.addEventListener("abort", () => clearTimeout(timer))
    }

    const coursesReq = getJSON<Course[]>("/assignment/course-data", signal)
    const regionReq = getJSON<{ country_code: Region }>("/assignment/country-code", signal)

    coursesReq
      .then((data) => {
        if (signal.aborted) return
        afterMinDelay(() => {
          setCourses(Array.isArray(data) ? data : [])
          setStatus("ready")
        })
      })
      .catch(() => {
        if (signal.aborted) return
        afterMinDelay(() => setStatus("error"))
      })

    regionReq
      .then((data) => {
        if (signal.aborted) return
        const code = data?.country_code === "US" ? "US" : "IN"
        setRegion(code)
        setRegionKnown(true)
      })
      .catch(() => {
        if (signal.aborted) return
        // Region unknown -> fall back to INR (the platform's home currency, per the
        // TagMango `mangoId`) and tell the user, rather than blanking or guessing silently.
        setRegion("IN")
        setRegionKnown(false)
      })
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    load(controller.signal)
    return () => controller.abort()
  }, [load])

  const retryAll = () => {
    const controller = new AbortController()
    load(controller.signal)
  }

  const retryRegion = () => {
    const controller = new AbortController()
    getJSON<{ country_code: Region }>("/assignment/country-code", controller.signal)
      .then((data) => {
        setRegion(data?.country_code === "US" ? "US" : "IN")
        setRegionKnown(true)
      })
      .catch(() => setRegionKnown(false))
  }

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    let list = courses
    if (q) {
      list = list.filter(
        (c) =>
          c.courseName.toLowerCase().includes(q) ||
          c.description.toLowerCase().includes(q) ||
          c.mainCategory.toLowerCase().includes(q)
      )
    }
    if (sort !== "default") {
      const dir = sort === "price-asc" ? 1 : -1
      list = [...list].sort((a, b) => (priceValue(a, region) - priceValue(b, region)) * dir)
    }
    return list
  }, [courses, query, sort, region])

  return (
    <section style={{ ...S.section, ...style }}>
      <StyleInjector />
      <div style={S.inner}>
        <header style={S.header}>
          <div>
            <span style={{ ...S.eyebrow, color: accentColor }}>Catalog</span>
            <h2 style={S.title}>{sectionTitle}</h2>
          </div>
          {status === "ready" && courses.length > 0 && (
            <Controls
              query={query}
              onQuery={setQuery}
              sort={sort}
              onSort={setSort}
              accentColor={accentColor}
            />
          )}
        </header>

        {!regionKnown && status !== "error" && (
          <RegionNotice accentColor={accentColor} onRetry={retryRegion} />
        )}

        <div ref={gridWrapRef}>
          {status === "loading" && <SkeletonGrid columns={columns} />}

          {status === "error" && <ErrorState accentColor={accentColor} onRetry={retryAll} />}

          {status === "ready" && courses.length === 0 && (
            <EmptyState
              title="No courses available yet"
              body="The catalog is empty right now. Check back soon."
            />
          )}

          {status === "ready" && courses.length > 0 && visible.length === 0 && (
            <EmptyState
              title={`No courses match "${query.trim()}"`}
              body="Try a different keyword or clear the search."
            />
          )}

          {status === "ready" && visible.length > 0 && (
            <motion.div
              style={{ ...S.grid, gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
              initial="hidden"
              animate="show"
              variants={{ show: { transition: { staggerChildren: 0.06 } } }}
            >
              <AnimatePresence>
                {visible.map((course) => (
                  <CourseCard
                    key={course.courseCode}
                    course={course}
                    region={region}
                    accentColor={accentColor}
                  />
                ))}
              </AnimatePresence>
            </motion.div>
          )}
        </div>
      </div>
    </section>
  )
}

// --- sub-components -----------------------------------------------------------

function CourseCard(props: { course: Course; region: Region; accentColor: string }) {
  const { course, region, accentColor } = props
  return (
    <motion.article
      layout
      variants={{
        hidden: { opacity: 0, y: 16 },
        show: { opacity: 1, y: 0 },
      }}
      transition={{ type: "spring", stiffness: 120, damping: 18 }}
      whileHover={{ y: -4 }}
      style={S.card}
    >
      <div style={S.cardTopRow}>
        <span style={S.category}>{course.mainCategory}</span>
        {course.refundable && (
          <span style={{ ...S.badge, color: accentColor, borderColor: hexA(accentColor, 0.35) }}>
            Refundable
          </span>
        )}
      </div>

      <h3 style={S.courseName}>{course.courseName}</h3>
      <p className="sp-clamp-2" style={S.desc}>
        {course.description}
      </p>

      <div style={S.cardFooter}>
        <div style={S.priceWrap}>
          <span style={{ ...S.price, color: accentColor }}>{formatPrice(course, region)}</span>
          <span style={S.courseType}>{course.courseType}</span>
        </div>
      </div>
    </motion.article>
  )
}

function Controls(props: {
  query: string
  onQuery: (v: string) => void
  sort: SortMode
  onSort: (v: SortMode) => void
  accentColor: string
}) {
  const { query, onQuery, sort, onSort, accentColor } = props
  return (
    <div style={S.controls}>
      <div style={S.searchWrap}>
        <SearchIcon />
        <input
          style={S.search}
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          placeholder="Search courses"
          aria-label="Search courses"
        />
      </div>
      <select
        style={{ ...S.select, borderColor: query ? hexA(accentColor, 0.3) : "rgba(255,255,255,0.1)" }}
        value={sort}
        onChange={(e) => onSort(e.target.value as SortMode)}
        aria-label="Sort courses"
      >
        <option value="default">Sort: Featured</option>
        <option value="price-asc">Price: Low to High</option>
        <option value="price-desc">Price: High to Low</option>
      </select>
    </div>
  )
}

function SkeletonGrid({ columns }: { columns: number }) {
  return (
    <div style={{ ...S.grid, gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
      {Array.from({ length: columns * 2 }).map((_, i) => (
        <div key={i} style={S.skeletonCard}>
          <div className="sp-shimmer" style={{ ...S.skelLine, width: "40%" }} />
          <div className="sp-shimmer" style={{ ...S.skelLine, width: "80%", height: 20 }} />
          <div className="sp-shimmer" style={{ ...S.skelLine, width: "100%" }} />
          <div className="sp-shimmer" style={{ ...S.skelLine, width: "60%" }} />
          <div className="sp-shimmer" style={{ ...S.skelLine, width: "30%", marginTop: "auto" }} />
        </div>
      ))}
    </div>
  )
}

function ErrorState({ accentColor, onRetry }: { accentColor: string; onRetry: () => void }) {
  return (
    <div style={S.stateBox}>
      <div style={S.stateGlyph}>
        <WarnIcon />
      </div>
      <h3 style={S.stateTitle}>We couldn't load the courses</h3>
      <p style={S.stateBody}>
        The catalog didn't respond. This can happen intermittently — give it another go.
      </p>
      <button
        style={{ ...S.retryBtn, background: accentColor }}
        onClick={onRetry}
        onMouseDown={(e) => (e.currentTarget.style.transform = "scale(0.97)")}
        onMouseUp={(e) => (e.currentTarget.style.transform = "scale(1)")}
        onMouseLeave={(e) => (e.currentTarget.style.transform = "scale(1)")}
      >
        Retry
      </button>
    </div>
  )
}

function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <div style={S.stateBox}>
      <div style={S.stateGlyph}>
        <SearchIcon />
      </div>
      <h3 style={S.stateTitle}>{title}</h3>
      <p style={S.stateBody}>{body}</p>
    </div>
  )
}

function RegionNotice({ accentColor, onRetry }: { accentColor: string; onRetry: () => void }) {
  return (
    <div style={{ ...S.notice, borderColor: hexA(accentColor, 0.25) }}>
      <span style={S.noticeText}>
        Showing <strong>India pricing</strong> — we couldn't detect your region.
      </span>
      <button style={{ ...S.noticeBtn, color: accentColor }} onClick={onRetry}>
        Retry region
      </button>
    </div>
  )
}

// --- tiny inline SVG icons (no icon dependency for portability) --------------

function SearchIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" strokeLinecap="round" />
    </svg>
  )
}

function WarnIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 9v4" strokeLinecap="round" />
      <path d="M12 17h.01" strokeLinecap="round" />
      <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" strokeLinejoin="round" />
    </svg>
  )
}

// Keyframes, line-clamp and fonts injected once so the component is fully
// self-contained in Framer (no global stylesheet required there).
function StyleInjector() {
  return (
    <style
      dangerouslySetInnerHTML={{
        __html: `
@import url("https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap");
.sp-clamp-2 {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.sp-shimmer {
  background: linear-gradient(90deg, rgba(255,255,255,0.04) 25%, rgba(255,255,255,0.10) 37%, rgba(255,255,255,0.04) 63%);
  background-size: 400% 100%;
  animation: sp-shimmer 1.4s ease infinite;
}
@keyframes sp-shimmer { 0% { background-position: 100% 0 } 100% { background-position: 0 0 } }
`,
      }}
    />
  )
}

// --- color helper -------------------------------------------------------------

// Accepts #RGB / #RRGGBB (property-control colors) and returns an rgba() string.
function hexA(color: string, alpha: number): string {
  const m = color.trim().replace("#", "")
  if (m.length === 3 || m.length === 6) {
    const full = m.length === 3 ? m.split("").map((c) => c + c).join("") : m
    const r = parseInt(full.slice(0, 2), 16)
    const g = parseInt(full.slice(2, 4), 16)
    const b = parseInt(full.slice(4, 6), 16)
    if (![r, g, b].some(Number.isNaN)) return `rgba(${r},${g},${b},${alpha})`
  }
  return color
}

// --- styles -------------------------------------------------------------------

const S: Record<string, React.CSSProperties> = {
  section: {
    position: "relative",
    width: "100%",
    background: "#0a0a0b",
    color: "#f4f4f5",
    padding: "96px 24px",
    fontFamily: '"Manrope", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  },
  inner: { maxWidth: 1200, margin: "0 auto" },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-end",
    gap: 24,
    flexWrap: "wrap",
    marginBottom: 40,
  },
  eyebrow: {
    fontSize: 13,
    fontWeight: 600,
    letterSpacing: "0.14em",
    textTransform: "uppercase",
  },
  title: {
    fontFamily: '"Space Grotesk", sans-serif',
    fontSize: 40,
    lineHeight: 1.05,
    fontWeight: 600,
    letterSpacing: "-0.02em",
    margin: "10px 0 0",
  },
  controls: { display: "flex", gap: 12, flexWrap: "wrap" },
  searchWrap: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    padding: "0 14px",
    height: 44,
    borderRadius: 12,
    background: "rgba(255,255,255,0.03)",
    border: "1px solid rgba(255,255,255,0.1)",
    color: "#a1a1aa",
  },
  search: {
    background: "transparent",
    border: "none",
    outline: "none",
    color: "#f4f4f5",
    fontSize: 14,
    width: 180,
    fontFamily: "inherit",
  },
  select: {
    height: 44,
    padding: "0 14px",
    borderRadius: 12,
    background: "rgba(255,255,255,0.03)",
    border: "1px solid rgba(255,255,255,0.1)",
    color: "#f4f4f5",
    fontSize: 14,
    fontFamily: "inherit",
    cursor: "pointer",
    appearance: "none",
  },
  notice: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 16,
    flexWrap: "wrap",
    padding: "12px 16px",
    borderRadius: 12,
    background: "rgba(255,255,255,0.03)",
    border: "1px solid rgba(255,255,255,0.12)",
    marginBottom: 24,
  },
  noticeText: { fontSize: 14, color: "#d4d4d8" },
  noticeBtn: {
    background: "transparent",
    border: "none",
    fontWeight: 600,
    fontSize: 14,
    cursor: "pointer",
    fontFamily: "inherit",
  },
  grid: { display: "grid", gap: 20 },
  card: {
    display: "flex",
    flexDirection: "column",
    minHeight: 240,
    padding: 24,
    borderRadius: 20,
    background: "rgba(255,255,255,0.03)",
    border: "1px solid rgba(255,255,255,0.08)",
    boxShadow: "inset 0 1px 0 rgba(255,255,255,0.06), 0 20px 40px -24px rgba(0,0,0,0.6)",
  },
  cardTopRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 16,
  },
  category: {
    fontSize: 12,
    fontWeight: 600,
    letterSpacing: "0.06em",
    textTransform: "uppercase",
    color: "#a1a1aa",
  },
  badge: {
    fontSize: 11,
    fontWeight: 600,
    padding: "4px 9px",
    borderRadius: 999,
    border: "1px solid",
    background: "rgba(255,255,255,0.02)",
    whiteSpace: "nowrap",
  },
  courseName: {
    fontFamily: '"Space Grotesk", sans-serif',
    fontSize: 20,
    fontWeight: 600,
    letterSpacing: "-0.01em",
    margin: "0 0 10px",
  },
  desc: { fontSize: 14, lineHeight: 1.6, color: "#a1a1aa", margin: 0 },
  cardFooter: { marginTop: "auto", paddingTop: 20 },
  priceWrap: { display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 12 },
  price: {
    fontFamily: '"Space Grotesk", sans-serif',
    fontSize: 22,
    fontWeight: 700,
    fontVariantNumeric: "tabular-nums",
  },
  courseType: { fontSize: 12, fontWeight: 500, color: "#71717a" },
  skeletonCard: {
    display: "flex",
    flexDirection: "column",
    gap: 14,
    minHeight: 240,
    padding: 24,
    borderRadius: 20,
    background: "rgba(255,255,255,0.02)",
    border: "1px solid rgba(255,255,255,0.06)",
  },
  skelLine: { height: 12, borderRadius: 6, width: "100%" },
  stateBox: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    textAlign: "center",
    gap: 12,
    padding: "72px 24px",
    borderRadius: 20,
    background: "rgba(255,255,255,0.02)",
    border: "1px solid rgba(255,255,255,0.06)",
  },
  stateGlyph: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: 48,
    height: 48,
    borderRadius: 14,
    background: "rgba(255,255,255,0.04)",
    color: "#a1a1aa",
    marginBottom: 4,
  },
  stateTitle: { fontFamily: '"Space Grotesk", sans-serif', fontSize: 20, fontWeight: 600, margin: 0 },
  stateBody: { fontSize: 14, color: "#a1a1aa", margin: 0, maxWidth: 420, lineHeight: 1.6 },
  retryBtn: {
    marginTop: 8,
    padding: "11px 26px",
    borderRadius: 12,
    border: "none",
    color: "#0a0a0b",
    fontWeight: 700,
    fontSize: 14,
    cursor: "pointer",
    fontFamily: "inherit",
    transition: "transform 0.12s ease",
  },
}

// The two controls a designer would actually reach for: the heading copy and the
// brand accent used across badges, prices, and the retry button.
addPropertyControls(CoursesSection, {
  sectionTitle: {
    type: ControlType.String,
    title: "Heading",
    defaultValue: "Courses built to ship, not to sit in a tab",
    displayTextArea: true,
  },
  accentColor: {
    type: ControlType.Color,
    title: "Accent",
    defaultValue: "#E6B450",
  },
})
