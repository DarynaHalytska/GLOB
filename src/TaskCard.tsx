// Картка завдання: кодова версія Framer-компонента «task».
// Атрибути data-framer-name потрібні TaskList, щоб знаходити кнопки «Виконано» і меню.
import { useEffect, useRef, useState } from "react"
import { DIFF, toggleSubtask, type TaskItem } from "./game.ts"

// Форма картки з плавним вирізом під кнопку меню (як Subtract у Framer):
// виріз — коло навколо кнопки, а місця стику з краями заокруглені дугами-філе.
function cardPath(W: number, H: number) {
    const R = 30 // заокруглення кутів картки
    const r = 31 // радіус вирізу навколо кнопки
    const f = 12 // радіус плавного переходу
    const cx = W - 30
    const cy = 15
    const ext = r + f
    // перехід на верхньому краї
    const f1x = cx - Math.sqrt(ext * ext - (f - cy) * (f - cy))
    const f1y = f
    const t1x = cx + ((f1x - cx) * r) / ext
    const t1y = cy + ((f1y - cy) * r) / ext
    // перехід на правому краї
    const f2x = W - f
    const f2y = cy + Math.sqrt(ext * ext - (f2x - cx) * (f2x - cx))
    const t2x = cx + ((f2x - cx) * r) / ext
    const t2y = cy + ((f2y - cy) * r) / ext
    const a1 = Math.atan2(t1y - cy, t1x - cx)
    const a2 = Math.atan2(t2y - cy, t2x - cx)
    let span = ((a1 - a2) * 180) / Math.PI
    span = ((span % 360) + 360) % 360
    const large = span > 180 ? 1 : 0
    const n = (v: number) => v.toFixed(2)
    return [
        `M ${R} 0`,
        `L ${n(f1x)} 0`,
        `A ${f} ${f} 0 0 1 ${n(t1x)} ${n(t1y)}`,
        `A ${r} ${r} 0 ${large} 0 ${n(t2x)} ${n(t2y)}`,
        `A ${f} ${f} 0 0 1 ${W} ${n(f2y)}`,
        `L ${W} ${H - R}`,
        `A ${R} ${R} 0 0 1 ${W - R} ${H}`,
        `L ${R} ${H}`,
        `A ${R} ${R} 0 0 1 0 ${H - R}`,
        `L 0 ${R}`,
        `A ${R} ${R} 0 0 1 ${R} 0`,
        "Z",
    ].join(" ")
}

type Props = {
    variant?: "basic" | "done"
    title?: string
    description?: string
    category?: string
    deadline?: string
    task?: TaskItem
    style?: React.CSSProperties
}

const INK = "#1A1E1F"
const LIME = "#B1CB5E"

export default function TaskCard({
    variant = "basic",
    title = "",
    description = "",
    category = "",
    deadline = "",
    task,
    style,
}: Props) {
    const done = variant === "done"
    const diff = task?.difficulty || "easy"
    const subs = task?.subtasks || []
    const subsDone = subs.filter((x) => x.done).length
    const boss = diff === "boss"
    const hp = subs.length ? 1 - subsDone / subs.length : done ? 0 : 1
    const fill = boss ? "#C9B8FF" : LIME
    const cardRef = useRef<HTMLDivElement>(null)
    const [size, setSize] = useState({ w: 0, h: 0 })
    useEffect(() => {
        const el = cardRef.current
        if (!el || typeof ResizeObserver === "undefined") return
        const ro = new ResizeObserver(([e]) => {
            const b = e.borderBoxSize?.[0]
            setSize({
                w: b ? b.inlineSize : el.offsetWidth,
                h: b ? b.blockSize : el.offsetHeight,
            })
        })
        ro.observe(el)
        return () => ro.disconnect()
    }, [])
    return (
        <div style={{ ...style, position: "relative", paddingTop: 6 }}>
            <style>{`
                .gt-card { transition: opacity .3s ease, transform .35s cubic-bezier(.34,1.45,.55,1); }
                .gt-btn { transition: transform .3s cubic-bezier(.34,1.45,.55,1), background .2s ease, color .2s ease; }
                .gt-btn:active { transform: scale(.94); }
                .gt-menu { transition: transform .3s cubic-bezier(.34,1.45,.55,1); }
                .gt-menu:active { transform: scale(.9); }
                .gt-sub { transition: transform .25s cubic-bezier(.34,1.45,.55,1); }
                .gt-sub:active { transform: scale(.97); }
            `}</style>
            <div
                ref={cardRef}
                className="gt-card"
                style={{
                    position: "relative",
                    padding: "20px 20px 18px",
                    color: INK,
                    opacity: done ? 0.55 : 1,
                }}
            >
                {size.w > 0 && (
                    <svg
                        aria-hidden="true"
                        width={size.w}
                        height={size.h}
                        viewBox={`0 0 ${size.w} ${size.h}`}
                        style={{ position: "absolute", inset: 0, overflow: "visible", pointerEvents: "none" }}
                    >
                        <path d={cardPath(size.w, size.h)} fill={fill} />
                    </svg>
                )}
                <div style={{ position: "relative" }}>
                <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 6, marginBottom: 14, paddingRight: 44 }}>
                    {category && (
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "5px 12px", borderRadius: 20, background: INK, color: LIME, fontSize: 11, fontWeight: 700 }}>
                            <span style={{ width: 6, height: 6, borderRadius: 6, background: LIME }} />
                            {category}
                        </span>
                    )}
                    {diff !== "easy" && (
                        <span style={{ display: "inline-flex", alignItems: "center", padding: "5px 11px", borderRadius: 20, background: boss ? "#4B2FB8" : "#FFF3DD", color: boss ? "#fff" : "#9A5B00", fontSize: 11, fontWeight: 800 }}>
                            {boss ? "⚔ Бос" : "★ Середня"}
                        </span>
                    )}
                    <span style={{ fontSize: 11, fontWeight: 700, opacity: 0.6 }}>+{DIFF[diff].xp} XP</span>
                </div>
                <div
                    style={{
                        fontSize: 16,
                        fontWeight: 800,
                        lineHeight: 1.3,
                        paddingRight: 44,
                        textDecoration: done ? "line-through" : "none",
                    }}
                >
                    {title}
                </div>
                {description && (
                    <div style={{ fontSize: 13, lineHeight: 1.45, marginTop: 8, opacity: 0.85 }}>
                        {description}
                    </div>
                )}
                {boss && subs.length > 0 && (
                    <div style={{ marginTop: 14 }} aria-label={`Здоровʼя боса: ${Math.round(hp * 100)}%`}>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, fontWeight: 800, marginBottom: 5 }}>
                            <span>HP боса</span>
                            <span style={{ fontVariantNumeric: "tabular-nums" }}>{subs.length - subsDone}/{subs.length}</span>
                        </div>
                        <div style={{ height: 10, borderRadius: 10, background: "rgba(26,30,31,.15)", overflow: "hidden" }}>
                            <div style={{ height: "100%", width: `${hp * 100}%`, borderRadius: 10, background: "linear-gradient(90deg, #FF5A6E, #FF9A5A)", transition: "width .6s cubic-bezier(.22,1,.36,1)" }} />
                        </div>
                    </div>
                )}
                {subs.length > 0 && (
                    <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 12 }}>
                        {subs.map((st) => (
                            <button
                                key={st.id}
                                type="button"
                                className="gt-sub"
                                aria-pressed={st.done}
                                onClick={(e) => {
                                    e.stopPropagation()
                                    if (task) toggleSubtask(task.id, st.id)
                                }}
                                style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", padding: "8px 10px", borderRadius: 14, border: "none", background: "rgba(255,255,255,.45)", color: INK, fontFamily: "inherit", fontSize: 13, fontWeight: 600, textAlign: "left", cursor: "pointer" }}
                            >
                                <span style={{ width: 20, height: 20, flexShrink: 0, borderRadius: 10, border: `2px solid ${INK}`, background: st.done ? INK : "transparent", color: LIME, display: "grid", placeItems: "center", transition: "background .2s ease" }}>
                                    {st.done && (
                                        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                            <path d="m5 12.5 4.5 4.5L19 7.5" />
                                        </svg>
                                    )}
                                </span>
                                <span style={{ textDecoration: st.done ? "line-through" : "none", opacity: st.done ? 0.55 : 1 }}>{st.title}</span>
                            </button>
                        ))}
                    </div>
                )}
                <div
                    style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginTop: 16,
                        padding: "3px 12px",
                        borderRadius: 20,
                        border: `2px solid ${INK}`,
                        fontSize: 10,
                    }}
                >
                    <span style={{ fontWeight: 500 }}>Дедлайн:</span>
                    <span style={{ fontWeight: 800 }}>{deadline}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 14 }}>
                    <div
                        data-framer-name="done-btn-1"
                        className="gt-btn"
                        style={{
                            minWidth: 140,
                            padding: "11px 20px",
                            borderRadius: 999,
                            background: "#FFFFFF",
                            color: INK,
                            textAlign: "center",
                            fontSize: 14,
                            fontWeight: 700,
                            cursor: "pointer",
                            boxShadow: "0 4px 10px rgba(26,30,31,.08)",
                        }}
                    >
                        {done ? "Повернути" : "Виконано"}
                    </div>
                </div>
                </div>
            </div>
            <div
                data-framer-name="task-menu-btn-1"
                className="gt-menu"
                style={{
                    position: "absolute",
                    top: 0,
                    right: 9,
                    width: 42,
                    height: 42,
                    borderRadius: 21,
                    background: INK,
                    color: LIME,
                    display: "grid",
                    placeItems: "center",
                    cursor: "pointer",
                }}
            >
                <svg width="16" height="4" viewBox="0 0 16 4" aria-hidden="true">
                    <circle cx="2" cy="2" r="1.6" fill="currentColor" />
                    <circle cx="8" cy="2" r="1.6" fill="currentColor" />
                    <circle cx="14" cy="2" r="1.6" fill="currentColor" />
                </svg>
            </div>
        </div>
    )
}
