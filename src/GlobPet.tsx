//Written with the help of Claude. Reviewed by Daryna Halytska
import { useEffect, useRef, useState } from "react"
import type { ComponentType } from "react"
import { addPropertyControls, ControlType } from "framer"
import { kbdButton, ensureFocusStyle } from "./GlobOverrides.tsx"

type Mood = "neutral" | "happy" | "sad"
type Entry = { key: string; mood: "happy" | "sad"; at: number }
type GlobEvent =
    | { type: "focusComplete" }
    | { type: "focusAbort" }
    | { type: "taskDone"; id: string | number }
    | { type: "taskUndone"; id: string | number }
    | { type: "reset" }

const STORAGE_KEY = "glob-mood-v1"
const MAX_ENTRIES = 50

const listeners = new Set<() => void>()
let entries: Entry[] = load()
let pulse = 0

function load(): Entry[] {
    try {
        const raw = window.localStorage.getItem(STORAGE_KEY)
        const parsed = raw ? JSON.parse(raw) : []
        return Array.isArray(parsed) ? parsed : []
    } catch {
        return []
    }
}

function save() {
    try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries))
    } catch {}
}

function emit() {
    save()
    listeners.forEach((l) => l())
}

function moodFrom(list: Entry[], calmMs: number): Mood {
    const now = Date.now()
    for (let i = list.length - 1; i >= 0; i--) {
        const e = list[i]
        if (calmMs > 0 && now - e.at > calmMs) return "neutral"
        return e.mood
    }
    return "neutral"
}

function push(key: string, mood: "happy" | "sad") {
    entries = [
        ...entries.filter((e) => e.key !== key),
        { key, mood, at: Date.now() },
    ].slice(-MAX_ENTRIES)
    pulse++
    emit()
}

function remove(key: string) {
    const next = entries.filter((e) => e.key !== key)
    if (next.length === entries.length) return
    entries = next
    emit()
}

function handle(ev: GlobEvent) {
    if (!ev || typeof ev !== "object") return
    switch (ev.type) {
        case "focusComplete":
            push(`focus-${Date.now()}`, "happy")
            break
        case "focusAbort":
            push(`abort-${Date.now()}`, "sad")
            break
        case "taskDone":
            if (ev.id === undefined || ev.id === null) return
            if (entries.some((e) => e.key === `task-${ev.id}`)) return
            push(`task-${ev.id}`, "happy")
            break
        case "taskUndone":
            if (ev.id === undefined || ev.id === null) return
            remove(`task-${ev.id}`)
            break
        case "reset":
            entries = []
            emit()
            break
    }
}

if (typeof window !== "undefined" && !(window as any).__globMoodBound) {
    ;(window as any).__globMoodBound = true
    window.addEventListener("glob:event", (e: Event) =>
        handle((e as CustomEvent).detail)
    )
    window.addEventListener("storage", (e) => {
        if (e.key !== STORAGE_KEY) return
        entries = load()
        listeners.forEach((l) => l())
    })
}

export function sendGlobEvent(ev: GlobEvent) {
    if (typeof window === "undefined") return
    window.dispatchEvent(new CustomEvent("glob:event", { detail: ev }))
}

export function useGlobMood(calmMinutes = 0): { mood: Mood; pulse: number } {
    const calmMs = calmMinutes * 60000
    const [state, setState] = useState(() => ({
        mood: moodFrom(entries, calmMs),
        pulse,
    }))
    useEffect(() => {
        const update = () =>
            setState({ mood: moodFrom(entries, calmMs), pulse })
        update()
        listeners.add(update)
        const id = calmMs > 0 ? setInterval(update, 30000) : undefined
        return () => {
            listeners.delete(update)
            if (id) clearInterval(id)
        }
    }, [calmMs])
    return state
}

type Clip = "default" | "idleHappy" | "idleSad" | "reactHappy" | "reactSad"

const clips: Clip[] = [
    "default",
    "idleHappy",
    "idleSad",
    "reactHappy",
    "reactSad",
]

const idleOf: Record<Mood, Clip> = {
    neutral: "default",
    happy: "idleHappy",
    sad: "idleSad",
}

const reactOf: Record<"happy" | "sad", Clip> = {
    happy: "reactHappy",
    sad: "reactSad",
}

const moodLabel: Record<Mood, string> = {
    neutral: "спокійний",
    happy: "веселий",
    sad: "сумний",
}

const defaultAlt: Record<Mood, string> = {
    neutral: "Улюбленець Глоб спокійний і чекає на нові завдання",
    happy: "Улюбленець Глоб радіє, бо завдання виконано",
    sad: "Улюбленець Глоб сумує, бо сесію завершено достроково",
}

const srOnly: React.CSSProperties = {
    position: "absolute",
    width: 1,
    height: 1,
    padding: 0,
    margin: -1,
    overflow: "hidden",
    clip: "rect(0 0 0 0)",
    whiteSpace: "nowrap",
    border: 0,
}

/**
 * @framerSupportedLayoutWidth any
 * @framerSupportedLayoutHeight any
 */
export default function GlobPet(props) {
    const {
        calmMinutes = 0,
        speed = 1,
        bounce = true,
        zoom = 1,
        offsetY = 0,
        overlay,
        altNeutral = defaultAlt.neutral,
        altHappy = defaultAlt.happy,
        altSad = defaultAlt.sad,
        style,
    } = props
    const altText: Record<Mood, string> = {
        neutral: altNeutral,
        happy: altHappy,
        sad: altSad,
    }
    const sources: Record<Clip, string> = {
        default: props.defaultFile || props.defaultUrl || "",
        idleHappy: props.idleHappyFile || props.idleHappyUrl || "",
        idleSad: props.idleSadFile || props.idleSadUrl || "",
        reactHappy: props.reactHappyFile || props.reactHappyUrl || "",
        reactSad: props.reactSadFile || props.reactSadUrl || "",
    }
    const missing = clips.filter((c) => !sources[c])
    const { mood, pulse: pulseCount } = useGlobMood(calmMinutes)

    const hostRefs = useRef<Record<Clip, HTMLDivElement | null>>({
        default: null,
        idleHappy: null,
        idleSad: null,
        reactHappy: null,
        reactSad: null,
    })
    const anims = useRef<Partial<Record<Clip, any>>>({})
    const shown = useRef<Mood>(mood)
    const target = useRef<Mood>(mood)
    const busy = useRef(false)
    const gen = useRef(0)
    const [ready, setReady] = useState(false)
    const [failed, setFailed] = useState(false)
    const bumpRef = useRef<HTMLDivElement>(null)
    const lastPulse = useRef(pulseCount)
    const firstMood = useRef(true)
    const [announce, setAnnounce] = useState("")

    useEffect(() => {
        if (firstMood.current) {
            firstMood.current = false
            return
        }
        setAnnounce(altText[mood])
    }, [mood])

    const reduced = () =>
        typeof window !== "undefined" &&
        window.matchMedia?.("(prefers-reduced-motion: reduce)").matches

    const show = (clip: Clip) => {
        ;(Object.keys(hostRefs.current) as Clip[]).forEach((c) => {
            const el = hostRefs.current[c]
            if (el) el.style.visibility = c === clip ? "visible" : "hidden"
            if (c !== clip) anims.current[c]?.pause()
        })
    }

    const loopIdle = (m: Mood) => {
        const clip = idleOf[m]
        const a = anims.current[clip]
        if (!a) return
        show(clip)
        a.setDirection(1)
        if (reduced()) a.goToAndStop(0, true)
        else a.goToAndPlay(0, true)
    }

    const playOnce = (clip: Clip, reverse: boolean) =>
        new Promise<void>((resolve) => {
            const a = anims.current[clip]
            if (!a || reduced()) return resolve()
            const done = () => {
                a.removeEventListener("complete", done)
                resolve()
            }
            a.addEventListener("complete", done)
            show(clip)
            a.setDirection(reverse ? -1 : 1)
            a.goToAndPlay(reverse ? a.totalFrames - 1 : 0, true)
        })

    const settle = async () => {
        if (busy.current) return
        busy.current = true
        const myGen = gen.current
        const alive = {
            get current() {
                return gen.current === myGen
            },
        }
        while (alive.current && shown.current !== target.current) {
            const from = shown.current
            const to = target.current
            if (from !== "neutral") await playOnce(reactOf[from], true)
            if (!alive.current) break
            if (to !== "neutral") {
                if (target.current !== to) {
                    shown.current = "neutral"
                    continue
                }
                await playOnce(reactOf[to], false)
            }
            shown.current = to
        }
        if (alive.current) {
            loopIdle(shown.current)
            busy.current = false
        }
    }

    const sourceKey = clips.map((c) => sources[c]).join("|")

    useEffect(() => {
        const myGen = ++gen.current
        busy.current = false
        setReady(false)
        setFailed(false)
        if (missing.length) return
        let cancelled = false
        ;(async () => {
            try {
                const [mod, ...datas] = await Promise.all([
                    import("lottie-web"),
                    ...clips.map((c) =>
                        fetch(sources[c]).then((r) => {
                            if (!r.ok) throw new Error(c)
                            return r.json()
                        })
                    ),
                ])
                const lottie: any = (mod as any).default || mod
                if (cancelled || gen.current !== myGen) return
                clips.forEach((clip, i) => {
                    const container = hostRefs.current[clip]
                    if (!container) return
                    const isLoop =
                        clip === "default" ||
                        clip === "idleHappy" ||
                        clip === "idleSad"
                    const a = lottie.loadAnimation({
                        container,
                        renderer: "svg",
                        loop: isLoop,
                        autoplay: false,
                        animationData: datas[i],
                        rendererSettings: {
                            preserveAspectRatio: "xMidYMid meet",
                        },
                    })
                    a.setSpeed(speed)
                    anims.current[clip] = a
                })
                shown.current = target.current
                loopIdle(shown.current)
                setReady(true)
            } catch {
                if (!cancelled) setFailed(true)
            }
        })()
        return () => {
            cancelled = true
            gen.current++
            Object.values(anims.current).forEach((a) => a?.destroy())
            anims.current = {}
        }
    }, [sourceKey])

    useEffect(() => {
        Object.values(anims.current).forEach((a) => a?.setSpeed(speed))
    }, [speed])

    useEffect(() => {
        target.current = mood
        if (ready) settle()
    }, [mood, ready])

    useEffect(() => {
        if (pulseCount === lastPulse.current) return
        lastPulse.current = pulseCount
        if (!bounce || reduced() || busy.current) return
        if (target.current !== shown.current) return
        bumpRef.current?.animate(
            [
                { transform: "scale(1)" },
                { transform: "scale(1.06, 0.95)", offset: 0.35 },
                { transform: "scale(0.98, 1.03)", offset: 0.7 },
                { transform: "scale(1)" },
            ],
            { duration: 450, easing: "ease-out" }
        )
    }, [pulseCount])

    return (
        <div
            role="img"
            aria-label={altText[mood]}
            title={altText[mood]}
            style={{
                ...style,
                position: "relative",
                width: "100%",
                height: "100%",
            }}
        >
            <span aria-live="polite" style={srOnly}>
                {announce}
            </span>
            <div
                aria-hidden="true"
                style={{
                    position: "absolute",
                    inset: 0,
                    transform: `translateY(${offsetY}%) scale(${zoom})`,
                    transformOrigin: "50% 50%",
                    pointerEvents: "none",
                }}
            >
                <div
                    ref={bumpRef}
                    style={{
                        position: "absolute",
                        inset: 0,
                        transformOrigin: "50% 90%",
                    }}
                >
                    {clips.map((clip) => (
                        <div
                            key={clip}
                            ref={(el) => {
                                hostRefs.current[clip] = el
                            }}
                            style={{
                                position: "absolute",
                                inset: 0,
                                visibility: "hidden",
                                pointerEvents: "none",
                            }}
                        />
                    ))}
                    {overlay}
                </div>
            </div>
            {(failed || missing.length > 0) && (
                <div
                    style={{
                        position: "absolute",
                        inset: 0,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        textAlign: "center",
                        fontSize: 12,
                        opacity: 0.6,
                        padding: 12,
                    }}
                >
                    {missing.length > 0
                        ? "Додай файли анімацій Глоба в панелі праворуч"
                        : "Не вдалося завантажити анімацію Глоба"}
                </div>
            )}
        </div>
    )
}

const fileControl = (title: string) => ({
    type: ControlType.File,
    title,
    allowedFileTypes: ["json", "lottie"],
})

const urlControl = (title: string, key: string) => ({
    type: ControlType.String,
    title,
    placeholder: "https://…/file.json",
    hidden: (p: any) => Boolean(p[key]),
})

addPropertyControls(GlobPet, {
    defaultFile: fileControl("Default"),
    defaultUrl: urlControl("Default URL", "defaultFile"),
    reactHappyFile: fileControl("React happy"),
    reactHappyUrl: urlControl("React happy URL", "reactHappyFile"),
    idleHappyFile: fileControl("Idle happy"),
    idleHappyUrl: urlControl("Idle happy URL", "idleHappyFile"),
    reactSadFile: fileControl("React sad"),
    reactSadUrl: urlControl("React sad URL", "reactSadFile"),
    idleSadFile: fileControl("Idle sad"),
    idleSadUrl: urlControl("Idle sad URL", "idleSadFile"),
    zoom: {
        type: ControlType.Number,
        title: "Масштаб",
        defaultValue: 1,
        min: 0.5,
        max: 3,
        step: 0.05,
    },
    offsetY: {
        type: ControlType.Number,
        title: "Зсув вниз, %",
        defaultValue: 0,
        min: -50,
        max: 50,
        step: 1,
    },
    calmMinutes: {
        type: ControlType.Number,
        title: "Заспокоєння, хв",
        defaultValue: 0,
        min: 0,
        max: 240,
        step: 1,
        description:
            "Через скільки хвилин без подій Глоб повертається до спокійного стану. 0 означає ніколи.",
    },
    speed: {
        type: ControlType.Number,
        title: "Швидкість",
        defaultValue: 1,
        min: 0.25,
        max: 3,
        step: 0.05,
    },
    altNeutral: {
        type: ControlType.String,
        title: "Alt: спокійний",
        defaultValue: defaultAlt.neutral,
        displayTextArea: true,
    },
    altHappy: {
        type: ControlType.String,
        title: "Alt: радіє",
        defaultValue: defaultAlt.happy,
        displayTextArea: true,
    },
    altSad: {
        type: ControlType.String,
        title: "Alt: сумує",
        defaultValue: defaultAlt.sad,
        displayTextArea: true,
    },
    bounce: {
        type: ControlType.Boolean,
        title: "Підстрибування",
        defaultValue: true,
        enabledTitle: "Так",
        disabledTitle: "Ні",
    },
})

const BAR_INSET = 6

const moodShare: Record<Mood, number> = {
    sad: 25,
    neutral: 60,
    happy: 100,
}

const moodWidth = (m: Mood) => `calc(${moodShare[m]}% - ${BAR_INSET * 2}px)`

export function withMoodBar(Component): ComponentType {
    return (props: any) => {
        const { mood } = useGlobMood()
        return (
            <Component
                {...props}
                role="meter"
                aria-label="Настрій Глоба"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={moodShare[mood]}
                aria-valuetext={`Глоб ${moodLabel[mood]}, настрій ${moodShare[mood]}%`}
                style={{
                    ...props.style,
                    width: moodWidth(mood),
                    maxWidth: `calc(100% - ${BAR_INSET * 2}px)`,
                    transition: "width 0.8s cubic-bezier(0.2, 0.8, 0.2, 1)",
                }}
            />
        )
    }
}

export function withResetGlob(Component): ComponentType {
    return (props: any) => {
        useEffect(ensureFocusStyle, [])
        return (
            <Component
                {...kbdButton(
                    props,
                    () => sendGlobEvent({ type: "reset" }),
                    "Скинути настрій Глоба"
                )}
            />
        )
    }
}
