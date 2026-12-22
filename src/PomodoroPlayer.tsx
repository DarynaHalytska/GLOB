//Written with the help of Claude. Reviewed by Daryna Halytska
import { useEffect, useRef, useState } from "react"
import { addPropertyControls, ControlType } from "framer"
import { useHotkey } from "./GlobOverrides.tsx"

type Phase = "focus" | "break"
type Status = "ready" | "running" | "paused"

const pad = (n: number) => String(n).padStart(2, "0")
const format = (ms: number) => {
    const s = Math.ceil(ms / 1000)
    return `${pad(Math.floor(s / 60))}:${pad(s % 60)}`
}

export default function PomodoroPlayer(props) {
    const {
        video,
        poster,
        endSound,
        focusMinutes = 25,
        breakMinutes = 5,
        videoInBreak = false,
        ringSize = 170,
        radius = 32,
        ringColor = "#FFFFFF",
        trackColor = "rgba(0, 0, 0, 0.35)",
        innerColor = "#1E2321",
        textColor = "#FFFFFF",
        hoverColor = "#B3CB5E",
        hoverTextColor = "#1E2321",
        cardColor = "#F2FAE4",
        font,
        endLabel = "End Session",
        skipLabel = "Skip Break",
        onFocusComplete,
        onFocusAbort,
        onBreakComplete,
        onBreakSkip,
        onStatusChange,
        rootBackground,
        graceSeconds = 10,
        shadow = "0px 8px 26px 0px rgba(23, 28, 24, 0.15)",
        videoAlt = "Фонове відео: дощ у лісі",
        soundCaption = "[Звук: шум дощу]",
        chimeCaption = "[Звуковий сигнал]",
        showCaptions = true,
        style,
    } = props

    const focusMs = focusMinutes * 60000
    const breakMs = breakMinutes * 60000

    const [phase, setPhase] = useState<Phase>("focus")
    const [status, setStatus] = useState<Status>("ready")
    const [remaining, setRemaining] = useState(focusMs)
    const [message, setMessage] = useState("")
    const [confirming, setConfirming] = useState(false)
    const [muted, setMuted] = useState(false)
    const [captions, setCaptions] = useState(showCaptions)
    const [videoState, setVideoState] = useState<"loading" | "ready" | "error">(
        video ? "loading" : "ready"
    )

    const endAt = useRef(0)
    const finishing = useRef(false)
    const videoRef = useRef<HTMLVideoElement>(null)
    const audioCtx = useRef<AudioContext | null>(null)
    const ringRef = useRef<HTMLButtonElement>(null)
    const endRef = useRef<HTMLButtonElement>(null)
    const dialogRef = useRef<HTMLDivElement>(null)
    const wasConfirming = useRef(false)

    const total = phase === "focus" ? focusMs : breakMs

    useEffect(() => {
        onStatusChange?.(status, phase)
    }, [status, phase])

    useEffect(() => {
        if (status === "ready") setRemaining(total)
    }, [focusMs, breakMs])

    useEffect(() => {
        setVideoState(video ? "loading" : "ready")
    }, [video])

    useEffect(() => {
        const v = videoRef.current
        if (!v) return
        const shouldPlay =
            status === "running" && (phase === "focus" || videoInBreak)
        if (shouldPlay) v.play().catch(() => {})
        else v.pause()
    }, [status, phase, videoInBreak, video])

    const unlockAudio = () => {
        if (endSound || typeof window === "undefined") return
        const Ctx = window.AudioContext || (window as any).webkitAudioContext
        if (!Ctx) return
        if (!audioCtx.current) audioCtx.current = new Ctx()
        audioCtx.current.resume()
    }

    const playChime = () => {
        if (endSound) {
            const a = new Audio(endSound)
            a.play().catch(() => {})
            return
        }
        const ctx = audioCtx.current
        if (!ctx) return
        const now = ctx.currentTime
        const notes = [659.25, 880, 1046.5]
        notes.forEach((freq, i) => {
            const t = now + i * 0.22
            const osc = ctx.createOscillator()
            const gain = ctx.createGain()
            osc.type = "sine"
            osc.frequency.value = freq
            gain.gain.setValueAtTime(0.0001, t)
            gain.gain.exponentialRampToValueAtTime(0.25, t + 0.02)
            gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.9)
            osc.connect(gain).connect(ctx.destination)
            osc.start(t)
            osc.stop(t + 1)
        })
    }

    const goTo = (next: Phase, text: string) => {
        setPhase(next)
        setStatus("ready")
        setRemaining(next === "focus" ? focusMs : breakMs)
        setMessage(text)
        setConfirming(false)
    }

    const sendGlob = (type: "focusComplete" | "focusAbort") => {
        if (typeof window === "undefined") return
        window.dispatchEvent(
            new CustomEvent("glob:event", { detail: { type } })
        )
    }

    const elapsedFocus = () => {
        const left =
            status === "running"
                ? Math.max(0, endAt.current - Date.now())
                : remaining
        return focusMs - left
    }

    const finish = () => {
        if (finishing.current) return
        finishing.current = true
        playChime()
        if (phase === "focus") {
            goTo(
                "break",
                `${captions ? chimeCaption + " " : ""}Сесію завершено! Час на перерву`
            )
            sendGlob("focusComplete")
            onFocusComplete?.()
        } else {
            goTo(
                "focus",
                `${captions ? chimeCaption + " " : ""}Повернутись до роботи`
            )
            onBreakComplete?.()
        }
    }

    useEffect(() => {
        if (status !== "running") return
        const id = setInterval(() => {
            const left = Math.max(0, endAt.current - Date.now())
            setRemaining(left)
            if (left === 0) finish()
        }, 250)
        return () => clearInterval(id)
    }, [status, phase])

    const toggle = () => {
        if (status === "running") {
            setRemaining(Math.max(0, endAt.current - Date.now()))
            setStatus("paused")
            return
        }
        unlockAudio()
        finishing.current = false
        endAt.current = Date.now() + remaining
        setMessage("")
        setStatus("running")
    }

    const endEarly = () => {
        if (phase === "focus") {
            if (elapsedFocus() < graceSeconds * 1000) {
                goTo("focus", "Сесію скасовано")
                return
            }
            setConfirming(true)
        } else {
            goTo("focus", "")
            onBreakSkip?.()
        }
    }

    const confirmEnd = () => {
        goTo("break", "Сесію завершено достроково")
        sendGlob("focusAbort")
        onFocusAbort?.()
    }

    useEffect(() => {
        if (confirming) {
            wasConfirming.current = true
            return
        }
        if (!wasConfirming.current) return
        wasConfirming.current = false
        const target = endRef.current ?? ringRef.current
        target?.focus()
    }, [confirming])

    useHotkey(["k", "л", "KeyK"], (e) => {
        e.preventDefault()
        toggle()
    })

    useHotkey([" ", "Space"], (e) => {
        const t = e.target as HTMLElement | null
        if (
            t &&
            t !== document.body &&
            t.closest("button, a, [role='button'], [tabindex]")
        )
            return
        e.preventDefault()
        toggle()
    })

    useHotkey(["c", "с", "KeyC"], (e) => {
        e.preventDefault()
        setCaptions((c) => !c)
    })

    useHotkey(["m", "ь", "KeyM"], (e) => {
        if (!video) return
        e.preventDefault()
        setMuted((m) => !m)
    })

    const onDialogKey = (e: any) => {
        if (e.key === "Escape") {
            e.preventDefault()
            e.stopPropagation()
            setConfirming(false)
            return
        }
        if (e.key !== "Tab") return
        const items = Array.from(
            dialogRef.current?.querySelectorAll<HTMLButtonElement>("button") ??
                []
        )
        if (!items.length) return
        const first = items[0]
        const last = items[items.length - 1]
        if (e.shiftKey && document.activeElement === first) {
            e.preventDefault()
            last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault()
            first.focus()
        }
    }

    const stroke = ringSize * 0.11
    const r = (ringSize - stroke) / 2
    const circumference = 2 * Math.PI * r
    const fraction = total > 0 ? remaining / total : 0
    const inner = ringSize - stroke * 2 - 8
    const running = status === "running"
    const phaseLabel = phase === "focus" ? "Фокус" : "Перерва"
    const showEnd = phase === "break" || status !== "ready"
    const videoPlaying =
        !!video &&
        videoState !== "error" &&
        running &&
        (phase === "focus" || videoInBreak)
    const showCaption = captions && videoPlaying && !muted && !!soundCaption

    const pill = (bg: string, color: string) => ({
        border: "none",
        borderRadius: 999,
        padding: "8px 16px",
        background: bg,
        color,
        fontFamily: "inherit",
        fontSize: 13,
        fontWeight: 600,
        cursor: "pointer",
        transition:
            "background 0.2s, color 0.2s, transform 0.2s, box-shadow 0.2s",
    })

    const notices = [
        message,
        video && videoState === "error"
            ? "Відео недоступне. Таймер продовжує рахувати без фону"
            : "",
        video && videoState === "loading" && running
            ? "Завантаження відео…"
            : "",
    ].filter(Boolean)

    return (
        <div
            style={{
                ...style,
                position: "relative",
                width: "100%",
                height: "100%",
                overflow: "hidden",
                borderRadius: radius,
                boxShadow: shadow,
                background: rootBackground ?? innerColor,
                color: textColor,
                ...font,
                ["--glob-hover" as any]: hoverColor,
                ["--glob-hover-text" as any]: hoverTextColor,
            }}
        >
            <style>{`
                .glob-btn { transition: background 0.2s, color 0.2s, transform 0.2s, box-shadow 0.2s; }
                .glob-btn:hover, .glob-btn:focus-visible {
                    background: var(--glob-hover) !important;
                    color: var(--glob-hover-text) !important;
                    box-shadow: none !important;
                    transform: scale(1.04);
                    outline: none;
                }
                .glob-btn-light:hover, .glob-btn-light:focus-visible {
                    background: #1E2321 !important;
                    color: #fff !important;
                    box-shadow: none !important;
                    transform: scale(1.04);
                    outline: none;
                }
                .glob-btn-dark:hover, .glob-btn-dark:focus-visible {
                    background: #fff !important;
                    color: #1E2321 !important;
                    transform: scale(1.04);
                    outline: none;
                }
                .glob-ring:focus { outline: none; }
                .glob-ring:focus-visible { outline: 3px solid var(--glob-hover); outline-offset: 4px; }
                .glob-mute:focus { outline: none; }
                .glob-mute:focus-visible { outline: 2px solid #fff; outline-offset: 2px; }
                @keyframes glob-fade { from { opacity: 0 } to { opacity: 1 } }
                @keyframes glob-pop { from { opacity: 0; transform: scale(0.94) translateY(6px) } to { opacity: 1; transform: scale(1) translateY(0) } }
            `}</style>
            {video && videoState !== "error" && (
                <video
                    ref={videoRef}
                    aria-label={videoAlt}
                    title={videoAlt}
                    src={video}
                    poster={poster?.src}
                    muted={muted}
                    loop
                    playsInline
                    preload="auto"
                    onCanPlay={() => setVideoState("ready")}
                    onPlaying={() => setVideoState("ready")}
                    onWaiting={() => setVideoState("loading")}
                    onError={() => setVideoState("error")}
                    style={{
                        position: "absolute",
                        inset: 0,
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                    }}
                />
            )}

            <div
                style={{
                    position: "absolute",
                    inset: 0,
                    background: running
                        ? "rgba(0,0,0,0.08)"
                        : "rgba(0,0,0,0.22)",
                    transition: "background 0.4s",
                }}
            />

            <div
                aria-live="polite"
                style={{
                    position: "absolute",
                    top: 14,
                    left: 0,
                    right: 0,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 6,
                    pointerEvents: "none",
                }}
            >
                {notices.map((n) => (
                    <div
                        key={n}
                        style={{
                            background: "rgba(0,0,0,0.6)",
                            color: "#fff",
                            borderRadius: 999,
                            padding: "6px 14px",
                            fontSize: 12,
                            fontWeight: 500,
                        }}
                    >
                        {n}
                    </div>
                ))}
            </div>

            <button
                ref={ringRef}
                className="glob-ring"
                aria-keyshortcuts="K"
                onClick={toggle}
                aria-label={`${running ? "Пауза" : "Старт"}. ${phaseLabel}, залишилось ${format(remaining)}`}
                style={{
                    position: "absolute",
                    left: "50%",
                    top: "50%",
                    transform: "translate(-50%, -50%)",
                    width: ringSize,
                    height: ringSize,
                    padding: 0,
                    border: "none",
                    background: "transparent",
                    cursor: "pointer",
                    borderRadius: "50%",
                    color: "inherit",
                    fontFamily: "inherit",
                }}
            >
                <svg
                    width={ringSize}
                    height={ringSize}
                    style={{
                        position: "absolute",
                        inset: 0,
                        transform: "rotate(-90deg)",
                    }}
                >
                    <circle
                        cx={ringSize / 2}
                        cy={ringSize / 2}
                        r={r}
                        fill="none"
                        stroke={trackColor}
                        strokeWidth={stroke}
                    />
                    <circle
                        cx={ringSize / 2}
                        cy={ringSize / 2}
                        r={r}
                        fill="none"
                        stroke={ringColor}
                        strokeWidth={stroke}
                        strokeLinecap="butt"
                        strokeDasharray={circumference}
                        strokeDashoffset={circumference * (1 - fraction)}
                        style={{ transition: "stroke-dashoffset 0.25s linear" }}
                    />
                </svg>
                <div
                    style={{
                        position: "absolute",
                        left: "50%",
                        top: "50%",
                        transform: "translate(-50%, -50%)",
                        width: inner,
                        height: inner,
                        borderRadius: "50%",
                        background: innerColor,
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: ringSize * 0.02,
                    }}
                >
                    <span
                        style={{
                            fontSize: ringSize * 0.22,
                            fontWeight: 700,
                            fontVariantNumeric: "tabular-nums",
                            lineHeight: 1,
                        }}
                    >
                        {format(remaining)}
                    </span>
                    <span
                        style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 6,
                            fontSize: ringSize * 0.075,
                            opacity: 0.8,
                        }}
                    >
                        <svg
                            width={ringSize * 0.07}
                            height={ringSize * 0.07}
                            viewBox="0 0 10 10"
                        >
                            {running ? (
                                <g fill="currentColor">
                                    <rect
                                        x="1"
                                        y="1"
                                        width="3"
                                        height="8"
                                        rx="0.6"
                                    />
                                    <rect
                                        x="6"
                                        y="1"
                                        width="3"
                                        height="8"
                                        rx="0.6"
                                    />
                                </g>
                            ) : (
                                <path
                                    d="M2 1 L9 5 L2 9 Z"
                                    fill="currentColor"
                                />
                            )}
                        </svg>
                        {phaseLabel}
                    </span>
                </div>
            </button>

            <div
                style={{
                    position: "absolute",
                    left: 14,
                    right: 14,
                    bottom: 14,
                    height: 36,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                }}
            >
                {video && (
                    <button
                        className="glob-mute"
                        aria-keyshortcuts="M"
                        aria-pressed={muted}
                        onClick={() => setMuted((m) => !m)}
                        aria-label={
                            muted
                                ? "Увімкнути звук відео"
                                : "Вимкнути звук відео"
                        }
                        style={{
                            ...pill("rgba(0,0,0,0.45)", "#fff"),
                            position: "absolute",
                            left: 0,
                            top: "50%",
                            transform: "translateY(-50%)",
                            padding: 8,
                            display: "flex",
                        }}
                    >
                        <svg
                            width="16"
                            height="16"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <path
                                d="M11 5 6 9H2v6h4l5 4V5z"
                                fill="currentColor"
                            />
                            {muted ? (
                                <>
                                    <line x1="22" y1="9" x2="16" y2="15" />
                                    <line x1="16" y1="9" x2="22" y2="15" />
                                </>
                            ) : (
                                <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />
                            )}
                        </svg>
                    </button>
                )}
                {video && (
                    <button
                        className="glob-mute"
                        aria-keyshortcuts="C"
                        aria-pressed={captions}
                        aria-label={
                            captions
                                ? "Вимкнути субтитри звуку"
                                : "Увімкнути субтитри звуку"
                        }
                        onClick={() => setCaptions((c) => !c)}
                        style={{
                            ...pill(
                                captions
                                    ? "rgba(255,255,255,0.9)"
                                    : "rgba(0,0,0,0.45)",
                                captions ? "#1E2321" : "#fff"
                            ),
                            position: "absolute",
                            right: 0,
                            top: "50%",
                            transform: "translateY(-50%)",
                            padding: "6px 9px",
                            fontSize: 11,
                            fontWeight: 700,
                            letterSpacing: 0.5,
                        }}
                    >
                        CC
                    </button>
                )}
                {showEnd && (
                    <button
                        ref={endRef}
                        className="glob-btn"
                        onClick={endEarly}
                        style={pill("#fff", "#1E2321")}
                    >
                        {phase === "focus" ? endLabel : skipLabel}
                    </button>
                )}
            </div>

            {showCaption && (
                <div
                    aria-live="polite"
                    style={{
                        position: "absolute",
                        left: 14,
                        right: 14,
                        bottom: 56,
                        display: "flex",
                        justifyContent: "center",
                        pointerEvents: "none",
                    }}
                >
                    <span
                        style={{
                            background: "rgba(0,0,0,0.7)",
                            color: "#fff",
                            borderRadius: 6,
                            padding: "2px 7px",
                            fontSize: 10,
                            fontWeight: 500,
                            lineHeight: 1.3,
                            textAlign: "center",
                        }}
                    >
                        {soundCaption}
                    </span>
                </div>
            )}

            {confirming && (
                <div
                    ref={dialogRef}
                    role="alertdialog"
                    aria-modal="true"
                    aria-label="Підтвердження дострокового завершення"
                    onKeyDown={onDialogKey}
                    style={{
                        position: "absolute",
                        inset: 0,
                        background: "rgba(0,0,0,0.25)",
                        backdropFilter: "blur(6px)",
                        WebkitBackdropFilter: "blur(6px)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        padding: 20,
                        animation: "glob-fade 0.2s ease-out",
                    }}
                >
                    <div
                        style={{
                            width: "100%",
                            maxWidth: 340,
                            background: cardColor,
                            color: "#1E2321",
                            borderRadius: 24,
                            padding: "22px 22px 18px",
                            boxShadow: "0 12px 40px rgba(0,0,0,0.25)",
                            display: "flex",
                            flexDirection: "column",
                            gap: 8,
                            animation:
                                "glob-pop 0.25s cubic-bezier(0.2, 0.9, 0.3, 1.2)",
                        }}
                    >
                        <div
                            style={{
                                fontSize: 17,
                                fontWeight: 700,
                                lineHeight: 1.25,
                            }}
                        >
                            Завершити сесію достроково?
                        </div>
                        <div
                            style={{
                                fontSize: 13,
                                lineHeight: 1.45,
                                opacity: 0.7,
                            }}
                        >
                            Сесію ще не завершено. Глоб засмутиться, якщо
                            зупинити зараз.
                        </div>
                        <div
                            style={{
                                display: "flex",
                                gap: 8,
                                marginTop: 10,
                                justifyContent: "flex-end",
                            }}
                        >
                            <button
                                onClick={confirmEnd}
                                className="glob-btn-light"
                                style={{
                                    ...pill("#fff", "#1E2321"),
                                    boxShadow:
                                        "inset 0 0 0 1px rgba(30,35,33,0.15)",
                                }}
                            >
                                Завершити
                            </button>
                            <button
                                autoFocus
                                onClick={() => setConfirming(false)}
                                className="glob-btn-light"
                                style={pill("#fff", "#1E2321")}
                            >
                                Повернутись до сесії
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}

addPropertyControls(PomodoroPlayer, {
    video: {
        type: ControlType.File,
        title: "Відео",
        allowedFileTypes: ["mp4", "webm", "mov"],
    },
    poster: { type: ControlType.ResponsiveImage, title: "Обкладинка" },
    endSound: {
        type: ControlType.File,
        title: "Звук кінця",
        allowedFileTypes: ["mp3", "wav", "ogg", "m4a"],
    },
    focusMinutes: {
        type: ControlType.Number,
        title: "Фокус, хв",
        defaultValue: 25,
        min: 0.1,
        max: 90,
        step: 0.1,
    },
    breakMinutes: {
        type: ControlType.Number,
        title: "Перерва, хв",
        defaultValue: 5,
        min: 0.1,
        max: 30,
        step: 0.1,
    },
    videoInBreak: {
        type: ControlType.Boolean,
        title: "Відео в перерві",
        defaultValue: false,
        enabledTitle: "Так",
        disabledTitle: "Ні",
    },
    ringSize: {
        type: ControlType.Number,
        title: "Розмір кола",
        defaultValue: 170,
        min: 80,
        max: 400,
    },
    radius: {
        type: ControlType.Number,
        title: "Заокруглення",
        defaultValue: 32,
        min: 0,
        max: 80,
    },
    ringColor: {
        type: ControlType.Color,
        title: "Колір кільця",
        defaultValue: "#FFFFFF",
    },
    trackColor: {
        type: ControlType.Color,
        title: "Колір доріжки",
        defaultValue: "rgba(0, 0, 0, 0.35)",
    },
    innerColor: {
        type: ControlType.Color,
        title: "Колір центру",
        defaultValue: "#1E2321",
    },
    textColor: {
        type: ControlType.Color,
        title: "Колір тексту",
        defaultValue: "#FFFFFF",
    },
    hoverColor: {
        type: ControlType.Color,
        title: "Кнопка hover",
        defaultValue: "#B3CB5E",
    },
    hoverTextColor: {
        type: ControlType.Color,
        title: "Текст hover",
        defaultValue: "#1E2321",
    },
    cardColor: {
        type: ControlType.Color,
        title: "Колір вікна",
        defaultValue: "#F2FAE4",
    },
    font: {
        type: ControlType.Font,
        title: "Шрифт",
        controls: "basic",
        defaultFontType: "sans-serif",
    },
    shadow: {
        type: ControlType.BoxShadow,
        title: "Тінь",
        defaultValue: "0px 8px 26px 0px rgba(23, 28, 24, 0.15)",
    },
    graceSeconds: {
        type: ControlType.Number,
        title: "Без штрафу, с",
        defaultValue: 10,
        min: 0,
        max: 120,
        step: 1,
    },
    videoAlt: {
        type: ControlType.String,
        title: "Опис відео",
        defaultValue: "Фонове відео: дощ у лісі",
        displayTextArea: true,
    },
    soundCaption: {
        type: ControlType.String,
        title: "Субтитр звуку",
        defaultValue: "[Звук: шум дощу]",
    },
    chimeCaption: {
        type: ControlType.String,
        title: "Субтитр сигналу",
        defaultValue: "[Звуковий сигнал]",
    },
    showCaptions: {
        type: ControlType.Boolean,
        title: "Субтитри",
        defaultValue: true,
        enabledTitle: "Увімк.",
        disabledTitle: "Вимк.",
    },
    endLabel: {
        type: ControlType.String,
        title: "Кнопка завершення",
        defaultValue: "End Session",
    },
    skipLabel: {
        type: ControlType.String,
        title: "Кнопка пропуску",
        defaultValue: "Skip Break",
    },
    onFocusComplete: { type: ControlType.EventHandler },
    onFocusAbort: { type: ControlType.EventHandler },
    onBreakComplete: { type: ControlType.EventHandler },
    onBreakSkip: { type: ControlType.EventHandler },
})
