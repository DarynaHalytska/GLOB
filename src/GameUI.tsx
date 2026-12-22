// Ігровий інтерфейс GLOB: нагороди, шапки, квести, магазин, досягнення, сцени таймера.
import { useEffect, useId, useMemo, useRef, useState } from "react"
import {
    ACHIEVEMENTS,
    REWARD_EVENT,
    SHOP,
    buy,
    claimChest,
    claimQuest,
    equip,
    questProgress,
    questsFor,
    type GameState,
    type Reward,
    type ShopItem,
} from "./game.ts"

export const EASE = "cubic-bezier(0.22, 1, 0.36, 1)"
export const SPRING = "cubic-bezier(0.34, 1.45, 0.55, 1)"
const DISPLAY = '"Unbounded", "Onest", system-ui, sans-serif'

export type Pal = {
    bg: string
    surface: string
    surface2: string
    text: string
    muted: string
    line: string
    accent: string
    accentInk: string
    shadow: string
}

// ---------- icons ----------
export function LeafIcon({ size = 16 }: { size?: number }) {
    const gid = "lf" + useId().replace(/:/g, "")
    return (
        <svg width={size} height={size * 0.8} viewBox="0 0 100 80" aria-hidden="true" style={{ flexShrink: 0 }}>
            <defs>
                <linearGradient id={gid} x1="0" y1="1" x2="1" y2="0">
                    <stop offset="0" stopColor="#6FA032" />
                    <stop offset=".6" stopColor="#B3CB5E" />
                    <stop offset="1" stopColor="#E4F6A0" />
                </linearGradient>
            </defs>
            <path d="M4 74 C 8 30, 48 4, 96 6 C 92 50, 56 80, 4 74 Z" fill={`url(#${gid})`} />
            <path d="M14 66 C 40 50, 60 32, 82 16" stroke="#F3FFD0" strokeOpacity=".8" strokeWidth="5" fill="none" strokeLinecap="round" />
        </svg>
    )
}

export function Leaves({ n, size = 15 }: { n: number; size?: number }) {
    return (
        <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontVariantNumeric: "tabular-nums" }}>
            <LeafIcon size={size} />
            {n}
        </span>
    )
}

// ---------- hats ----------
export const HATS: Record<string, { svg: JSX.Element; w: number; dx: number; dy: number; rot: number }> = {
    "hat:beanie": {
        w: 0.56,
        dx: 62,
        dy: 46,
        rot: 16,
        svg: (
            <svg viewBox="0 0 100 74" width="100%" height="100%">
                <defs>
                    <linearGradient id="hb" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" stopColor="#FF8E6E" />
                        <stop offset="1" stopColor="#E2553A" />
                    </linearGradient>
                </defs>
                <path d="M10 60 Q 10 16 50 14 Q 90 16 90 60 Z" fill="url(#hb)" />
                {[22, 36, 50, 64, 78].map((x) => (
                    <path key={x} d={`M ${x} 22 Q ${x + 2} 40 ${x} 58`} stroke="#C94A30" strokeOpacity=".35" strokeWidth="3" fill="none" />
                ))}
                <rect x="6" y="54" width="88" height="16" rx="8" fill="#C94A30" />
                <circle cx="50" cy="10" r="10" fill="#FFE2D6" />
                <circle cx="46" cy="7" r="3.5" fill="#fff" opacity=".8" />
            </svg>
        ),
    },
    "hat:bow": {
        w: 0.42,
        dx: 70,
        dy: 50,
        rot: 14,
        svg: (
            <svg viewBox="0 0 100 70" width="100%" height="100%">
                <path d="M50 38 C 30 10, 4 14, 8 38 C 4 62, 30 66, 50 38 Z" fill="#FF7EB6" />
                <path d="M50 38 C 70 10, 96 14, 92 38 C 96 62, 70 66, 50 38 Z" fill="#FF6AA8" />
                <path d="M20 28 C 24 22, 32 22, 38 28" stroke="#fff" strokeOpacity=".6" strokeWidth="4" fill="none" strokeLinecap="round" />
                <ellipse cx="50" cy="38" rx="11" ry="13" fill="#E84E90" />
            </svg>
        ),
    },
    "hat:party": {
        w: 0.4,
        dx: 64,
        dy: 50,
        rot: 18,
        svg: (
            <svg viewBox="0 0 100 110" width="100%" height="100%">
                <defs>
                    <clipPath id="pc">
                        <path d="M14 102 L 50 10 L 86 102 Z" />
                    </clipPath>
                </defs>
                <path d="M14 102 L 50 10 L 86 102 Z" fill="#7FD1FF" />
                <g clipPath="url(#pc)">
                    {[0, 1, 2, 3, 4].map((i) => (
                        <rect key={i} x="0" y={26 + i * 20} width="100" height="9" fill={["#FFD54A", "#FF7EB6", "#B3CB5E", "#8E6CF0", "#FFD54A"][i]} transform="rotate(-18 50 60)" />
                    ))}
                </g>
                <ellipse cx="50" cy="102" rx="38" ry="7" fill="#5FB7EA" />
                <circle cx="50" cy="10" r="9" fill="#FFD54A" />
            </svg>
        ),
    },
    "hat:crown": {
        w: 0.46,
        dx: 62,
        dy: 44,
        rot: 12,
        svg: (
            <svg viewBox="0 0 100 70" width="100%" height="100%">
                <defs>
                    <linearGradient id="cg" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" stopColor="#FFE27A" />
                        <stop offset="1" stopColor="#F2A500" />
                    </linearGradient>
                </defs>
                <path d="M10 64 L 8 22 L 30 40 L 50 10 L 70 40 L 92 22 L 90 64 Z" fill="url(#cg)" stroke="#D98E00" strokeWidth="3" strokeLinejoin="round" />
                <circle cx="8" cy="20" r="6" fill="#FFE27A" />
                <circle cx="50" cy="9" r="6" fill="#FFE27A" />
                <circle cx="92" cy="20" r="6" fill="#FFE27A" />
                <circle cx="30" cy="52" r="5" fill="#FF5A8A" />
                <circle cx="50" cy="50" r="6" fill="#7FD1FF" />
                <circle cx="70" cy="52" r="5" fill="#8E6CF0" />
            </svg>
        ),
    },
    "hat:wizard": {
        w: 0.66,
        dx: 54,
        dy: 50,
        rot: 12,
        svg: (
            <svg viewBox="0 0 100 100" width="100%" height="100%">
                <defs>
                    <linearGradient id="wg" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0" stopColor="#6A7BFF" />
                        <stop offset="1" stopColor="#3B2AA8" />
                    </linearGradient>
                </defs>
                <path d="M26 86 C 34 60, 44 30, 56 8 C 60 2, 70 4, 78 14 C 70 12, 64 16, 62 24 C 66 46, 70 66, 76 86 Z" fill="url(#wg)" />
                <ellipse cx="50" cy="88" rx="48" ry="10" fill="#2D2190" />
                <path d="M44 50 l2 5 5 1 -4 3 1 5 -4 -3 -4 3 1 -5 -4 -3 5 -1 Z" fill="#FFE27A" />
                <circle cx="60" cy="68" r="2.5" fill="#FFE27A" />
                <circle cx="38" cy="72" r="2" fill="#FFE27A" />
            </svg>
        ),
    },
}

// Розташування шапки в координатах анімації Глоба (512×512): верх голови й ширина.
const HEAD = { x: 265, y: 138, w: 253 }

export function HatOverlay({ hat, zoom, offsetY }: { hat: string | null; zoom: number; offsetY: number }) {
    const ref = useRef<HTMLDivElement>(null)
    const [box, setBox] = useState({ w: 0, h: 0 })
    useEffect(() => {
        const el = ref.current
        if (!el || typeof ResizeObserver === "undefined") return
        const ro = new ResizeObserver(([e]) => setBox({ w: e.contentRect.width, h: e.contentRect.height }))
        ro.observe(el)
        return () => ro.disconnect()
    }, [])
    const def = hat ? HATS[hat] : null
    let style: React.CSSProperties = { display: "none" }
    if (def && box.w) {
        const s = (Math.min(box.w, box.h) / 512) * zoom
        const px = (x: number) => box.w / 2 + s * (x - 256)
        const py = (y: number) => box.h / 2 + s * (y - 256) + (offsetY / 100) * box.h
        const w = HEAD.w * def.w * s
        const cx = px(HEAD.x + def.dx)
        const bottom = py(HEAD.y + def.dy)
        style = {
            position: "absolute",
            left: cx - w / 2,
            top: bottom - w * 0.74,
            width: w,
            height: w * 0.74,
            transform: `rotate(${def.rot}deg)`,
            transformOrigin: "50% 100%",
            filter: "drop-shadow(0 4px 6px rgba(30,20,60,.25))",
            animation: `gm-hat .6s ${SPRING}`,
        }
    }
    return (
        <div ref={ref} aria-hidden="true" style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
            {def && (
                <div key={hat} style={style}>
                    {def.svg}
                </div>
            )}
        </div>
    )
}

// ---------- pet card backgrounds ----------
export function cardBackground(id: string, dark: boolean, fallback: string) {
    const L: Record<string, string> = {
        "card:peach": "linear-gradient(160deg, #FFF6EF 0%, #FFD2BC 100%)",
        "card:mint": "linear-gradient(160deg, #F2FFF9 0%, #BDEBD6 100%)",
        "card:dusk": "linear-gradient(160deg, #FFE9F3 0%, #C9B8FF 100%)",
        "card:aurora": "linear-gradient(150deg, #DDFFF3 0%, #C9B8FF 55%, #A6DCFF 100%)",
    }
    const D: Record<string, string> = {
        "card:peach": "linear-gradient(160deg, #3A2A22 0%, #1E1511 100%)",
        "card:mint": "linear-gradient(160deg, #1B3329 0%, #0F1D17 100%)",
        "card:dusk": "linear-gradient(160deg, #35243F 0%, #1B1430 100%)",
        "card:aurora": "linear-gradient(150deg, #10332B 0%, #2A1F55 60%, #0F2B44 100%)",
    }
    return (dark ? D : L)[id] || fallback
}

// ---------- timer scenes ----------
const STARS = Array.from({ length: 46 }, (_, i) => {
    const r = (n: number) => ((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1
    return { x: r(1) * 100, y: r(2) * 100, s: 1 + r(3) * 2.2, d: r(4) * 4 }
})
export function SceneLayer({ scene }: { scene: string }) {
    if (scene === "scene:aurora")
        return (
            <div className="gm-scene" style={{ background: "linear-gradient(180deg, #071226 0%, #0B1F3A 60%, #10283A 100%)" }}>
                <div className="gm-blob" style={{ left: "-20%", top: "5%", width: "80%", height: "45%", background: "#2EF2B0", animationDuration: "11s" }} />
                <div className="gm-blob" style={{ right: "-25%", top: "15%", width: "85%", height: "40%", background: "#8E6CF0", animationDuration: "14s", animationDelay: "-4s" }} />
                <div className="gm-blob" style={{ left: "10%", top: "30%", width: "70%", height: "30%", background: "#3BC9FF", animationDuration: "17s", animationDelay: "-8s" }} />
                {STARS.slice(0, 24).map((s, i) => (
                    <span key={i} className="gm-star" style={{ left: `${s.x}%`, top: `${s.y * 0.6}%`, width: s.s, height: s.s, animationDelay: `${s.d}s` }} />
                ))}
            </div>
        )
    if (scene === "scene:stars")
        return (
            <div className="gm-scene" style={{ background: "radial-gradient(120% 90% at 50% 110%, #2A2C6B 0%, #12133A 55%, #06061A 100%)" }}>
                {STARS.map((s, i) => (
                    <span key={i} className="gm-star" style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.s, height: s.s, animationDelay: `${s.d}s` }} />
                ))}
                <div style={{ position: "absolute", right: "10%", top: "10%", width: 54, height: 54, borderRadius: 54, boxShadow: "-12px 8px 0 0 #EAF7B5", transform: "rotate(-20deg)", filter: "drop-shadow(0 0 14px rgba(234,247,181,.6))" }} />
            </div>
        )
    if (scene === "scene:sunset")
        return (
            <div className="gm-scene" style={{ background: "linear-gradient(180deg, #5A3CC8 0%, #FF5A8A 55%, #FFB36B 100%)" }}>
                <div className="gm-sun" />
                <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: "26%", background: "linear-gradient(180deg, rgba(60,20,90,.55), rgba(30,10,60,.85))" }} />
            </div>
        )
    if (scene === "scene:deep")
        return (
            <div className="gm-scene" style={{ background: "#0F1214" }}>
                <div className="gm-breath" />
            </div>
        )
    return null
}
export const SCENE_CSS = `
.gm-scene { position: absolute; inset: 0; overflow: hidden; }
.gm-blob { position: absolute; border-radius: 50%; filter: blur(46px); opacity: .55; animation: gm-drift 12s ease-in-out infinite alternate; }
@keyframes gm-drift { 0% { transform: translate(0,0) scale(1); } 100% { transform: translate(12%, 8%) scale(1.15); } }
.gm-star { position: absolute; border-radius: 50%; background: #fff; animation: gm-twinkle 3.2s ease-in-out infinite; }
@keyframes gm-twinkle { 0%,100% { opacity: .25; } 50% { opacity: 1; } }
.gm-sun { position: absolute; left: 50%; bottom: 18%; width: 46%; aspect-ratio: 1; transform: translateX(-50%); border-radius: 50%; background: radial-gradient(circle, #FFE9A8 0%, #FFB36B 60%, rgba(255,179,107,0) 72%); animation: gm-sunb 9s ease-in-out infinite alternate; }
@keyframes gm-sunb { from { transform: translate(-50%, 6%); } to { transform: translate(-50%, -4%); } }
.gm-breath { position: absolute; left: 50%; top: 50%; width: 80%; aspect-ratio: 1; transform: translate(-50%,-50%); border-radius: 50%; background: radial-gradient(circle, rgba(179,203,94,.28), rgba(179,203,94,0) 65%); animation: gm-br 8s ease-in-out infinite; }
@keyframes gm-br { 0%,100% { transform: translate(-50%,-50%) scale(.8); opacity: .6; } 50% { transform: translate(-50%,-50%) scale(1.15); opacity: 1; } }
@keyframes gm-hat { from { opacity: 0; transform: translateY(-30px) rotate(0deg) scale(.6); } }
`

// ---------- rewards ----------
const BIG = new Set(["levelup", "boss", "achievement", "chest"])
type Toast = Reward & { key: number }

export function RewardLayer({ c, dark }: { c: Pal; dark: boolean }) {
    const [toasts, setToasts] = useState<Toast[]>([])
    const [queue, setQueue] = useState<Toast[]>([])
    const seq = useRef(0)
    useEffect(() => {
        const on = (e: Event) => {
            const r = (e as CustomEvent).detail as Reward
            if (!r) return
            const t = { ...r, key: ++seq.current }
            if (BIG.has(r.kind)) setQueue((q) => [...q, t])
            else {
                setToasts((list) => [...list.slice(-2), t])
                setTimeout(() => setToasts((list) => list.filter((x) => x.key !== t.key)), 2800)
            }
            try {
                navigator.vibrate?.(BIG.has(r.kind) ? [20, 40, 30] : 12)
            } catch {}
        }
        window.addEventListener(REWARD_EVENT, on)
        return () => window.removeEventListener(REWARD_EVENT, on)
    }, [])
    const modal = queue[0]
    const confetti = useMemo(
        () =>
            Array.from({ length: 42 }, (_, i) => ({
                left: Math.random() * 100,
                delay: Math.random() * 0.5,
                dur: 1.6 + Math.random() * 1.4,
                drift: (Math.random() - 0.5) * 160,
                rot: Math.random() * 720,
                color: ["#B3CB5E", "#8E6CF0", "#FFD54A", "#FF7EB6", "#7FD1FF"][i % 5],
                w: 6 + Math.random() * 6,
            })),
        [modal?.key]
    )
    return (
        <>
            <style>{`
                @keyframes gm-toast { from { opacity: 0; transform: translateY(-20px) scale(.95); } }
                @keyframes gm-fall { 0% { transform: translate(0,-10vh) rotate(0); opacity: 1; } 100% { transform: translate(var(--dx), 105vh) rotate(var(--rot)); opacity: .9; } }
                @keyframes gm-pop2 { 0% { opacity: 0; transform: scale(.6); } 60% { transform: scale(1.05); } 100% { opacity: 1; transform: scale(1); } }
                @keyframes gm-glow { 0%,100% { transform: scale(1); opacity: .7; } 50% { transform: scale(1.12); opacity: 1; } }
            `}</style>
            <div
                aria-live="polite"
                style={{
                    position: "fixed",
                    top: "max(env(safe-area-inset-top), 12px)",
                    left: 16,
                    right: 16,
                    zIndex: 1500,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 8,
                    pointerEvents: "none",
                }}
            >
                {toasts.map((t) => (
                    <div
                        key={t.key}
                        style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 10,
                            maxWidth: 400,
                            width: "100%",
                            padding: "10px 14px",
                            borderRadius: 20,
                            background: dark ? "rgba(32,38,28,.92)" : "rgba(255,255,255,.94)",
                            color: c.text,
                            boxShadow: "0 12px 30px rgba(0,0,0,.18)",
                            backdropFilter: "blur(16px)",
                            WebkitBackdropFilter: "blur(16px)",
                            animation: `gm-toast .45s ${SPRING}`,
                        }}
                    >
                        <div style={{ width: 34, height: 34, borderRadius: 12, display: "grid", placeItems: "center", background: c.accent, color: c.accentInk, flexShrink: 0, fontWeight: 800 }}>
                            {t.kind === "focus" ? "◎" : t.kind === "quest" ? "★" : t.kind === "buy" ? "◆" : t.kind === "freeze" ? <LeafIcon size={18} /> : "✓"}
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: 14, fontWeight: 700 }}>{t.title}</div>
                            {t.subtitle && <div style={{ fontSize: 12, color: c.muted, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{t.subtitle}</div>}
                        </div>
                        {(t.xp || t.leaves) && (
                            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", fontSize: 12, fontWeight: 800, gap: 2 }}>
                                {t.xp ? <span style={{ color: "#8E6CF0" }}>+{t.xp} XP</span> : null}
                                {t.leaves ? (
                                    <span style={{ display: "inline-flex", alignItems: "center", gap: 3 }}>
                                        +{t.leaves} <LeafIcon size={13} />
                                    </span>
                                ) : null}
                            </div>
                        )}
                    </div>
                ))}
            </div>

            {modal && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label={modal.title}
                    onClick={() => setQueue((q) => q.slice(1))}
                    style={{
                        position: "fixed",
                        inset: 0,
                        zIndex: 1600,
                        display: "grid",
                        placeItems: "center",
                        padding: 24,
                        background: "rgba(10,12,8,.55)",
                        backdropFilter: "blur(6px)",
                        WebkitBackdropFilter: "blur(6px)",
                        animation: "gm-fade .3s ease",
                        overflow: "hidden",
                    }}
                >
                    {confetti.map((p, i) => (
                        <span
                            key={i}
                            style={{
                                position: "absolute",
                                top: 0,
                                left: `${p.left}%`,
                                width: p.w,
                                height: p.w * 1.6,
                                borderRadius: 2,
                                background: p.color,
                                ["--dx" as any]: `${p.drift}px`,
                                ["--rot" as any]: `${p.rot}deg`,
                                animation: `gm-fall ${p.dur}s ${p.delay}s cubic-bezier(.3,.6,.5,1) both`,
                            }}
                        />
                    ))}
                    <div
                        onClick={(e) => e.stopPropagation()}
                        style={{
                            position: "relative",
                            width: "100%",
                            maxWidth: 340,
                            padding: "30px 24px 22px",
                            borderRadius: 32,
                            background: c.surface,
                            color: c.text,
                            textAlign: "center",
                            boxShadow: "0 30px 80px rgba(0,0,0,.35)",
                            animation: `gm-pop2 .6s ${SPRING}`,
                        }}
                    >
                        <div style={{ position: "relative", width: 96, height: 96, margin: "-70px auto 14px" }}>
                            <div style={{ position: "absolute", inset: -14, borderRadius: "50%", background: "radial-gradient(circle, rgba(195,221,108,.7), rgba(195,221,108,0) 70%)", animation: "gm-glow 2s ease-in-out infinite" }} />
                            <div
                                style={{
                                    position: "relative",
                                    width: 96,
                                    height: 96,
                                    borderRadius: 30,
                                    display: "grid",
                                    placeItems: "center",
                                    background:
                                        modal.kind === "boss"
                                            ? "linear-gradient(135deg, #FF7A8A, #8E6CF0)"
                                            : modal.kind === "achievement"
                                              ? "linear-gradient(135deg, #FFE27A, #F2A500)"
                                              : modal.kind === "chest"
                                                ? "linear-gradient(135deg, #FFB36B, #FF5A8A)"
                                                : "linear-gradient(135deg, #8E6CF0, #5A3CC8)",
                                    color: "#fff",
                                    fontFamily: DISPLAY,
                                    fontSize: modal.kind === "levelup" ? 40 : 38,
                                    fontWeight: 700,
                                    boxShadow: "0 12px 30px rgba(90,60,200,.35)",
                                }}
                            >
                                {modal.kind === "levelup" ? modal.level : modal.kind === "boss" ? "⚔" : modal.kind === "chest" ? "✦" : modal.icon || "★"}
                            </div>
                        </div>
                        <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: ".08em", textTransform: "uppercase", color: c.muted, marginBottom: 6 }}>
                            {modal.kind === "levelup" ? "Новий рівень" : modal.kind === "boss" ? "Перемога" : modal.kind === "chest" ? "Нагорода дня" : "Досягнення"}
                        </div>
                        <div style={{ fontFamily: DISPLAY, fontSize: 24, fontWeight: 700, lineHeight: 1.15, marginBottom: 8 }}>{modal.title}</div>
                        {modal.subtitle && <div style={{ fontSize: 14, color: c.muted, lineHeight: 1.45, marginBottom: 14 }}>{modal.subtitle}</div>}
                        {(modal.xp || modal.leaves) && (
                            <div style={{ display: "flex", justifyContent: "center", gap: 10, marginBottom: 18 }}>
                                {modal.xp ? <span style={{ padding: "8px 14px", borderRadius: 99, background: c.surface2, fontWeight: 800, color: "#8E6CF0" }}>+{modal.xp} XP</span> : null}
                                {modal.leaves ? (
                                    <span style={{ padding: "8px 14px", borderRadius: 99, background: c.surface2, fontWeight: 800, display: "inline-flex", alignItems: "center", gap: 5 }}>
                                        +{modal.leaves} <LeafIcon size={15} />
                                    </span>
                                ) : null}
                            </div>
                        )}
                        <button
                            type="button"
                            className="gm-press"
                            autoFocus
                            onClick={() => setQueue((q) => q.slice(1))}
                            style={{ width: "100%", height: 50, borderRadius: 25, border: "none", background: c.accent, color: c.accentInk, fontFamily: "inherit", fontSize: 16, fontWeight: 700, cursor: "pointer" }}
                        >
                            Круто!
                        </button>
                    </div>
                </div>
            )}
        </>
    )
}

// ---------- quests ----------
function Ring({ pct, size = 38, color }: { pct: number; size?: number; color: string }) {
    const r = size / 2 - 4
    const C = 2 * Math.PI * r
    return (
        <svg width={size} height={size} style={{ transform: "rotate(-90deg)", flexShrink: 0 }} aria-hidden="true">
            <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeOpacity=".12" strokeWidth="5" />
            <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth="5" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - pct)} style={{ transition: `stroke-dashoffset .8s ${EASE}` }} />
        </svg>
    )
}

export function QuestsCard({ game, c, card }: { game: GameState; c: Pal; card: React.CSSProperties }) {
    const qs = questsFor(game.quests.day)
    const claimed = game.quests.claimed
    const allDone = claimed.length >= 3
    return (
        <section className="gm-item" data-stagger style={{ ...card, padding: 18, animationDelay: "150ms" }}>
            <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginBottom: 12 }}>
                <h2 style={{ margin: 0, fontSize: 19, fontWeight: 700, fontFamily: DISPLAY }}>Квести дня</h2>
                <span style={{ fontSize: 12, fontWeight: 600, color: c.muted }}>{claimed.length}/3 · нові опівночі</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {qs.map((q) => {
                    const v = questProgress(game, q)
                    const done = v >= q.goal
                    const got = claimed.includes(q.id)
                    return (
                        <div key={q.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 12px", borderRadius: 18, background: c.surface2, opacity: got ? 0.6 : 1, transition: "opacity .3s ease" }}>
                            <div style={{ position: "relative", color: c.text }}>
                                <Ring pct={v / q.goal} color={done ? c.accent : "#8E6CF0"} />
                                <span style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", fontSize: 11, fontWeight: 800 }}>{got ? "✓" : `${v}`}</span>
                            </div>
                            <div style={{ flex: 1, minWidth: 0 }}>
                                <div style={{ fontSize: 14, fontWeight: 700, textDecoration: got ? "line-through" : "none" }}>{q.title}</div>
                                <div style={{ fontSize: 12, color: c.muted, fontWeight: 600, display: "flex", alignItems: "center", gap: 6 }}>
                                    {v}/{q.goal} {q.unit || ""} · +20 XP · +15 <LeafIcon size={11} />
                                </div>
                            </div>
                            {done && !got && (
                                <button type="button" className="gm-press gm-claim" onClick={() => claimQuest(q.id)} style={{ height: 36, padding: "0 14px", borderRadius: 18, border: "none", background: c.accent, color: c.accentInk, fontFamily: "inherit", fontSize: 13, fontWeight: 800, cursor: "pointer" }}>
                                    Забрати
                                </button>
                            )}
                        </div>
                    )
                })}
            </div>
            <button
                type="button"
                className="gm-press"
                disabled={!allDone || game.quests.chest}
                onClick={claimChest}
                style={{
                    marginTop: 10,
                    width: "100%",
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    padding: "12px 14px",
                    borderRadius: 18,
                    border: "none",
                    fontFamily: "inherit",
                    cursor: allDone && !game.quests.chest ? "pointer" : "default",
                    background: allDone && !game.quests.chest ? "linear-gradient(135deg, #FFB36B, #FF5A8A)" : c.surface2,
                    color: allDone && !game.quests.chest ? "#fff" : c.muted,
                    textAlign: "left",
                }}
            >
                <span className={allDone && !game.quests.chest ? "gm-wiggle" : undefined} style={{ fontSize: 24, lineHeight: 1 }}>
                    {game.quests.chest ? "✦" : "🎁"}
                </span>
                <span style={{ flex: 1 }}>
                    <span style={{ display: "block", fontSize: 14, fontWeight: 800 }}>{game.quests.chest ? "Скриню відкрито" : "Скриня дня"}</span>
                    <span style={{ fontSize: 12, fontWeight: 600, opacity: 0.85 }}>
                        {game.quests.chest ? "Завтра буде нова" : allDone ? "Натисни, щоб відкрити" : "Виконай усі 3 квести"}
                    </span>
                </span>
                {!game.quests.chest && <span style={{ fontSize: 12, fontWeight: 800 }}>+40 XP · +40 🍃</span>}
            </button>
        </section>
    )
}

// ---------- shop ----------
function MiniGlob({ hat }: { hat?: string }) {
    return (
        <div style={{ position: "relative", width: 72, height: 72 }}>
            <svg viewBox="0 0 100 100" width="72" height="72" aria-hidden="true">
                <defs>
                    <linearGradient id="mg" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" stopColor="#9B7CF5" />
                        <stop offset="1" stopColor="#5B36D1" />
                    </linearGradient>
                </defs>
                <rect x="18" y="34" width="64" height="58" rx="22" fill="url(#mg)" />
                <circle cx="38" cy="58" r="11" fill="#fff" />
                <circle cx="62" cy="58" r="11" fill="#fff" />
                <circle cx="36" cy="55" r="6" fill="#111" />
                <circle cx="60" cy="55" r="6" fill="#111" />
                <path d="M44 74 Q 50 79 56 74" stroke="#2B1570" strokeWidth="3" fill="none" strokeLinecap="round" />
                <path d="M46 34 C 46 22, 56 16, 66 16 C 66 26, 58 32, 46 34 Z" fill="#B3CB5E" />
            </svg>
            {hat && HATS[hat] && (
                <div style={{ position: "absolute", left: 20 + HATS[hat].dx * 0.18, top: 34 - 72 * HATS[hat].w * 0.74 * 0.9 + 12, width: 72 * HATS[hat].w * 0.9, height: 72 * HATS[hat].w * 0.74 * 0.9, transform: `rotate(${HATS[hat].rot}deg)`, transformOrigin: "50% 100%" }}>
                    {HATS[hat].svg}
                </div>
            )}
        </div>
    )
}

function Preview({ item, dark }: { item: ShopItem; dark: boolean }) {
    if (item.kind === "hat") return <MiniGlob hat={item.id} />
    if (item.kind === "freeze")
        return (
            <div style={{ width: 72, height: 72, borderRadius: 24, display: "grid", placeItems: "center", background: "radial-gradient(circle, rgba(127,209,255,.45), rgba(127,209,255,0) 70%)" }}>
                <LeafIcon size={44} />
            </div>
        )
    if (item.kind === "card") return <div style={{ width: "100%", height: 72, borderRadius: 18, background: cardBackground(item.id, dark, dark ? "linear-gradient(160deg, #262F1E, #141911)" : "linear-gradient(160deg, #FBFFF3, #E2F3BF)") }} />
    return (
        <div style={{ position: "relative", width: "100%", height: 72, borderRadius: 18, overflow: "hidden", background: item.id === "scene:rain" ? "linear-gradient(180deg, #2B3A2E, #4C6B3F)" : undefined }}>
            <SceneLayer scene={item.id} />
            {item.id === "scene:rain" && <div style={{ position: "absolute", inset: 0, background: "repeating-linear-gradient(105deg, rgba(255,255,255,.18) 0 1px, transparent 1px 9px)" }} />}
        </div>
    )
}

export function ShopScreen({ game, c, dark, card }: { game: GameState; c: Pal; dark: boolean; card: React.CSSProperties }) {
    const [kind, setKind] = useState<"hat" | "card" | "scene" | "freeze">("hat")
    const kinds: { k: typeof kind; label: string }[] = [
        { k: "hat", label: "Шапки" },
        { k: "card", label: "Фони" },
        { k: "scene", label: "Сцени" },
        { k: "freeze", label: "Обереги" },
    ]
    const items = SHOP.filter((i) => i.kind === kind)
    return (
        <div>
            <div data-stagger style={{ ...card, padding: 18, marginBottom: 14, display: "flex", alignItems: "center", gap: 14, background: "linear-gradient(135deg, #8E6CF0 0%, #5A3CC8 100%)", color: "#fff", boxShadow: "0 14px 36px rgba(90,60,200,.3)" }}>
                <div style={{ width: 56, height: 56, borderRadius: 18, background: "rgba(255,255,255,.16)", display: "grid", placeItems: "center" }}>
                    <LeafIcon size={34} />
                </div>
                <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, opacity: 0.85 }}>Твої листочки</div>
                    <div style={{ fontFamily: DISPLAY, fontSize: 32, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>{game.leaves}</div>
                </div>
                <div style={{ textAlign: "right", fontSize: 12, fontWeight: 600, opacity: 0.9, lineHeight: 1.5 }}>
                    Задачі, фокус
                    <br />і квести дають 🍃
                </div>
            </div>
            <div data-stagger style={{ display: "flex", gap: 8, overflowX: "auto", marginBottom: 14, paddingBottom: 2 }}>
                {kinds.map((k) => (
                    <button
                        key={k.k}
                        type="button"
                        className="gm-press"
                        onClick={() => setKind(k.k)}
                        style={{ flexShrink: 0, height: 40, padding: "0 16px", borderRadius: 20, border: "none", background: kind === k.k ? c.text : c.surface, color: kind === k.k ? c.bg : c.muted, boxShadow: c.shadow, fontFamily: "inherit", fontSize: 14, fontWeight: 700, cursor: "pointer" }}
                    >
                        {k.label}
                    </button>
                ))}
            </div>
            <div data-stagger key={kind} style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, animation: `gm-in .45s ${EASE}` }}>
                {items.map((it) => {
                    const owned = it.kind !== "freeze" && game.owned.includes(it.id)
                    const on = (it.kind === "hat" && game.equipped.hat === it.id) || (it.kind === "card" && game.equipped.card === it.id) || (it.kind === "scene" && game.equipped.scene === it.id)
                    const afford = game.leaves >= it.price
                    const maxed = it.kind === "freeze" && game.freezes >= 3
                    return (
                        <div key={it.id} style={{ ...card, padding: 12, display: "flex", flexDirection: "column", alignItems: "center", gap: 10, outline: on ? `2px solid ${c.accent}` : "none", outlineOffset: -2 }}>
                            <div style={{ width: "100%", display: "grid", placeItems: "center", minHeight: 72 }}>
                                <Preview item={it} dark={dark} />
                            </div>
                            <div style={{ textAlign: "center" }}>
                                <div style={{ fontSize: 14, fontWeight: 700 }}>{it.name}</div>
                                {it.note && <div style={{ fontSize: 11, color: c.muted, marginTop: 2, lineHeight: 1.3 }}>{it.note}</div>}
                                {it.kind === "freeze" && <div style={{ fontSize: 11, color: c.muted, marginTop: 2 }}>Маєш: {game.freezes}/3</div>}
                            </div>
                            {owned ? (
                                <button
                                    type="button"
                                    className="gm-press"
                                    onClick={() => equip(it.id, it.kind as "hat" | "card" | "scene")}
                                    style={{ width: "100%", height: 38, borderRadius: 19, border: "none", background: on ? c.accent : c.surface2, color: on ? c.accentInk : c.text, fontFamily: "inherit", fontSize: 13, fontWeight: 800, cursor: "pointer" }}
                                >
                                    {on ? (it.kind === "hat" ? "Зняти" : "Обрано") : it.kind === "hat" ? "Вдягнути" : "Обрати"}
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    className="gm-press"
                                    disabled={!afford || maxed}
                                    onClick={() => buy(it.id)}
                                    style={{ width: "100%", height: 38, borderRadius: 19, border: "none", background: afford && !maxed ? c.text : c.surface2, color: afford && !maxed ? c.bg : c.muted, fontFamily: "inherit", fontSize: 13, fontWeight: 800, cursor: afford && !maxed ? "pointer" : "default", display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}
                                >
                                    {maxed ? "Максимум" : afford ? <Leaves n={it.price} size={14} /> : <>ще {it.price - game.leaves} <LeafIcon size={13} /></>}
                                </button>
                            )}
                        </div>
                    )
                })}
            </div>
        </div>
    )
}

// ---------- achievements ----------
export function AchievementsShelf({ game, c, card }: { game: GameState; c: Pal; card: React.CSSProperties }) {
    const got = ACHIEVEMENTS.filter((a) => game.achievements[a.id]).length
    const [open, setOpen] = useState<string | null>(null)
    return (
        <div data-stagger style={{ ...card, padding: 18, marginBottom: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 14 }}>
                <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, fontFamily: DISPLAY }}>Досягнення</h2>
                <span style={{ fontSize: 13, fontWeight: 700, color: c.muted }}>
                    {got}/{ACHIEVEMENTS.length}
                </span>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10 }}>
                {ACHIEVEMENTS.map((a) => {
                    const on = !!game.achievements[a.id]
                    return (
                        <button
                            key={a.id}
                            type="button"
                            className="gm-press"
                            onClick={() => setOpen(open === a.id ? null : a.id)}
                            aria-label={`${a.name}: ${a.desc}${on ? ", відкрито" : ", ще закрито"}`}
                            style={{ border: "none", background: "transparent", padding: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 6, cursor: "pointer", fontFamily: "inherit", color: c.text }}
                        >
                            <span
                                style={{
                                    width: 54,
                                    height: 54,
                                    borderRadius: 18,
                                    display: "grid",
                                    placeItems: "center",
                                    fontFamily: DISPLAY,
                                    fontSize: a.icon.length > 2 ? 13 : 18,
                                    fontWeight: 700,
                                    background: on ? "linear-gradient(135deg, #FFE27A, #F2A500)" : c.surface2,
                                    color: on ? "#5A3A00" : c.muted,
                                    boxShadow: on ? "0 6px 16px rgba(242,165,0,.35), inset 0 2px 0 rgba(255,255,255,.6)" : "none",
                                    filter: on ? "none" : "grayscale(1)",
                                    opacity: on ? 1 : 0.6,
                                }}
                            >
                                {on ? a.icon : "?"}
                            </span>
                            <span style={{ fontSize: 10, fontWeight: 700, textAlign: "center", lineHeight: 1.2, color: on ? c.text : c.muted }}>{a.name}</span>
                        </button>
                    )
                })}
            </div>
            {open && (
                <div style={{ marginTop: 12, padding: "10px 12px", borderRadius: 14, background: c.surface2, fontSize: 13, lineHeight: 1.4, animation: "gm-fade .25s ease" }}>
                    <b>{ACHIEVEMENTS.find((a) => a.id === open)!.name}.</b> {ACHIEVEMENTS.find((a) => a.id === open)!.desc}
                    {game.achievements[open] ? ` · відкрито ${new Date(game.achievements[open]).toLocaleDateString("uk-UA")}` : ""}
                </div>
            )}
        </div>
    )
}
