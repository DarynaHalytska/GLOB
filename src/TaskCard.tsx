// Картка завдання: кодова версія Framer-компонента «task».
// Атрибути data-framer-name потрібні TaskList, щоб знаходити кнопки «Виконано» і меню.
import { useEffect, useRef, useState } from "react"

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
    style,
}: Props) {
    const done = variant === "done"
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
                        <path d={cardPath(size.w, size.h)} fill={LIME} />
                    </svg>
                )}
                <div style={{ position: "relative" }}>
                {category && (
                    <span
                        style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 6,
                            padding: "5px 12px",
                            borderRadius: 20,
                            background: INK,
                            color: LIME,
                            fontSize: 11,
                            fontWeight: 700,
                            marginBottom: 14,
                        }}
                    >
                        <span style={{ width: 6, height: 6, borderRadius: 6, background: LIME }} />
                        {category}
                    </span>
                )}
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
