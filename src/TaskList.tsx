//Written with the help of Claude. Reviewed by Daryna Halytska
import { useState, useEffect, useRef } from "react"
import { createPortal } from "react-dom"
import { addPropertyControls, ControlType } from "framer"
import Task from "./TaskCard.tsx"
import AddTaskForm from "./AddTaskForm.tsx"
import { useGlobUI, setGlobUI, ensureFocusStyle } from "./GlobOverrides.tsx"

const TASKS_KEY = "glob:tasks"
const TASKS_EVENT = "glob:tasks-changed"
const MOOD_KEY = "glob:mood"
const MOOD_EVENT = "glob:mood-changed"

type TaskItem = {
    id: string
    title: string
    description: string
    category: string
    deadline: string | null
    done: boolean
    createdAt: string
}

type MenuState = {
    id: string
    top: number
    left: number
    fromRight?: boolean
    confirming?: boolean
} | null

const MENU_WIDTH = 200
const MENU_GAP = 12
const DONE_SEL = '[data-framer-name="done-btn-1"]'
const MENU_SEL = '[data-framer-name="task-menu-btn-1"]'
const FOCUSABLE =
    'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'

type PendingFocus = { id?: string; kind: "done" | "menu"; index?: number }

function setAttrs(el: HTMLElement, attrs: Record<string, string>) {
    for (const [k, v] of Object.entries(attrs)) {
        if (el.getAttribute(k) !== v) el.setAttribute(k, v)
    }
}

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

function saveTasks(tasks: TaskItem[]) {
    writeJSON(TASKS_KEY, tasks)
    window.dispatchEvent(new CustomEvent(TASKS_EVENT))
}

function changeMood(delta: number, reason: string) {
    const current = readJSON<number>(MOOD_KEY, 50)
    const next = Math.max(0, Math.min(100, current + delta))
    writeJSON(MOOD_KEY, next)
    window.dispatchEvent(
        new CustomEvent(MOOD_EVENT, { detail: { mood: next, reason } })
    )
}

function formatDate(iso: string | null) {
    if (!iso) return "немає"
    const [y, m, d] = iso.split("-")
    if (!y || !m || !d) return iso
    return `${d}.${m}.${y.slice(2)}`
}

function clip(text: string, max: number) {
    if (!text) return ""
    const flat = text.replace(/\s+/g, " ").trim()
    return flat.length > max ? flat.slice(0, max).trimEnd() + "…" : flat
}

function PencilIcon() {
    return (
        <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            aria-hidden="true"
            style={{ flexShrink: 0 }}
        >
            <path
                d="M4 20h4L19 9l-4-4L4 16v4Z"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinejoin="round"
            />
        </svg>
    )
}

function CrossIcon() {
    return (
        <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            aria-hidden="true"
            style={{ flexShrink: 0 }}
        >
            <path
                d="M6 6l12 12M18 6 6 18"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
            />
        </svg>
    )
}

function BackIcon() {
    return (
        <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            aria-hidden="true"
            style={{ flexShrink: 0 }}
        >
            <path
                d="M15 6l-6 6 6 6"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    )
}

/**
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 1280
 */
export default function TaskList(props) {
    const {
        columns = 4,
        columnGap = 32,
        rowGap = 40,
        accent = "#B3C95A",
        textColor = "#1A1E1F",
        errorColor = "#E5484D",
        fontFamily = "Manrope, Inter, system-ui, sans-serif",
        moodStep = 10,
        confirmDelete = true,
        emptyText = "Додайте перше завдання, Глоб чекає, щоб допомогти вам зосередитись.",
        emptyImage,
        categories = ["Робота", "Навчання", "Практика", "Особисте"],
        style,
    } = props

    const ui = useGlobUI()
    const [tasks, setTasks] = useState<TaskItem[]>([])
    const [menu, setMenu] = useState<MenuState>(null)
    const [editing, setEditing] = useState<TaskItem | null>(null)
    const [hoverItem, setHoverItem] = useState<string | null>(null)
    const menuRef = useRef<HTMLDivElement>(null)
    const gridRef = useRef<HTMLDivElement>(null)
    const menuTrigger = useRef<HTMLElement | null>(null)
    const returnFocus = useRef<HTMLElement | null>(null)
    const pendingFocus = useRef<PendingFocus | null>(null)

    const [mounted, setMounted] = useState(false)
    useEffect(() => setMounted(true), [])

    const formOpen = ui.modalOpen || editing !== null

    useEffect(() => {
        const load = () => setTasks(readJSON<TaskItem[]>(TASKS_KEY, []))
        load()
        const onStorage = (e: StorageEvent) => {
            if (e.key === TASKS_KEY) load()
        }
        window.addEventListener(TASKS_EVENT, load)
        window.addEventListener("storage", onStorage)
        return () => {
            window.removeEventListener(TASKS_EVENT, load)
            window.removeEventListener("storage", onStorage)
        }
    }, [])

    useEffect(() => {
        if (!formOpen) return
        const opener =
            returnFocus.current ??
            (document.activeElement as HTMLElement | null)
        returnFocus.current = null
        const prev = document.body.style.overflow
        document.body.style.overflow = "hidden"
        const t = window.setTimeout(() => {
            ;(
                document.getElementById("glob-title") as HTMLInputElement | null
            )?.focus()
        }, 50)
        return () => {
            document.body.style.overflow = prev
            window.clearTimeout(t)
            if (opener && opener.isConnected) {
                window.setTimeout(() => opener.focus(), 0)
            }
        }
    }, [formOpen])

    useEffect(() => {
        ensureFocusStyle()
        const grid = gridRef.current
        if (!grid) {
            if (pendingFocus.current) {
                pendingFocus.current = null
                document.querySelector<HTMLElement>(".glob-empty-btn")?.focus()
            }
            return
        }
        const enhance = () => {
            const cells = Array.from(
                grid.querySelectorAll<HTMLElement>("[data-task-id]")
            )
            cells.forEach((cell) => {
                const title = cell.dataset.taskTitle || "завдання"
                const done = cell.dataset.taskDone === "1"
                const doneBtn = cell.querySelector<HTMLElement>(DONE_SEL)
                const menuBtn = cell.querySelector<HTMLElement>(MENU_SEL)
                if (doneBtn) {
                    setAttrs(doneBtn, {
                        tabindex: "0",
                        role: "button",
                        "data-glob-kbd": "",
                        "aria-pressed": done ? "true" : "false",
                        "aria-label": done
                            ? `Повернути «${title}» до активних`
                            : `Позначити «${title}» виконаним`,
                    })
                }
                if (menuBtn) {
                    setAttrs(menuBtn, {
                        tabindex: "0",
                        role: "button",
                        "data-glob-kbd": "",
                        "aria-haspopup": "menu",
                        "aria-expanded":
                            menu?.id === cell.dataset.taskId ? "true" : "false",
                        "aria-label": `Дії із завданням «${title}»`,
                    })
                }
            })
            const p = pendingFocus.current
            if (!p || cells.length === 0) return
            let cell = p.id
                ? cells.find((c) => c.dataset.taskId === p.id)
                : undefined
            if (!cell && p.index !== undefined) {
                cell = cells[Math.min(p.index, cells.length - 1)]
            }
            const btn = cell?.querySelector<HTMLElement>(
                p.kind === "menu" ? MENU_SEL : DONE_SEL
            )
            if (btn) {
                pendingFocus.current = null
                btn.focus()
            }
        }
        enhance()
        const mo = new MutationObserver(enhance)
        mo.observe(grid, { childList: true, subtree: true })
        return () => mo.disconnect()
    })

    function closeMenu(restore = true) {
        setMenu(null)
        if (!restore) return
        const trigger = menuTrigger.current
        window.setTimeout(() => {
            if (trigger && trigger.isConnected) trigger.focus()
        }, 0)
    }

    useEffect(() => {
        setHoverItem(null)
        if (!menu) return
        menuRef.current?.querySelector("button")?.focus()
        const onDown = (e: MouseEvent) => {
            if (!menuRef.current?.contains(e.target as Node)) setMenu(null)
        }
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape" || e.key === "Tab") {
                e.preventDefault()
                e.stopPropagation()
                closeMenu()
                return
            }
            const items = Array.from(
                menuRef.current?.querySelectorAll<HTMLElement>(
                    '[role="menuitem"]'
                ) ?? []
            )
            if (!items.length) return
            const i = items.indexOf(document.activeElement as HTMLElement)
            let next = -1
            if (e.key === "ArrowDown") next = (i + 1) % items.length
            else if (e.key === "ArrowUp")
                next = (i - 1 + items.length) % items.length
            else if (e.key === "Home") next = 0
            else if (e.key === "End") next = items.length - 1
            if (next < 0) return
            e.preventDefault()
            items[next].focus()
        }
        const close = () => setMenu(null)
        document.addEventListener("mousedown", onDown)
        document.addEventListener("keydown", onKey, true)
        window.addEventListener("scroll", close, true)
        window.addEventListener("resize", close)
        return () => {
            document.removeEventListener("mousedown", onDown)
            document.removeEventListener("keydown", onKey, true)
            window.removeEventListener("scroll", close, true)
            window.removeEventListener("resize", close)
        }
    }, [menu])

    function toggleTask(id: string) {
        const current = readJSON<TaskItem[]>(TASKS_KEY, [])
        const task = current.find((t) => t.id === id)
        if (!task) return
        const nowDone = !task.done
        saveTasks(
            current.map((t) => (t.id === id ? { ...t, done: nowDone } : t))
        )
        changeMood(
            nowDone ? moodStep : -moodStep,
            nowDone ? "task-completed" : "task-reopened"
        )
        window.dispatchEvent(
            new CustomEvent("glob:event", {
                detail: { type: nowDone ? "taskDone" : "taskUndone", id },
            })
        )
    }

    function deleteTask(id: string) {
        const index = visible.findIndex((t) => t.id === id)
        pendingFocus.current = { kind: "done", index: Math.max(0, index) }
        setMenu(null)
        saveTasks(
            readJSON<TaskItem[]>(TASKS_KEY, []).filter((t) => t.id !== id)
        )
    }

    function editTask(id: string) {
        setMenu(null)
        const task = readJSON<TaskItem[]>(TASKS_KEY, []).find(
            (t) => t.id === id
        )
        if (task) {
            returnFocus.current = menuTrigger.current
            setEditing(task)
        }
    }

    function handleCardClick(e: any, id: string, fromKeyboard = false) {
        const target = e.target as HTMLElement
        const menuBtn = target.closest(
            '[data-framer-name="task-menu-btn-1"]'
        ) as HTMLElement | null
        if (menuBtn) {
            e.stopPropagation()
            menuTrigger.current = menuBtn
            if (menu?.id === id) {
                closeMenu(fromKeyboard)
                return
            }
            const cardRect = (
                e.currentTarget as HTMLElement
            ).getBoundingClientRect()
            const btnRect = menuBtn.getBoundingClientRect()
            let left = cardRect.right + MENU_GAP
            const fitsRight = left + MENU_WIDTH <= window.innerWidth - 8
            if (!fitsRight) {
                left = Math.max(8, cardRect.left - MENU_WIDTH - MENU_GAP)
            }
            setMenu({ id, top: btnRect.top, left, fromRight: !fitsRight })
        } else if (target.closest(DONE_SEL)) {
            if (fromKeyboard) {
                pendingFocus.current = {
                    id: ui.filter === "all" ? id : undefined,
                    kind: "done",
                    index: Math.max(
                        0,
                        visible.findIndex((t) => t.id === id)
                    ),
                }
            }
            toggleTask(id)
        }
    }

    function closeForm() {
        setGlobUI({ modalOpen: false })
        setEditing(null)
    }

    const visible = tasks
        .filter((t) =>
            ui.filter === "all"
                ? true
                : ui.filter === "active"
                  ? !t.done
                  : t.done
        )
        .sort((a, b) => Number(a.done) - Number(b.done))

    const itemHandlers = (key: string) => ({
        onMouseEnter: () => setHoverItem(key),
        onMouseLeave: () => setHoverItem((h) => (h === key ? null : h)),
        onFocus: () => setHoverItem(key),
        onBlur: () => setHoverItem((h) => (h === key ? null : h)),
    })

    const menuItem = (key: string, color: string): React.CSSProperties => ({
        display: "flex",
        alignItems: "center",
        gap: 10,
        width: "100%",
        padding: "10px 12px",
        border: "none",
        borderRadius: 10,
        outline: "none",
        background:
            hoverItem === key
                ? `color-mix(in srgb, ${accent} 16%, white)`
                : "transparent",
        transition: "background .15s ease",
        color,
        textAlign: "left",
        fontFamily: "inherit",
        fontSize: 14,
        fontWeight: 500,
        cursor: "pointer",
    })

    const empty =
        ui.filter === "done"
            ? {
                  title: "Виконаних завдань поки немає",
                  text: "Позначте завдання виконаним, і Глоб одразу зрадіє.",
                  action: false,
              }
            : ui.filter === "active" && tasks.length > 0
              ? {
                    title: "Усі завдання виконано!",
                    text: "Глоб задоволений. Можна відпочити або додати нове завдання.",
                    action: true,
                }
              : { title: "Тут поки порожньо", text: emptyText, action: true }

    if (!mounted) {
        return <div style={{ ...style, width: "100%", minHeight: 320 }} />
    }

    return (
        <div style={{ ...style, width: "100%", fontFamily, color: textColor }}>
            <style>{`
                .glob-modal { animation: glob-fade .2s ease both; }
                .glob-modal > [role="dialog"] { animation: glob-pop .25s cubic-bezier(.2,.9,.3,1.2) both; }
                .glob-cell, .glob-empty { animation: glob-in .3s ease both; }
                .glob-empty-btn { transition: background .2s ease, color .2s ease, transform .2s ease; }
                .glob-empty-btn:hover { background: ${accent} !important; color: ${textColor} !important; transform: scale(1.04); }
                .glob-empty-btn:active { transform: scale(.98); }
                .glob-empty-btn:focus-visible { outline: 2px solid ${accent}; outline-offset: 3px; }
                .glob-menu { animation: glob-pop .15s ease both; transform-origin: top center; }
                @keyframes glob-fade { from { opacity: 0; } }
                @keyframes glob-pop { from { opacity: 0; transform: scale(.95); } }
                @keyframes glob-in { from { opacity: 0; transform: translateY(8px); } }
                @media (prefers-reduced-motion: reduce) {
                    .glob-modal, .glob-modal *, .glob-cell, .glob-empty, .glob-menu { animation: none !important; }
                }
            `}</style>

            {visible.length === 0 ? (
                <div
                    className="glob-empty"
                    style={{
                        marginTop: 16,
                        padding: "48px 24px",
                        borderRadius: 32,
                        border: `2px dashed color-mix(in srgb, ${accent} 75%, transparent)`,
                        background: "rgba(255, 255, 255, 0.55)",
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        textAlign: "center",
                        gap: 10,
                    }}
                >
                    {emptyImage?.src && (
                        <img
                            src={emptyImage.src}
                            srcSet={emptyImage.srcSet}
                            alt={
                                emptyImage.alt || "Глоб чекає на перше завдання"
                            }
                            style={{
                                width: 128,
                                height: 128,
                                objectFit: "contain",
                                marginBottom: 6,
                            }}
                        />
                    )}
                    <h3 style={{ margin: 0, fontSize: 22, fontWeight: 700 }}>
                        {empty.title}
                    </h3>
                    <p
                        style={{
                            margin: 0,
                            maxWidth: 440,
                            fontSize: 15,
                            lineHeight: 1.45,
                            opacity: 0.7,
                        }}
                    >
                        {empty.text}
                    </p>
                    {empty.action && (
                        <button
                            type="button"
                            className="glob-empty-btn"
                            onClick={() => setGlobUI({ modalOpen: true })}
                            style={{
                                marginTop: 10,
                                padding: "12px 28px",
                                borderRadius: 999,
                                border: "none",
                                background: textColor,
                                color: "#FFFFFF",
                                fontFamily: "inherit",
                                fontSize: 15,
                                fontWeight: 700,
                                cursor: "pointer",
                            }}
                        >
                            Додати завдання
                        </button>
                    )}
                </div>
            ) : (
                <div
                    ref={gridRef}
                    role="list"
                    aria-label="Список завдань"
                    style={{
                        display: "grid",
                        gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
                        columnGap,
                        rowGap,
                        paddingTop: 8,
                    }}
                >
                    {visible.map((t) => (
                        <div
                            key={t.id}
                            className="glob-cell"
                            role="listitem"
                            data-task-id={t.id}
                            data-task-title={clip(t.title, 40)}
                            data-task-done={t.done ? "1" : "0"}
                            onClickCapture={(e) => handleCardClick(e, t.id)}
                            onKeyDownCapture={(e) => {
                                if (e.key !== "Enter" && e.key !== " ") return
                                const el = e.target as HTMLElement
                                if (!el.closest(`${DONE_SEL}, ${MENU_SEL}`))
                                    return
                                e.preventDefault()
                                handleCardClick(e, t.id, true)
                            }}
                        >
                            <Task
                                style={{ width: "100%" }}
                                variant={t.done ? "done" : "basic"}
                                title={clip(t.title, 40)}
                                description={clip(t.description, 90)}
                                category={t.category}
                                deadline={formatDate(t.deadline)}
                            />
                        </div>
                    ))}
                </div>
            )}

            {menu &&
                typeof document !== "undefined" &&
                createPortal(
                    <div
                        ref={menuRef}
                        role="menu"
                        className="glob-menu"
                        style={{
                            position: "fixed",
                            top: menu.top,
                            left: menu.left,
                            transformOrigin: menu.fromRight
                                ? "top right"
                                : "top left",
                            zIndex: 1001,
                            width: MENU_WIDTH,
                            boxSizing: "border-box",
                            padding: 6,
                            borderRadius: 14,
                            background: "#FFFFFF",
                            boxShadow: "0 12px 32px rgba(26, 30, 31, 0.14)",
                            fontFamily,
                        }}
                    >
                        {menu.confirming ? (
                            <>
                                <p
                                    style={{
                                        margin: 0,
                                        padding: "8px 12px 6px",
                                        fontSize: 13,
                                        opacity: 0.7,
                                    }}
                                >
                                    Видалити це завдання?
                                </p>
                                <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => deleteTask(menu.id)}
                                    {...itemHandlers("confirm")}
                                    style={menuItem("confirm", errorColor)}
                                >
                                    <CrossIcon />
                                    Так, видалити
                                </button>
                                <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => closeMenu()}
                                    {...itemHandlers("cancel")}
                                    style={menuItem("cancel", textColor)}
                                >
                                    <BackIcon />
                                    Скасувати
                                </button>
                            </>
                        ) : (
                            <>
                                <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => editTask(menu.id)}
                                    {...itemHandlers("edit")}
                                    style={menuItem("edit", textColor)}
                                >
                                    <PencilIcon />
                                    Редагувати
                                </button>
                                <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() =>
                                        confirmDelete
                                            ? setMenu({
                                                  ...menu,
                                                  confirming: true,
                                              })
                                            : deleteTask(menu.id)
                                    }
                                    {...itemHandlers("delete")}
                                    style={menuItem("delete", errorColor)}
                                >
                                    <CrossIcon />
                                    Видалити
                                </button>
                            </>
                        )}
                    </div>,
                    document.body
                )}

            {formOpen &&
                typeof document !== "undefined" &&
                createPortal(
                    <div
                        className="glob-modal"
                        onMouseDown={(e) => {
                            if (e.target === e.currentTarget) closeForm()
                        }}
                        onKeyDown={(e) => {
                            if (e.key !== "Tab") return
                            const items = Array.from(
                                (
                                    e.currentTarget as HTMLElement
                                ).querySelectorAll<HTMLElement>(FOCUSABLE)
                            ).filter(
                                (el) =>
                                    !el.hasAttribute("disabled") &&
                                    el.offsetParent !== null
                            )
                            if (!items.length) return
                            const first = items[0]
                            const last = items[items.length - 1]
                            const active = document.activeElement
                            if (e.shiftKey && active === first) {
                                e.preventDefault()
                                last.focus()
                            } else if (!e.shiftKey && active === last) {
                                e.preventDefault()
                                first.focus()
                            }
                        }}
                        style={{
                            position: "fixed",
                            inset: 0,
                            zIndex: 1000,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            padding: 24,
                            background: "rgba(0, 0, 0, 0.4)",
                            fontFamily,
                        }}
                    >
                        <div
                            role="dialog"
                            aria-modal="true"
                            aria-label={
                                editing
                                    ? "Редагування завдання"
                                    : "Нове завдання"
                            }
                            style={{ width: "100%", maxWidth: 720 }}
                        >
                            <AddTaskForm
                                key={editing ? editing.id : "new"}
                                initialTask={editing}
                                accent={accent}
                                errorColor={errorColor}
                                background="#FFFFFF"
                                fieldBackground="#F4F5F1"
                                textColor={textColor}
                                fontFamily={fontFamily}
                                minLength={3}
                                errorText="Назва обов’язкова · щонайменше 3 символи"
                                defaultCategories={categories}
                                onCreate={closeForm}
                                onCancel={closeForm}
                            />
                        </div>
                    </div>,
                    document.body
                )}
        </div>
    )
}

addPropertyControls(TaskList, {
    columns: {
        type: ControlType.Number,
        title: "Колонок",
        defaultValue: 4,
        min: 1,
        max: 6,
        step: 1,
        displayStepper: true,
    },
    columnGap: {
        type: ControlType.Number,
        title: "Відступ по X",
        defaultValue: 32,
        min: 0,
        max: 100,
    },
    rowGap: {
        type: ControlType.Number,
        title: "Відступ по Y",
        defaultValue: 40,
        min: 0,
        max: 100,
    },
    accent: {
        type: ControlType.Color,
        title: "Акцент форми",
        defaultValue: "#B3C95A",
    },
    textColor: {
        type: ControlType.Color,
        title: "Текст",
        defaultValue: "#1A1E1F",
    },
    errorColor: {
        type: ControlType.Color,
        title: "Помилка",
        defaultValue: "#E5484D",
    },
    fontFamily: {
        type: ControlType.String,
        title: "Шрифт",
        defaultValue: "Manrope, Inter, system-ui, sans-serif",
    },
    moodStep: {
        type: ControlType.Number,
        title: "+ настрій",
        defaultValue: 10,
        min: 0,
        max: 50,
        step: 1,
        displayStepper: true,
    },
    confirmDelete: {
        type: ControlType.Boolean,
        title: "Підтвердж. видалення",
        defaultValue: true,
    },
    emptyText: {
        type: ControlType.String,
        title: "Порожній список",
        defaultValue:
            "Додайте перше завдання. Глоб чекає, щоб допомогти вам зосередитись.",
    },
    emptyImage: {
        type: ControlType.ResponsiveImage,
        title: "Картинка (порожньо)",
    },
    categories: {
        type: ControlType.Array,
        title: "Категорії",
        control: { type: ControlType.String },
        defaultValue: ["Робота", "Навчання", "Практика", "Особисте"],
    },
})
