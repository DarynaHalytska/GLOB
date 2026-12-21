// Картка завдання: кодова версія Framer-компонента «task».
// Атрибути data-framer-name потрібні TaskList, щоб знаходити кнопки «Виконано» і меню.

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
                className="gt-card"
                style={{
                    position: "relative",
                    background: LIME,
                    borderRadius: 30,
                    padding: "20px 20px 18px",
                    color: INK,
                    opacity: done ? 0.55 : 1,
                    WebkitMaskImage:
                        "radial-gradient(circle 30px at calc(100% - 30px) 15px, transparent 29px, #000 30px)",
                    maskImage:
                        "radial-gradient(circle 30px at calc(100% - 30px) 15px, transparent 29px, #000 30px)",
                }}
            >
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
