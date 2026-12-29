//Written with the help of Claude. Reviewed by Daryna Halytska
import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"
import GlobPet, { useGlobMood } from "./GlobPet.tsx"
import PomodoroPlayer from "./PomodoroPlayer.tsx"
import TaskList from "./TaskList.tsx"
import { useGlobUI, setGlobUI } from "./GlobOverrides.tsx"
import { useGame, levelProgress, stageOf, setTaskDone, streakOf, weekTasks, exportBackup, importBackup } from "./game.ts"
import { CardDecor, HatLayer } from "./ShopArt.tsx"
import { RewardLayer, QuestsCard, ShopScreen, AchievementsShelf, SceneLayer, SCENE_CSS, cardBackground, Leaves, LeafIcon } from "./GameUI.tsx"

const TASKS_KEY = "glob:tasks"
const TASKS_EVENT = "glob:tasks-changed"
const MOOD_KEY = "glob:mood"
const MOOD_EVENT = "glob:mood-changed"
const THEME_KEY = "glob:theme"
const FOCUS_KEY = "glob:focus-log"
const FOCUS_EVENT = "glob:focus-log-changed"

type Tab = "home" | "tasks" | "shop" | "stats"
type ThemeMode = "system" | "light" | "dark"
type FS = "compact" | "opening" | "full" | "closing"
type TaskItem = {
    id: string
    title: string
    description: string
    category: string
    deadline: string | null
    done: boolean
    createdAt: string
}
type FocusEntry = { at: number; min: number }

const DISPLAY = '"Unbounded", "Onest", system-ui, sans-serif'
const EASE = "cubic-bezier(0.22, 1, 0.36, 1)"
const SPRING = "cubic-bezier(0.34, 1.45, 0.55, 1)"
const useIso = typeof window !== "undefined" ? useLayoutEffect : useEffect

function readJSON<T>(key: string, fallback: T): T {
    if (typeof window === "undefined") return fallback
    try {
        const raw = window.localStorage.getItem(key)
        return raw ? (JSON.parse(raw) as T) : fallback
    } catch {
        return fallback
    }
}

function writeJSON(key: string, value: unknown) {
    if (typeof window === "undefined") return
    try {
        window.localStorage.setItem(key, JSON.stringify(value))
    } catch {}
}

if (typeof window !== "undefined" && !(window as any).__globFocusBound) {
    ;(window as any).__globFocusBound = true
    window.addEventListener("glob:event", (e: Event) => {
        const d = (e as CustomEvent).detail
        if (!d || d.type !== "focusComplete") return
        const log = readJSON<FocusEntry[]>(FOCUS_KEY, [])
        log.push({ at: Date.now(), min: (window as any).__globFocusMin || 25 })
        writeJSON(FOCUS_KEY, log.slice(-600))
        window.dispatchEvent(new CustomEvent(FOCUS_EVENT))
    })
}

function useStored<T>(key: string, fallback: T, events: string[]): T {
    const [value, setValue] = useState<T>(fallback)
    useEffect(() => {
        const load = () => setValue(readJSON<T>(key, fallback))
        load()
        const onStorage = (e: StorageEvent) => {
            if (e.key === key) load()
        }
        events.forEach((ev) => window.addEventListener(ev, load))
        window.addEventListener("storage", onStorage)
        return () => {
            events.forEach((ev) => window.removeEventListener(ev, load))
            window.removeEventListener("storage", onStorage)
        }
    }, [])
    return value
}

function useCountUp(target: number, run: number) {
    const [v, setV] = useState(target)
    useEffect(() => {
        if (typeof window === "undefined") return
        const reduce = window.matchMedia?.(
            "(prefers-reduced-motion: reduce)"
        ).matches
        if (reduce) {
            setV(target)
            return
        }
        let raf = 0
        const start = performance.now()
        const tick = (t: number) => {
            const p = Math.min(1, (t - start) / 800)
            const eased = 1 - Math.pow(1 - p, 3)
            setV(Math.round(target * eased))
            if (p < 1) raf = requestAnimationFrame(tick)
        }
        raf = requestAnimationFrame(tick)
        return () => cancelAnimationFrame(raf)
    }, [target, run])
    return v
}

function plural(n: number, forms: [string, string, string]) {
    const a = Math.abs(n) % 100
    const b = a % 10
    if (a > 10 && a < 20) return forms[2]
    if (b > 1 && b < 5) return forms[1]
    if (b === 1) return forms[0]
    return forms[2]
}

const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`

const LIGHT = {
    bg: "#F0FDE3",
    surface: "#FFFFFF",
    surface2: "#EEF5E1",
    text: "#1A1E1F",
    muted: "rgba(26, 30, 31, 0.55)",
    line: "rgba(26, 30, 31, 0.08)",
    accent: "#B3CB5E",
    accentInk: "#1A1E1F",
    pet: "linear-gradient(160deg, #FBFFF3 0%, #E2F3BF 100%)",
    shadow: "0 1px 2px rgba(40, 60, 20, 0.06), 0 10px 30px rgba(40, 60, 20, 0.08)",
    bar: "rgba(255, 255, 255, 0.78)",
    barLine: "rgba(26, 30, 31, 0.06)",
}

const DARK = {
    bg: "#0D100C",
    surface: "#171B15",
    surface2: "#22281E",
    text: "#EEF3E2",
    muted: "rgba(238, 243, 226, 0.55)",
    line: "rgba(238, 243, 226, 0.09)",
    accent: "#C3DD6C",
    accentInk: "#11140F",
    pet: "linear-gradient(160deg, #262F1E 0%, #141911 100%)",
    shadow: "0 1px 2px rgba(0, 0, 0, 0.4), 0 12px 32px rgba(0, 0, 0, 0.45)",
    bar: "rgba(26, 31, 23, 0.78)",
    barLine: "rgba(238, 243, 226, 0.08)",
}

const moodShare = { sad: 25, neutral: 60, happy: 100 }
const moodWord = { sad: "сумує", neutral: "спокійний", happy: "радіє" }

const Icon = {
    home: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 10.5 12 3l9 7.5" />
            <path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5" />
        </svg>
    ),
    tasks: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
            <path d="m8 12 2.6 2.6L16 9.2" />
        </svg>
    ),
    stats: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 20V12M12 20V5M19 20v-5" />
        </svg>
    ),
    shop: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8Z" />
            <path d="M9 8V6.5a3 3 0 0 1 6 0V8" />
        </svg>
    ),
    plus: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
            <path d="M12 5v14M5 12h14" />
        </svg>
    ),
    sun: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <circle cx="12" cy="12" r="4.2" />
            <path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4" />
        </svg>
    ),
    moon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
        </svg>
    ),
    auto: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <circle cx="12" cy="12" r="8.5" />
            <path d="M12 3.5a8.5 8.5 0 0 1 0 17Z" fill="currentColor" />
        </svg>
    ),
    down: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="m6 9 6 6 6-6" />
        </svg>
    ),
    expand: (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7" />
        </svg>
    ),
    flame: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M12 2.5c.6 3.2-1.3 5-2.8 6.6C7.7 10.7 6.5 12.3 6.5 15a5.5 5.5 0 0 0 11 0c0-2.4-1-4-2.2-5.2-.2 1.5-.9 2.6-2 3.1.6-3.6-.3-7.6-1.3-10.4Z" />
        </svg>
    ),
    arrow: (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
    ),
    check: (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="m5 12.5 4.5 4.5L19 7.5" />
        </svg>
    ),
}

/**
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 390
 * @framerIntrinsicHeight 844
 */
export default function GlobMobile(props) {
    const {
        petDefaultFile,
        petReactHappyFile,
        petIdleHappyFile,
        petReactSadFile,
        petIdleSadFile,
        petZoom = 1.22,
        petOffsetY = -4,
        video,
        poster,
        endSound,
        ambience,
        artwork,
        focusMinutes = 25,
        breakMinutes = 5,
        dailyGoal = 4,
        emptyImage,
        categories = ["Робота", "Навчання", "Практика", "Особисте"],
        fontFamily = '"Onest", Manrope, system-ui, sans-serif',
        tabBarLift = 56,
        previewTab = "home",
        previewTheme = "system",
        style,
    } = props
    const onCanvas = RenderTarget.current() !== RenderTarget.preview

    // ---------- theme ----------
    const [mode, setMode] = useState<ThemeMode>("system")
    const [sysDark, setSysDark] = useState(false)
    useEffect(() => {
        setMode(readJSON<ThemeMode>(THEME_KEY, "system"))
        const mq = window.matchMedia?.("(prefers-color-scheme: dark)")
        if (!mq) return
        setSysDark(mq.matches)
        const onChange = (e: MediaQueryListEvent) => setSysDark(e.matches)
        mq.addEventListener?.("change", onChange)
        return () => mq.removeEventListener?.("change", onChange)
    }, [])
    const effMode: ThemeMode = onCanvas && previewTheme !== "system" ? previewTheme : mode
    const dark = effMode === "dark" || (effMode === "system" && sysDark)
    const c = dark ? DARK : LIGHT
    useEffect(() => {
        if (typeof document === "undefined") return
        document.documentElement.style.background = c.bg
        document.body.style.background = c.bg
        document.documentElement.style.colorScheme = dark ? "dark" : "light"
        let meta = document.querySelector('meta[name="theme-color"]')
        if (!meta) {
            meta = document.createElement("meta")
            meta.setAttribute("name", "theme-color")
            document.head.appendChild(meta)
        }
        meta.setAttribute("content", c.bg)
    }, [dark])
    const cycleTheme = () => {
        const next: ThemeMode =
            mode === "system" ? "light" : mode === "light" ? "dark" : "system"
        setMode(next)
        writeJSON(THEME_KEY, next)
    }
    const themeLabel =
        mode === "system" ? "Тема: як у системі" : mode === "light" ? "Тема: світла" : "Тема: темна"

    // ---------- data ----------
    const tasks = useStored<TaskItem[]>(TASKS_KEY, [], [TASKS_EVENT])
    const focusLog = useStored<FocusEntry[]>(FOCUS_KEY, [], [FOCUS_EVENT])
    const { mood } = useGlobMood(5)
    const ui = useGlobUI()
    const game = useGame()
    const lp = levelProgress(game.xp)
    const stage = stageOf(lp.level)
    const gStreak = streakOf(game)
    const importRef = useRef<HTMLInputElement>(null)
    useEffect(() => {
        ;(window as any).__globFocusMin = focusMinutes
    }, [focusMinutes])

    const [now, setNow] = useState<Date | null>(null)
    useEffect(() => {
        setNow(new Date())
        const id = setInterval(() => setNow(new Date()), 60000)
        return () => clearInterval(id)
    }, [])

    // ---------- tabs ----------
    const [tabState, setTab] = useState<Tab>("home")
    const tab: Tab = onCanvas ? previewTab : tabState
    const [statsRun, setStatsRun] = useState(0)
    const panelRefs = {
        home: useRef<HTMLDivElement>(null),
        tasks: useRef<HTMLDivElement>(null),
        stats: useRef<HTMLDivElement>(null),
        shop: useRef<HTMLDivElement>(null),
    }
    const firstTab = useRef(true)
    useEffect(() => {
        if (firstTab.current) {
            firstTab.current = false
            return
        }
        if (tab === "stats") setStatsRun((n) => n + 1)
        const panel = panelRefs[tab].current
        if (!panel || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)
            return
        window.scrollTo({ top: 0, behavior: "instant" as any })
        panel.animate(
            [
                { opacity: 0, transform: "translateY(10px)" },
                { opacity: 1, transform: "translateY(0)" },
            ],
            { duration: 320, easing: EASE }
        )
        panel.querySelectorAll<HTMLElement>("[data-stagger]").forEach((el, i) => {
            el.animate(
                [
                    { opacity: 0, transform: "translateY(16px) scale(0.985)" },
                    { opacity: 1, transform: "translateY(0) scale(1)" },
                ],
                { duration: 520, delay: 40 + i * 60, easing: EASE, fill: "backwards" }
            )
        })
    }, [tab])

    // ---------- timer fullscreen ----------
    const slotRef = useRef<HTMLDivElement>(null)
    const boxRef = useRef<HTMLDivElement>(null)
    const [fs, setFs] = useState<FS>("compact")
    const fsRef = useRef<FS>("compact")
    fsRef.current = fs
    const [rect, setRect] = useState({ top: 0, left: 0, width: 0, height: 0 })
    const [slotW, setSlotW] = useState(170)
    const [vp, setVp] = useState({ w: 390, h: 844 })
    const [timerStatus, setTimerStatus] = useState("ready")
    const prevStatus = useRef("ready")
    const ringAnim = useRef<Animation | null>(null)

    useEffect(() => {
        const el = slotRef.current
        if (!el || typeof ResizeObserver === "undefined") return
        const ro = new ResizeObserver(([e]) => setSlotW(Math.min(e.contentRect.width, e.contentRect.height)))
        ro.observe(el)
        const onResize = () => setVp({ w: window.innerWidth, h: window.innerHeight })
        onResize()
        window.addEventListener("resize", onResize)
        return () => {
            ro.disconnect()
            window.removeEventListener("resize", onResize)
        }
    }, [])

    const compactRing = Math.round(Math.max(84, slotW * 0.66))
    const fullRing = Math.round(Math.min(vp.w * 0.68, 300))
    const big = fs === "opening" || fs === "full" || fs === "closing"
    const ringSize = big ? fullRing : compactRing

    const measure = () => {
        const r = slotRef.current?.getBoundingClientRect()
        if (r) setRect({ top: r.top, left: r.left, width: r.width, height: r.height })
        setVp({ w: window.innerWidth, h: window.innerHeight })
    }

    const openFull = () => {
        if (fsRef.current !== "compact") return
        measure()
        setFs("opening")
    }
    const closeFull = () => {
        if (fsRef.current !== "full") return
        measure()
        setFs("closing")
    }

    useIso(() => {
        const ring = boxRef.current?.querySelector<HTMLElement>(".glob-ring")
        const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
        if (fs === "opening") {
            ringAnim.current?.cancel()
            if (ring && !reduce) {
                const s = compactRing / fullRing
                ringAnim.current = ring.animate(
                    [
                        { transform: `translate(-50%, -50%) scale(${s})` },
                        { transform: "translate(-50%, -50%) scale(1)" },
                    ],
                    { duration: 640, easing: EASE }
                )
            }
            document.body.style.overflow = "hidden"
            const id = requestAnimationFrame(() =>
                requestAnimationFrame(() => setFs("full"))
            )
            return () => cancelAnimationFrame(id)
        }
        if (fs === "closing") {
            ringAnim.current?.cancel()
            if (ring && !reduce) {
                const s = compactRing / fullRing
                ringAnim.current = ring.animate(
                    [
                        { transform: "translate(-50%, -50%) scale(1)" },
                        { transform: `translate(-50%, -50%) scale(${s})` },
                    ],
                    { duration: 560, easing: EASE, fill: "forwards" }
                )
            }
            const t = window.setTimeout(() => setFs("compact"), reduce ? 0 : 580)
            return () => window.clearTimeout(t)
        }
        if (fs === "compact") {
            ringAnim.current?.cancel()
            ringAnim.current = null
            document.body.style.overflow = ""
        }
    }, [fs])

    const onStatusChange = (status: string) => {
        setTimerStatus(status)
        const prev = prevStatus.current
        prevStatus.current = status
        if (status === "ready" && prev !== "ready") {
            window.setTimeout(() => {
                if (prevStatus.current === "ready") closeFull()
            }, 1600)
        }
    }

    let boxStyle: React.CSSProperties
    const tr = `top .62s ${EASE}, left .62s ${EASE}, width .62s ${EASE}, height .62s ${EASE}, border-radius .62s ${EASE}`
    if (fs === "compact") {
        boxStyle = { position: "absolute", inset: 0, borderRadius: 28 }
    } else if (fs === "full") {
        boxStyle = {
            position: "fixed",
            top: 0,
            left: 0,
            width: vp.w,
            height: vp.h,
            borderRadius: 0,
            zIndex: 1200,
            transition: tr,
        }
    } else {
        boxStyle = {
            position: "fixed",
            top: rect.top,
            left: rect.left,
            width: rect.width,
            height: rect.height,
            borderRadius: 28,
            zIndex: 1200,
            transition: fs === "closing" ? tr : "none",
        }
    }

    // ---------- tasks helpers ----------
    const active = tasks.filter((t) => !t.done)
    const doneCount = tasks.length - active.length
    const pct = tasks.length ? Math.round((doneCount / tasks.length) * 100) : 0
    const [leaving, setLeaving] = useState<string | null>(null)

    const toggleTask = (id: string) => {
        const t = readJSON<TaskItem[]>(TASKS_KEY, []).find((x) => x.id === id)
        if (t) setTaskDone(id, !t.done)
    }

    const completeFromHome = (id: string) => {
        if (leaving) return
        setLeaving(id)
        window.setTimeout(() => {
            toggleTask(id)
            setLeaving(null)
        }, 420)
    }

    const openForm = () => setGlobUI({ modalOpen: true })

    // ---------- stats ----------
    const today = now ?? new Date(0)
    const byDay = new Map<string, { count: number; min: number }>()
    focusLog.forEach((e) => {
        const k = dayKey(new Date(e.at))
        const cur = byDay.get(k) ?? { count: 0, min: 0 }
        cur.count += 1
        cur.min += e.min || 0
        byDay.set(k, cur)
    })
    const todayStat = byDay.get(dayKey(today)) ?? { count: 0, min: 0 }
    const week = Array.from({ length: 7 }, (_, i) => {
        const d = new Date(today)
        d.setDate(d.getDate() - (6 - i))
        const s = byDay.get(dayKey(d)) ?? { count: 0, min: 0 }
        return {
            label: d.toLocaleDateString("uk-UA", { weekday: "short" }).replace(".", ""),
            min: s.min,
            isToday: i === 6,
        }
    })
    const weekMin = week.reduce((a, b) => a + b.min, 0)
    const weekMax = Math.max(1, ...week.map((w) => w.min))
    let streak = 0
    {
        const d = new Date(today)
        if (!byDay.has(dayKey(d))) d.setDate(d.getDate() - 1)
        while (byDay.has(dayKey(d))) {
            streak++
            d.setDate(d.getDate() - 1)
        }
    }
    const todayMinAnim = useCountUp(todayStat.min, statsRun)
    const pctAnim = useCountUp(pct, statsRun)
    const streakAnim = useCountUp(gStreak, statsRun)
    const [grow, setGrow] = useState(false)
    useEffect(() => {
        if (tab !== "stats") {
            setGrow(false)
            return
        }
        const id = requestAnimationFrame(() => requestAnimationFrame(() => setGrow(true)))
        return () => cancelAnimationFrame(id)
    }, [tab, statsRun])

    const hour = today.getHours()
    const greeting =
        hour < 5 ? "Доброї ночі" : hour < 12 ? "Доброго ранку" : hour < 18 ? "Доброго дня" : "Доброго вечора"
    const dateText = now
        ? (() => {
              const t = now.toLocaleDateString("uk-UA", { weekday: "long", day: "numeric", month: "long" })
              return t.charAt(0).toUpperCase() + t.slice(1)
          })()
        : ""

    // ---------- styles ----------
    const card: React.CSSProperties = {
        background: c.surface,
        borderRadius: 28,
        boxShadow: c.shadow,
        transition: "background .5s ease, box-shadow .5s ease, color .5s ease",
    }
    const h1: React.CSSProperties = {
        margin: 0,
        fontSize: 28,
        lineHeight: 1.15,
        fontWeight: 700, fontFamily: DISPLAY,
        letterSpacing: "-0.02em",
    }
    const roundBtn: React.CSSProperties = {
        width: 46,
        height: 46,
        borderRadius: 23,
        border: "none",
        display: "grid",
        placeItems: "center",
        cursor: "pointer",
        flexShrink: 0,
        fontFamily: "inherit",
    }
    const filters: { key: "all" | "active" | "done"; label: string; n: number }[] = [
        { key: "all", label: "Усі", n: tasks.length },
        { key: "active", label: "Активні", n: active.length },
        { key: "done", label: "Виконані", n: doneCount },
    ]
    const filterIndex = Math.max(0, filters.findIndex((f) => f.key === ui.filter))
    const tabs: { key: Tab; label: string; icon: JSX.Element }[] = [
        { key: "home", label: "Головна", icon: Icon.home },
        { key: "tasks", label: "Задачі", icon: Icon.tasks },
        { key: "shop", label: "Магазин", icon: Icon.shop },
        { key: "stats", label: "Прогрес", icon: Icon.stats },
    ]
    const tabIndex = tabs.findIndex((t) => t.key === tab)

    return (
        <div
            className={`gm-root${dark ? " gm-dark" : ""}`}
            style={{
                ...style,
                position: "relative",
                width: "100%",
                minHeight: "100dvh",
                boxSizing: "border-box",
                padding:
                    `max(env(safe-area-inset-top), 18px) 16px calc(env(safe-area-inset-bottom) + ${112 + tabBarLift}px)`,
                background: c.bg,
                color: c.text,
                fontFamily,
                transition: "background .5s ease, color .5s ease",
                WebkitTapHighlightColor: "transparent",
            }}
        >
            <style>{`@import url("https://fonts.googleapis.com/css2?family=Onest:wght@400;500;600;700&family=Unbounded:wght@500;600;700&display=swap");`}</style>
            <style>{`
                .gm-root h1, .gm-root h2, .gm-root .glob-empty h3 { font-family: ${DISPLAY}; font-weight: 700 !important; letter-spacing: -0.01em; }
                .gm-timer .glob-ring > div > span:first-child { font-weight: 700 !important; letter-spacing: -0.01em; }
                @keyframes gm-in { from { opacity: 0; transform: translateY(18px) scale(.985); } }
                @keyframes gm-fade { from { opacity: 0; } }
                @keyframes gm-icon { from { opacity: 0; transform: rotate(-120deg) scale(.4); } }
                @keyframes gm-float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-4px); } }
                @keyframes gm-pulse { 0% { box-shadow: 0 0 0 0 rgba(179,203,94,.55); } 100% { box-shadow: 0 0 0 12px rgba(179,203,94,0); } }
                ${SCENE_CSS}
                .gm-noscroll::-webkit-scrollbar { display: none; }
                @keyframes gm-wig { 0%,100% { transform: rotate(0); } 25% { transform: rotate(-12deg) scale(1.1); } 75% { transform: rotate(12deg) scale(1.1); } }
                .gm-wiggle { display: inline-block; animation: gm-wig 1.2s ease-in-out infinite; }
                .gm-item { animation: gm-in .6s ${EASE} backwards; }
                .gm-press { transition: transform .35s ${SPRING}, background .3s ease, color .3s ease, opacity .3s ease; }
                .gm-press:active { transform: scale(.95); }
                .gm-plus:active { transform: scale(.9) rotate(90deg); }
                .gm-tabbtn:active .gm-tabicon { transform: scale(.85); }
                .gm-tabicon { transition: transform .35s ${SPRING}; display: grid; place-items: center; }
                .gm-row { transition: opacity .4s ease, transform .4s ${EASE}, max-height .4s ${EASE}, margin .4s ${EASE}; }
                .gm-row.is-leaving { opacity: 0; transform: translateX(24px); }
                .gm-check { transition: background .25s ease, border-color .25s ease, transform .35s ${SPRING}; }
                .gm-row.is-leaving .gm-check { transform: scale(1.15); }
                .gm-live { animation: gm-pulse 1.6s ease-out infinite; }
                .gm-timer .glob-btn, .gm-timer .glob-mute { transition: opacity .3s ease; }
                .gm-timer:has([role="alertdialog"]) .gm-corner { display: none !important; }
                .gm-root .glob-empty { border-radius: 28px !important; }
                .gm-dark .glob-empty { background: rgba(255,255,255,.04) !important; color: ${DARK.text} !important; }
                .gm-dark .glob-empty-btn { background: ${DARK.accent} !important; color: ${DARK.accentInk} !important; }
                .glob-atf input, .glob-atf textarea, .glob-atf .glob-field { font-size: 16px !important; }
                @media (prefers-reduced-motion: reduce) {
                    .gm-root *, .gm-root { animation: none !important; transition: none !important; }
                }
            `}</style>

            {/* ===================== HOME ===================== */}
            <div ref={panelRefs.home} style={{ display: tab === "home" ? "block" : "none" }}>
                <header
                    className="gm-item"
                    data-stagger
                    style={{
                        display: "flex",
                        alignItems: "flex-start",
                        justifyContent: "space-between",
                        gap: 12,
                        marginBottom: 20,
                    }}
                >
                    <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 13, fontWeight: 600, color: c.muted, marginBottom: 4 }}>
                            {dateText}
                        </div>
                        <h1 style={{ ...h1, fontSize: 30, letterSpacing: "0.02em" }}>GLOB</h1>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <button
                        type="button"
                        className="gm-press"
                        onClick={() => setTab("shop")}
                        aria-label={`Листочків: ${game.leaves}. Відкрити магазин`}
                        style={{ height: 46, padding: "0 14px", borderRadius: 23, border: "none", background: c.surface, color: c.text, boxShadow: c.shadow, fontFamily: "inherit", fontSize: 15, fontWeight: 800, cursor: "pointer", display: "flex", alignItems: "center" }}
                    >
                        <Leaves n={game.leaves} size={18} />
                    </button>
                    <button
                        type="button"
                        className="gm-press"
                        onClick={cycleTheme}
                        aria-label={`${themeLabel}. Змінити`}
                        title={themeLabel}
                        style={{ ...roundBtn, background: c.surface, color: c.text, boxShadow: c.shadow }}
                    >
                        <span key={mode} style={{ display: "grid", animation: `gm-icon .5s ${SPRING}` }}>
                            {mode === "system" ? Icon.auto : mode === "light" ? Icon.sun : Icon.moon}
                        </span>
                    </button>
                    </div>
                </header>

                <div style={{ display: "flex", flexDirection: "column", gap: 14, marginBottom: 14 }}>
                    {/* pet hero */}
                    <div
                        className="gm-item gm-press"
                        data-stagger
                        style={{
                            ...card,
                            background: cardBackground(game.equipped.card, dark, c.pet),
                            position: "relative",
                            height: 252,
                            overflow: "hidden",
                            display: "flex",
                            animationDelay: "60ms",
                        }}
                    >
                        <CardDecor id={game.equipped.card} dark={dark} />
                        <div
                            aria-hidden="true"
                            style={{
                                position: "absolute",
                                left: "26%",
                                top: "58%",
                                width: 220,
                                height: 220,
                                transform: "translate(-50%, -50%)",
                                borderRadius: "50%",
                                background: `radial-gradient(circle, ${dark ? "rgba(142,108,240,.35)" : "rgba(142,108,240,.22)"} 0%, transparent 65%)`,
                                pointerEvents: "none",
                            }}
                        />
                        <div
                            aria-hidden="true"
                            style={{
                                position: "absolute",
                                left: "26%",
                                bottom: 18,
                                width: 120,
                                height: 16,
                                transform: "translateX(-50%)",
                                borderRadius: "50%",
                                background: dark ? "rgba(0,0,0,.35)" : "rgba(60,80,20,.12)",
                                filter: "blur(4px)",
                                pointerEvents: "none",
                            }}
                        />
                        <div style={{ position: "relative", width: "54%", height: "calc(100% - 22px)", marginTop: 22, flexShrink: 0, animation: "gm-float 4.5s ease-in-out infinite" }}>
                            <GlobPet
                                overlay={<HatLayer hat={game.equipped.hat} />}
                                defaultFile={petDefaultFile}
                                reactHappyFile={petReactHappyFile}
                                idleHappyFile={petIdleHappyFile}
                                reactSadFile={petReactSadFile}
                                idleSadFile={petIdleSadFile}
                                zoom={petZoom}
                                offsetY={petOffsetY}
                                calmMinutes={5}
                                bounce
                                style={{ width: "100%", height: "100%" }}
                            />
                        </div>
                        <div
                            style={{
                                position: "relative",
                                flex: 1,
                                minWidth: 0,
                                padding: "22px 20px 20px 0",
                                display: "flex",
                                flexDirection: "column",
                                justifyContent: "space-between",
                            }}
                        >
                            <div>
                                <div style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "4px 10px", borderRadius: 99, background: dark ? "rgba(255,255,255,.08)" : "rgba(255,255,255,.85)", fontSize: 11, fontWeight: 800, marginBottom: 6 }}>
                                    <span style={{ width: 8, height: 8, borderRadius: 8, background: stage.color }} />
                                    Рів. {lp.level} · {stage.name}
                                </div>
                                <div style={{ fontSize: 26, fontWeight: 700, fontFamily: DISPLAY, letterSpacing: "-0.01em", lineHeight: 1.1 }}>Глоб</div>
                                <div key={mood} style={{ fontSize: 12, fontWeight: 600, color: c.muted, marginTop: 2, animation: `gm-fade .4s ease` }}>
                                    {moodWord[mood].charAt(0).toUpperCase() + moodWord[mood].slice(1)}
                                </div>
                            </div>
                            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                                {[
                                    { label: "Досвід", value: `${lp.into}/${lp.need}`, pct: lp.pct, bg: "linear-gradient(90deg, #8E6CF0, #C3DD6C)" },
                                    { label: "⚡ Енергія", value: `${Math.round(game.energy)}%`, pct: game.energy, bg: "linear-gradient(90deg, #FFB547, #FFD54A)" },
                                    { label: "♥ Радість", value: `${Math.round(game.joy)}%`, pct: game.joy, bg: "linear-gradient(90deg, #FF7EB6, #FF9A8A)" },
                                ].map((b) => (
                                    <div key={b.label} role="meter" aria-label={b.label} aria-valuenow={Math.round(b.pct)} aria-valuemin={0} aria-valuemax={100}>
                                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, fontWeight: 700, color: c.muted, marginBottom: 4 }}>
                                            <span>{b.label}</span>
                                            <span style={{ fontVariantNumeric: "tabular-nums" }}>{b.value}</span>
                                        </div>
                                        <div style={{ height: 8, borderRadius: 8, background: dark ? "rgba(255,255,255,.08)" : "rgba(255,255,255,.85)", overflow: "hidden" }}>
                                            <div style={{ height: "100%", width: `${b.pct}%`, borderRadius: 8, background: b.bg, transition: `width .9s ${EASE}` }} />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                    {/* timer square */}
                    <div
                        ref={slotRef}
                        className="gm-item"
                        data-stagger
                        style={{ position: "relative", aspectRatio: "16 / 10", animationDelay: "120ms" }}
                    >
                        {fs !== "compact" && (
                            <div
                                aria-hidden="true"
                                style={{
                                    position: "fixed",
                                    inset: 0,
                                    zIndex: 1199,
                                    background: "rgba(0,0,0,.55)",
                                    opacity: fs === "full" ? 1 : 0,
                                    transition: "opacity .5s ease",
                                    pointerEvents: "none",
                                }}
                            />
                        )}
                        <div
                            ref={boxRef}
                            className={`gm-timer${fs === "compact" ? " is-compact" : ""}`}
                            style={{
                                ...boxStyle,
                                overflow: "hidden",
                                background: "#1E2321",
                                boxShadow: fs === "compact" ? c.shadow : "none",
                                paddingBottom: fs === "full" ? "env(safe-area-inset-bottom)" : 0,
                                boxSizing: "border-box",
                            }}
                        >
                            {game.equipped.scene !== "scene:rain" && <SceneLayer scene={game.equipped.scene} />}
                            <div style={{ position: "relative", width: "100%", height: "100%" }}>
                                <PomodoroPlayer
                                    video={game.equipped.scene === "scene:rain" ? video : undefined}
                                    poster={game.equipped.scene === "scene:rain" ? poster : undefined}
                                    rootBackground={game.equipped.scene === "scene:rain" ? undefined : "transparent"}
                                    ambience={game.equipped.scene === "scene:rain" ? ambience : undefined}
                                    artwork={artwork}
                                    compact={fs === "compact"}
                                    endSound={endSound}
                                    focusMinutes={focusMinutes}
                                    breakMinutes={breakMinutes}
                                    videoInBreak
                                    ringSize={ringSize}
                                    radius={0}
                                    shadow="none"
                                    cardColor="#F2FAE4"
                                    endLabel="Завершити"
                                    skipLabel="Пропустити перерву"
                                    onStatusChange={onStatusChange}
                                    style={{ width: "100%", height: "100%" }}
                                />
                            </div>

                            {fs === "compact" && (
                                <>
                                    <div
                                        className="gm-corner"
                                        style={{
                                            position: "absolute",
                                            top: 10,
                                            left: 10,
                                            display: "flex",
                                            alignItems: "center",
                                            gap: 6,
                                            padding: "5px 10px",
                                            borderRadius: 99,
                                            background: "rgba(0,0,0,.45)",
                                            backdropFilter: "blur(8px)",
                                            WebkitBackdropFilter: "blur(8px)",
                                            color: "#fff",
                                            fontSize: 11,
                                            fontWeight: 700,
                                            pointerEvents: "none",
                                            animation: "gm-fade .4s ease",
                                        }}
                                    >
                                        <span
                                            className={timerStatus === "running" ? "gm-live" : undefined}
                                            style={{
                                                width: 7,
                                                height: 7,
                                                borderRadius: 7,
                                                background: timerStatus === "running" ? "#B3CB5E" : "rgba(255,255,255,.6)",
                                            }}
                                        />
                                        {timerStatus === "running" ? "Іде" : timerStatus === "paused" ? "Пауза" : `${focusMinutes} хв`}
                                    </div>
                                    <button
                                        type="button"
                                        className="gm-press gm-corner"
                                        aria-label="Відкрити таймер на весь екран"
                                        onClick={openFull}
                                        style={{
                                            position: "absolute",
                                            top: 8,
                                            right: 8,
                                            width: 32,
                                            height: 32,
                                            borderRadius: 16,
                                            border: "none",
                                            display: "grid",
                                            placeItems: "center",
                                            background: "rgba(0,0,0,.45)",
                                            backdropFilter: "blur(8px)",
                                            WebkitBackdropFilter: "blur(8px)",
                                            color: "#fff",
                                            cursor: "pointer",
                                            animation: "gm-fade .4s ease",
                                        }}
                                    >
                                        {Icon.expand}
                                    </button>
                                </>
                            )}

                            {fs === "full" && (
                                <div
                                    style={{
                                        position: "absolute",
                                        top: "max(env(safe-area-inset-top), 16px)",
                                        left: 16,
                                        right: 16,
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "space-between",
                                        animation: `gm-fade .5s ease .25s backwards`,
                                    }}
                                >
                                    <button
                                        type="button"
                                        className="gm-press"
                                        onClick={closeFull}
                                        aria-label="Згорнути таймер"
                                        style={{
                                            ...roundBtn,
                                            background: "rgba(255,255,255,.16)",
                                            backdropFilter: "blur(14px)",
                                            WebkitBackdropFilter: "blur(14px)",
                                            color: "#fff",
                                        }}
                                    >
                                        {Icon.down}
                                    </button>
                                    <div
                                        style={{
                                            padding: "8px 14px",
                                            borderRadius: 99,
                                            background: "rgba(255,255,255,.16)",
                                            backdropFilter: "blur(14px)",
                                            WebkitBackdropFilter: "blur(14px)",
                                            color: "#fff",
                                            fontSize: 13,
                                            fontWeight: 700,
                                        }}
                                    >
                                        Фокус-сесія
                                    </div>
                                    <div style={{ width: 46 }} />
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                <div style={{ marginBottom: 14 }}>
                    <QuestsCard game={game} c={c} card={card} />
                </div>

                {/* today card */}
                <section
                    className="gm-item"
                    data-stagger
                    style={{ ...card, padding: 18, animationDelay: "180ms" }}
                >
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
                        <h2 style={{ margin: 0, fontSize: 19, fontWeight: 700, fontFamily: DISPLAY }}>Сьогодні</h2>
                        <button
                            type="button"
                            className="gm-press"
                            onClick={() => setTab("tasks")}
                            style={{
                                display: "flex",
                                alignItems: "center",
                                gap: 6,
                                border: "none",
                                background: c.surface2,
                                color: c.text,
                                padding: "8px 12px",
                                borderRadius: 99,
                                fontFamily: "inherit",
                                fontSize: 13,
                                fontWeight: 700,
                                cursor: "pointer",
                            }}
                        >
                            Усі {Icon.arrow}
                        </button>
                    </div>

                    {tasks.length > 0 && (
                        <>
                            <div style={{ fontSize: 13, fontWeight: 600, color: c.muted, marginBottom: 8 }}>
                                {doneCount} з {tasks.length} виконано
                            </div>
                            <div style={{ height: 8, borderRadius: 8, background: c.surface2, overflow: "hidden", marginBottom: 14 }}>
                                <div style={{ height: "100%", width: `${pct}%`, background: c.accent, borderRadius: 8, transition: `width .9s ${EASE}` }} />
                            </div>
                        </>
                    )}

                    {active.length > 0 ? (
                        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                            {active.slice(0, 3).map((t) => (
                                <div
                                    key={t.id}
                                    className={`gm-row${leaving === t.id ? " is-leaving" : ""}`}
                                    style={{
                                        display: "flex",
                                        alignItems: "center",
                                        gap: 12,
                                        padding: "12px 12px",
                                        borderRadius: 18,
                                        background: c.surface2,
                                    }}
                                >
                                    <button
                                        type="button"
                                        className="gm-check"
                                        onClick={() => completeFromHome(t.id)}
                                        aria-label={`Позначити «${t.title}» виконаним`}
                                        style={{
                                            width: 28,
                                            height: 28,
                                            flexShrink: 0,
                                            borderRadius: 14,
                                            border: `2px solid ${leaving === t.id ? c.accent : c.muted}`,
                                            background: leaving === t.id ? c.accent : "transparent",
                                            color: c.accentInk,
                                            display: "grid",
                                            placeItems: "center",
                                            cursor: "pointer",
                                            padding: 0,
                                        }}
                                    >
                                        {leaving === t.id && Icon.check}
                                    </button>
                                    <div style={{ minWidth: 0, flex: 1 }}>
                                        <div style={{ fontSize: 15, fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                                            {t.title}
                                        </div>
                                        {t.category && (
                                            <div style={{ fontSize: 12, fontWeight: 600, color: c.muted, marginTop: 2 }}>{t.category}</div>
                                        )}
                                    </div>
                                </div>
                            ))}
                            {active.length > 3 && (
                                <div style={{ fontSize: 13, fontWeight: 600, color: c.muted, textAlign: "center", paddingTop: 4 }}>
                                    і ще {active.length - 3}
                                </div>
                            )}
                        </div>
                    ) : (
                        <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "6px 0 2px" }}>
                            <div style={{ flex: 1, fontSize: 14, lineHeight: 1.45, color: c.muted }}>
                                {tasks.length ? "Усе виконано! Глоб пишається тобою." : "Поки жодного завдання. Додай перше, і Глоб допоможе зосередитись."}
                            </div>
                            <button
                                type="button"
                                className="gm-press gm-plus"
                                onClick={openForm}
                                aria-label="Додати завдання"
                                style={{ ...roundBtn, background: c.accent, color: c.accentInk }}
                            >
                                {Icon.plus}
                            </button>
                        </div>
                    )}
                </section>
            </div>

            {/* ===================== TASKS ===================== */}
            <div ref={panelRefs.tasks} style={{ display: tab === "tasks" ? "block" : "none" }}>
                <header
                    data-stagger
                    style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 18 }}
                >
                    <div>
                        <div style={{ fontSize: 13, fontWeight: 600, color: c.muted, marginBottom: 4 }}>
                            {active.length} {plural(active.length, ["активне", "активні", "активних"])}
                        </div>
                        <h1 style={h1}>Задачі</h1>
                    </div>
                    <button
                        type="button"
                        className="gm-press gm-plus"
                        onClick={openForm}
                        aria-label="Додати завдання"
                        style={{ ...roundBtn, width: 52, height: 52, borderRadius: 26, background: c.accent, color: c.accentInk, boxShadow: c.shadow }}
                    >
                        {Icon.plus}
                    </button>
                </header>

                <div
                    data-stagger
                    role="tablist"
                    aria-label="Фільтр завдань"
                    style={{
                        position: "relative",
                        display: "grid",
                        gridTemplateColumns: "repeat(3, 1fr)",
                        padding: 4,
                        borderRadius: 99,
                        background: c.surface,
                        boxShadow: c.shadow,
                        marginBottom: 16,
                        transition: "background .5s ease",
                    }}
                >
                    <div
                        aria-hidden="true"
                        style={{
                            position: "absolute",
                            top: 4,
                            bottom: 4,
                            left: 4,
                            width: "calc((100% - 8px) / 3)",
                            borderRadius: 99,
                            background: c.text,
                            transform: `translateX(${filterIndex * 100}%)`,
                            transition: `transform .5s ${SPRING}, background .5s ease`,
                        }}
                    />
                    {filters.map((f) => {
                        const on = ui.filter === f.key
                        return (
                            <button
                                key={f.key}
                                type="button"
                                role="tab"
                                aria-selected={on}
                                className="gm-press"
                                onClick={() => setGlobUI({ filter: f.key })}
                                style={{
                                    position: "relative",
                                    zIndex: 1,
                                    height: 42,
                                    border: "none",
                                    background: "transparent",
                                    color: on ? c.bg : c.muted,
                                    fontFamily: "inherit",
                                    fontSize: 14,
                                    fontWeight: 700,
                                    cursor: "pointer",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    gap: 6,
                                }}
                            >
                                {f.label}
                                <span style={{ fontSize: 11, opacity: 0.7, fontVariantNumeric: "tabular-nums" }}>{f.n}</span>
                            </button>
                        )
                    })}
                </div>

                <div data-stagger>
                    <TaskList
                        columns={1}
                        columnGap={0}
                        rowGap={12}
                        accent="#B3C95A"
                        textColor="#1A1E1F"
                        fontFamily={fontFamily}
                        moodStep={10}
                        confirmDelete
                        emptyText="Додайте перше завдання. Глоб чекає, щоб допомогти вам зосередитись."
                        emptyImage={emptyImage}
                        categories={categories}
                        style={{ width: "100%" }}
                    />
                </div>
            </div>

            {/* ===================== STATS ===================== */}
            <div ref={panelRefs.stats} style={{ display: tab === "stats" ? "block" : "none" }}>
                <header data-stagger style={{ marginBottom: 18 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: c.muted, marginBottom: 4 }}>Рівень {lp.level} · {stage.name} · {game.xp} XP</div>
                    <h1 style={h1}>Прогрес</h1>
                </header>

                <div
                    data-stagger
                    style={{
                        position: "relative",
                        overflow: "hidden",
                        borderRadius: 28,
                        padding: 20,
                        marginBottom: 12,
                        color: "#fff",
                        background: "linear-gradient(135deg, #8E6CF0 0%, #5A3CC8 100%)",
                        boxShadow: "0 14px 36px rgba(90, 60, 200, 0.35)",
                    }}
                >
                    <div aria-hidden="true" style={{ position: "absolute", right: -40, top: -50, width: 180, height: 180, borderRadius: 180, background: "rgba(255,255,255,.14)", filter: "blur(2px)", animation: "gm-float 6s ease-in-out infinite" }} />
                    <div aria-hidden="true" style={{ position: "absolute", right: 30, bottom: -60, width: 120, height: 120, borderRadius: 120, background: "rgba(195,221,108,.35)", filter: "blur(18px)" }} />
                    <div style={{ position: "relative" }}>
                        <div style={{ fontSize: 13, fontWeight: 700, opacity: 0.85 }}>Фокус сьогодні</div>
                        <div style={{ fontSize: 46, fontWeight: 700, fontFamily: DISPLAY, letterSpacing: "-0.03em", fontVariantNumeric: "tabular-nums", margin: "4px 0 10px" }}>
                            {todayMinAnim}
                            <span style={{ fontSize: 20, fontWeight: 700, opacity: 0.85 }}> хв</span>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                            <div style={{ display: "flex", gap: 6 }}>
                                {Array.from({ length: dailyGoal }, (_, i) => (
                                    <span
                                        key={i}
                                        style={{
                                            width: 12,
                                            height: 12,
                                            borderRadius: 12,
                                            background: i < todayStat.count ? "#C3DD6C" : "rgba(255,255,255,.25)",
                                            transition: `background .4s ease ${i * 80}ms`,
                                        }}
                                    />
                                ))}
                            </div>
                            <span style={{ fontSize: 13, fontWeight: 600, opacity: 0.9 }}>
                                {todayStat.count} {plural(todayStat.count, ["сесія", "сесії", "сесій"])} · ціль {dailyGoal}
                            </span>
                        </div>
                    </div>
                </div>

                <div data-stagger style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
                    <div style={{ ...card, padding: 16 }}>
                        <div style={{ width: 36, height: 36, borderRadius: 12, display: "grid", placeItems: "center", background: dark ? "rgba(255,138,76,.16)" : "#FFE9DC", color: "#FF7A3D", marginBottom: 12 }}>
                            {Icon.flame}
                        </div>
                        <div style={{ fontSize: 30, fontWeight: 700, fontFamily: DISPLAY, fontVariantNumeric: "tabular-nums", lineHeight: 1 }}>{streakAnim}</div>
                        <div style={{ fontSize: 13, fontWeight: 600, color: c.muted, marginTop: 4 }}>
                            {plural(gStreak, ["день", "дні", "днів"])} поспіль
                            {game.freezes > 0 && (
                                <span style={{ display: "flex", alignItems: "center", gap: 4, marginTop: 4 }}>
                                    <LeafIcon size={12} /> оберегів: {game.freezes}
                                </span>
                            )}
                        </div>
                    </div>
                    <div style={{ ...card, padding: 16, display: "flex", flexDirection: "column", alignItems: "flex-start" }}>
                        <svg width="56" height="56" viewBox="0 0 56 56" style={{ marginBottom: 8, transform: "rotate(-90deg)" }} aria-hidden="true">
                            <circle cx="28" cy="28" r="23" fill="none" stroke={c.surface2} strokeWidth="7" />
                            <circle
                                cx="28"
                                cy="28"
                                r="23"
                                fill="none"
                                stroke={c.accent}
                                strokeWidth="7"
                                strokeLinecap="round"
                                strokeDasharray={2 * Math.PI * 23}
                                strokeDashoffset={2 * Math.PI * 23 * (1 - (grow ? pct : 0) / 100)}
                                style={{ transition: `stroke-dashoffset 1s ${EASE}` }}
                            />
                        </svg>
                        <div style={{ fontSize: 22, fontWeight: 700, fontFamily: DISPLAY, fontVariantNumeric: "tabular-nums", lineHeight: 1 }}>{pctAnim}%</div>
                        <div style={{ fontSize: 13, fontWeight: 600, color: c.muted, marginTop: 4 }}>
                            задач виконано
                        </div>
                    </div>
                </div>

                <div data-stagger style={{ ...card, padding: 18, marginBottom: 12 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 14 }}>
                        <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, fontFamily: DISPLAY }}>Цей тиждень</h2>
                        <span style={{ fontSize: 13, fontWeight: 700, color: c.muted, fontVariantNumeric: "tabular-nums" }}>{weekMin} хв</span>
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 8, alignItems: "end", height: 132 }}>
                        {week.map((d, i) => (
                            <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6, height: "100%" }}>
                                <div style={{ flex: 1, width: "100%", borderRadius: 12, background: c.surface2, display: "flex", alignItems: "flex-end", overflow: "hidden" }}>
                                    <div
                                        style={{
                                            width: "100%",
                                            height: grow ? `${Math.max(d.min ? 10 : 0, (d.min / weekMax) * 100)}%` : "0%",
                                            borderRadius: 12,
                                            background: d.isToday ? c.accent : dark ? "rgba(195,221,108,.45)" : "rgba(179,203,94,.5)",
                                            transition: `height .9s ${EASE} ${i * 60}ms`,
                                        }}
                                    />
                                </div>
                                <span style={{ fontSize: 11, fontWeight: 700, color: d.isToday ? c.text : c.muted }}>{d.label}</span>
                            </div>
                        ))}
                    </div>
                </div>

                <div data-stagger style={{ ...card, padding: 18 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 10 }}>
                        <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, fontFamily: DISPLAY }}>Настрій Глоба</h2>
                        <span style={{ fontSize: 13, fontWeight: 700, color: c.muted }}>{moodWord[mood]}</span>
                    </div>
                    <div style={{ height: 10, borderRadius: 10, background: c.surface2, overflow: "hidden" }}>
                        <div style={{ height: "100%", width: grow ? `${moodShare[mood]}%` : "0%", borderRadius: 10, background: "linear-gradient(90deg, #8E6CF0, #C3DD6C)", transition: `width 1s ${EASE}` }} />
                    </div>
                    <div style={{ fontSize: 13, color: c.muted, marginTop: 10, lineHeight: 1.45 }}>
                        Виконуй задачі й завершуй фокус-сесії, щоб Глоб радів.
                    </div>
                </div>

                <div style={{ height: 12 }} />
                <AchievementsShelf game={game} c={c} card={card} />

                <div data-stagger style={{ ...card, padding: 18 }}>
                    <h2 style={{ margin: "0 0 6px", fontSize: 17, fontWeight: 700, fontFamily: DISPLAY }}>Резервна копія</h2>
                    <div style={{ fontSize: 13, color: c.muted, lineHeight: 1.45, marginBottom: 12 }}>
                        Задачі й прогрес Глоба живуть лише на цьому пристрої. Збережи файл, щоб нічого не втратити або перенести на інший телефон.
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                        <button type="button" className="gm-press" onClick={exportBackup} style={{ height: 44, borderRadius: 22, border: "none", background: c.text, color: c.bg, fontFamily: "inherit", fontSize: 14, fontWeight: 700, cursor: "pointer" }}>
                            Зберегти файл
                        </button>
                        <button type="button" className="gm-press" onClick={() => importRef.current?.click()} style={{ height: 44, borderRadius: 22, border: "none", background: c.surface2, color: c.text, fontFamily: "inherit", fontSize: 14, fontWeight: 700, cursor: "pointer" }}>
                            Відновити
                        </button>
                    </div>
                    <input
                        ref={importRef}
                        type="file"
                        accept="application/json,.json"
                        style={{ display: "none" }}
                        onChange={async (e) => {
                            const file = e.target.files?.[0]
                            if (!file) return
                            if (!window.confirm("Замінити поточні дані даними з файлу?")) return
                            try {
                                await importBackup(file)
                            } catch (err: any) {
                                window.alert(err?.message || "Не вдалося прочитати файл")
                            }
                        }}
                    />
                </div>
            </div>

            {/* ===================== SHOP ===================== */}
            <div ref={panelRefs.shop} style={{ display: tab === "shop" ? "block" : "none" }}>
                <header data-stagger style={{ marginBottom: 18 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: c.muted, marginBottom: 4 }}>Витрачай листочки на Глоба</div>
                    <h1 style={h1}>Магазин</h1>
                </header>
                <ShopScreen game={game} c={c} dark={dark} card={card} />
            </div>

            <RewardLayer c={c} dark={dark} />

            <div
                aria-hidden="true"
                style={{
                    position: "fixed",
                    left: 0,
                    right: 0,
                    bottom: 0,
                    height: `calc(env(safe-area-inset-bottom) + ${110 + tabBarLift}px)`,
                    background: `linear-gradient(to top, ${c.bg} 0%, ${c.bg} 38%, ${dark ? "rgba(13,16,12,0)" : "rgba(240,253,227,0)"} 100%)`,
                    pointerEvents: "none",
                    zIndex: 899,
                    opacity: fs === "compact" ? 1 : 0,
                    transition: "opacity .4s ease",
                }}
            />
            {/* ===================== TAB BAR ===================== */}
            <nav
                aria-label="Розділи"
                style={{
                    position: "fixed",
                    left: 16,
                    right: 16,
                    bottom: `calc(env(safe-area-inset-bottom) + ${12 + tabBarLift}px)`,
                    maxWidth: 420,
                    margin: "0 auto",
                    height: 66,
                    padding: 6,
                    boxSizing: "border-box",
                    display: "grid",
                    gridTemplateColumns: "repeat(4, 1fr)",
                    borderRadius: 33,
                    background: c.bar,
                    border: `1px solid ${c.barLine}`,
                    backdropFilter: "blur(20px) saturate(1.6)",
                    WebkitBackdropFilter: "blur(20px) saturate(1.6)",
                    boxShadow: dark ? "0 12px 36px rgba(0,0,0,.5)" : "0 12px 36px rgba(40,60,20,.16)",
                    zIndex: 900,
                    transform: fs === "compact" ? "translateY(0)" : "translateY(160%)",
                    opacity: fs === "compact" ? 1 : 0,
                    transition: `transform .55s ${EASE}, opacity .4s ease, background .5s ease`,
                    animation: `gm-in .7s ${EASE} .25s backwards`,
                }}
            >
                <div
                    aria-hidden="true"
                    style={{
                        position: "absolute",
                        top: 6,
                        bottom: 6,
                        left: 6,
                        width: "calc((100% - 12px) / 4)",
                        borderRadius: 27,
                        background: c.accent,
                        transform: `translateX(${tabIndex * 100}%)`,
                        transition: `transform .55s ${SPRING}, background .5s ease`,
                    }}
                />
                {tabs.map((t) => {
                    const on = tab === t.key
                    return (
                        <button
                            key={t.key}
                            type="button"
                            className="gm-tabbtn"
                            aria-current={on ? "page" : undefined}
                            onClick={() => setTab(t.key)}
                            style={{
                                position: "relative",
                                zIndex: 1,
                                border: "none",
                                background: "transparent",
                                color: on ? c.accentInk : c.muted,
                                display: "flex",
                                flexDirection: "column",
                                alignItems: "center",
                                justifyContent: "center",
                                gap: 2,
                                fontFamily: "inherit",
                                fontSize: 11,
                                fontWeight: 700,
                                cursor: "pointer",
                                transition: "color .3s ease",
                            }}
                        >
                            <span className="gm-tabicon">{t.icon}</span>
                            {t.label}
                        </button>
                    )
                })}
            </nav>
        </div>
    )
}

addPropertyControls(GlobMobile, {
    petDefaultFile: { type: ControlType.File, title: "Глоб: default", allowedFileTypes: ["json", "lottie"] },
    petReactHappyFile: { type: ControlType.File, title: "Глоб: react happy", allowedFileTypes: ["json", "lottie"] },
    petIdleHappyFile: { type: ControlType.File, title: "Глоб: idle happy", allowedFileTypes: ["json", "lottie"] },
    petReactSadFile: { type: ControlType.File, title: "Глоб: react sad", allowedFileTypes: ["json", "lottie"] },
    petIdleSadFile: { type: ControlType.File, title: "Глоб: idle sad", allowedFileTypes: ["json", "lottie"] },
    petZoom: { type: ControlType.Number, title: "Глоб: масштаб", defaultValue: 1.12, min: 0.5, max: 3, step: 0.05 },
    petOffsetY: { type: ControlType.Number, title: "Глоб: зсув, %", defaultValue: 3, min: -50, max: 50, step: 1 },
    video: { type: ControlType.File, title: "Відео таймера", allowedFileTypes: ["mp4", "webm", "mov"] },
    poster: { type: ControlType.ResponsiveImage, title: "Обкладинка" },
    endSound: { type: ControlType.File, title: "Звук кінця", allowedFileTypes: ["mp3", "wav", "ogg", "m4a"] },
    focusMinutes: { type: ControlType.Number, title: "Фокус, хв", defaultValue: 25, min: 0.1, max: 90, step: 0.1 },
    breakMinutes: { type: ControlType.Number, title: "Перерва, хв", defaultValue: 5, min: 0.1, max: 30, step: 0.1 },
    dailyGoal: { type: ControlType.Number, title: "Ціль сесій/день", defaultValue: 4, min: 1, max: 12, step: 1, displayStepper: true },
    emptyImage: { type: ControlType.ResponsiveImage, title: "Картинка (порожньо)" },
    categories: {
        type: ControlType.Array,
        title: "Категорії",
        control: { type: ControlType.String },
        defaultValue: ["Робота", "Навчання", "Практика", "Особисте"],
    },
    fontFamily: { type: ControlType.String, title: "Шрифт", defaultValue: '"Onest", Manrope, system-ui, sans-serif' },
    tabBarLift: { type: ControlType.Number, title: "Підйом таб-бару", defaultValue: 56, min: 0, max: 120, step: 2, description: "Місце під значок Made in Framer. На платному плані можна поставити 0." },
    previewTab: { type: ControlType.Enum, title: "Превʼю: вкладка", options: ["home", "tasks", "stats"], optionTitles: ["Головна", "Задачі", "Статистика"], defaultValue: "home", description: "Лише для полотна Framer" },
    previewTheme: { type: ControlType.Enum, title: "Превʼю: тема", options: ["system", "light", "dark"], optionTitles: ["Система", "Світла", "Темна"], defaultValue: "system" },
})
