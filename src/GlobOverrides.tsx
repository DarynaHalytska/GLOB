//Written with the help of Claude. Reviewed by Daryna Halytska
import { useEffect, useRef, useState } from "react"
import type { ComponentType } from "react"

export type Filter = "all" | "active" | "done"
export type GlobUI = { filter: Filter; modalOpen: boolean }

const UI_EVENT = "glob:ui-changed"
const DEFAULT_UI: GlobUI = { filter: "all", modalOpen: false }
const FOCUS_STYLE_ID = "glob-kbd-style"

function getUI(): GlobUI {
    if (typeof window === "undefined") return DEFAULT_UI
    const w = window as any
    if (!w.__globUI) w.__globUI = { ...DEFAULT_UI }
    return w.__globUI
}

export function setGlobUI(patch: Partial<GlobUI>) {
    if (typeof window === "undefined") return
    const w = window as any
    w.__globUI = { ...getUI(), ...patch }
    window.dispatchEvent(new CustomEvent(UI_EVENT))
}

export function useGlobUI(): GlobUI {
    const [ui, setUi] = useState<GlobUI>(DEFAULT_UI)
    useEffect(() => {
        const update = () => setUi({ ...getUI() })
        update()
        window.addEventListener(UI_EVENT, update)
        return () => window.removeEventListener(UI_EVENT, update)
    }, [])
    return ui
}

export function ensureFocusStyle() {
    if (typeof document === "undefined") return
    if (document.getElementById(FOCUS_STYLE_ID)) return
    const el = document.createElement("style")
    el.id = FOCUS_STYLE_ID
    el.textContent = `
        [data-glob-kbd]:focus { outline: none; }
        [data-glob-kbd]:focus-visible {
            outline: 2px solid #1A1E1F !important;
            outline-offset: 3px !important;
            box-shadow: 0 0 0 5px rgba(179, 201, 90, 0.55) !important;
        }
    `
    document.head.appendChild(el)
}

export function isTypingTarget(target: EventTarget | null) {
    const el = target as HTMLElement | null
    if (!el || !el.closest) return false
    return !!el.closest(
        'input, textarea, select, [contenteditable=""], [contenteditable="true"]'
    )
}

export function isDialogOpen() {
    if (typeof document === "undefined") return false
    return !!document.querySelector(
        '[aria-modal="true"], [role="alertdialog"], [role="menu"]'
    )
}

export function useHotkey(
    keys: string[],
    handler: (e: KeyboardEvent) => void,
    enabled = true
) {
    const ref = useRef(handler)
    ref.current = handler
    const keyList = keys.join("|")
    useEffect(() => {
        if (!enabled) return
        const list = keyList.split("|")
        const onKey = (e: KeyboardEvent) => {
            if (e.defaultPrevented || e.repeat) return
            if (e.ctrlKey || e.metaKey || e.altKey) return
            if (isTypingTarget(e.target)) return
            if (isDialogOpen()) return
            const hit =
                list.includes(e.key.toLowerCase()) || list.includes(e.code)
            if (!hit) return
            ref.current(e)
        }
        window.addEventListener("keydown", onKey)
        return () => window.removeEventListener("keydown", onKey)
    }, [keyList, enabled])
}

export function kbdButton(
    props: any,
    onActivate: () => void,
    label?: string
): any {
    return {
        ...props,
        tabIndex: 0,
        role: "button",
        "data-glob-kbd": "",
        "aria-label": label ?? props["aria-label"],
        onClick: () => onActivate(),
        onKeyDown: (e: any) => {
            props.onKeyDown?.(e)
            if (e.defaultPrevented) return
            if (e.key === "Enter" || e.key === " ") {
                e.preventDefault()
                onActivate()
            }
        },
        style: { ...props.style, cursor: "pointer" },
    }
}

export function withAddTask(Component): ComponentType {
    return (props: any) => {
        const open = () => setGlobUI({ modalOpen: true })
        useEffect(ensureFocusStyle, [])
        useHotkey(["n", "т", "KeyN"], (e) => {
            e.preventDefault()
            open()
        })
        return (
            <Component
                {...kbdButton(props, open, "Додати завдання (клавіша N)")}
                aria-haspopup="dialog"
            />
        )
    }
}

const FILTER_KEYS: Record<Filter, string[]> = {
    all: ["1", "Digit1"],
    active: ["2", "Digit2"],
    done: ["3", "Digit3"],
}

const FILTER_LABELS: Record<Filter, string> = {
    all: "Усі завдання",
    active: "Активні завдання",
    done: "Виконані завдання",
}

function makeFilterOverride(filter: Filter) {
    return function (Component): ComponentType {
        return (props: any) => {
            const ui = useGlobUI()
            const active = ui.filter === filter
            const select = () => setGlobUI({ filter })
            useEffect(ensureFocusStyle, [])
            useHotkey(FILTER_KEYS[filter], select)
            const base = kbdButton(
                props,
                select,
                `${FILTER_LABELS[filter]} (клавіша ${FILTER_KEYS[filter][0]})`
            )
            return (
                <Component
                    {...base}
                    aria-pressed={active}
                    style={{
                        ...base.style,
                        opacity: active ? 1 : 0.55,
                        transition: "opacity 0.2s ease",
                    }}
                />
            )
        }
    }
}

export function withFilterAll(Component): ComponentType {
    return makeFilterOverride("all")(Component)
}

export function withFilterActive(Component): ComponentType {
    return makeFilterOverride("active")(Component)
}

export function withFilterDone(Component): ComponentType {
    return makeFilterOverride("done")(Component)
}

const CREDITS_STYLE_ID = "glob-credits-style"
const CREDITS_URL = "https://pixabay.com"
const NOTE_ICON = `url("data:image/svg+xml,${encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#1A1E1F" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>'
)}")`

function ensureCreditsStyle() {
    ensureFocusStyle()
    if (typeof document === "undefined") return
    if (document.getElementById(CREDITS_STYLE_ID)) return
    const el = document.createElement("style")
    el.id = CREDITS_STYLE_ID
    el.textContent = `
        [data-glob-credits] {
            display: inline-flex !important;
            flex-direction: row !important;
            align-items: center !important;
            justify-content: center !important;
            gap: 8px;
            padding: 6px 14px 6px 6px !important;
            border-radius: 999px !important;
            background: rgba(255, 255, 255, 0.7) !important;
            border: 1px solid rgba(179, 201, 90, 0.55);
            box-shadow: 0 4px 14px rgba(23, 28, 24, 0.06);
            backdrop-filter: blur(6px);
            -webkit-backdrop-filter: blur(6px);
            cursor: pointer;
            transition: background 0.2s ease, border-color 0.2s ease, transform 0.2s ease, box-shadow 0.2s ease;
        }
        [data-glob-credits]::before {
            content: "";
            flex-shrink: 0;
            width: 22px;
            height: 22px;
            border-radius: 50%;
            background: #B3C95A ${NOTE_ICON} center / 12px no-repeat;
        }
        [data-glob-credits] p {
            font-size: 12px !important;
            font-weight: 500 !important;
            letter-spacing: 0.02em !important;
            color: rgba(26, 30, 31, 0.72) !important;
            white-space: nowrap;
            margin: 0 !important;
        }
        [data-glob-credits]:hover {
            background: #FFFFFF !important;
            border-color: #B3C95A;
            box-shadow: 0 6px 18px rgba(23, 28, 24, 0.1);
            transform: translateY(-1px);
        }
        [data-glob-credits]:hover p { color: #1A1E1F !important; }
        @media (prefers-reduced-motion: reduce) {
            [data-glob-credits], [data-glob-credits]:hover { transition: none; transform: none; }
        }
    `
    document.head.appendChild(el)
}

export function withCredits(Component): ComponentType {
    return (props: any) => {
        useEffect(ensureCreditsStyle, [])
        const open = () => window.open(CREDITS_URL, "_blank", "noopener")
        const base = kbdButton(
            props,
            open,
            "Відео та звуки: Pixabay. Відкрити сайт Pixabay у новій вкладці"
        )
        return (
            <Component
                {...base}
                role="link"
                data-glob-credits=""
                title="Відкрити Pixabay"
            />
        )
    }
}
