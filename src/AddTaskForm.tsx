//Written with the help of Claude. Reviewed by Daryna Halytska
import { useState, useEffect, useRef } from "react"
import { addPropertyControls, ControlType } from "framer"
import { LeafIcon } from "./Art.tsx"
import { DIFF, logTaskAdded, type Difficulty, type Subtask } from "./game.ts"

const TASKS_KEY = "glob:tasks"
const TASKS_EVENT = "glob:tasks-changed"
const CATEGORY_LIST_KEY = "glob:category-list"
const OLD_CATEGORIES_KEY = "glob:categories"

type Task = {
    id: string
    title: string
    description: string
    category: string
    deadline: string | null
    done: boolean
    createdAt: string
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

function todayISO() {
    const d = new Date()
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
    return d.toISOString().slice(0, 10)
}

function makeId() {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

function sameName(a: string, b: string) {
    return a.trim().toLowerCase() === b.trim().toLowerCase()
}

function loadCategories(defaults: string[]): string[] {
    const stored = readJSON<string[] | null>(CATEGORY_LIST_KEY, null)
    if (stored && stored.length > 0) return stored
    const merged: string[] = []
    for (const c of [
        ...defaults,
        ...readJSON<string[]>(OLD_CATEGORIES_KEY, []),
    ]) {
        if (c && !merged.some((m) => sameName(m, c))) merged.push(c)
    }
    writeJSON(CATEGORY_LIST_KEY, merged)
    return merged
}

function PencilIcon() {
    return (
        <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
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
        <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
            <path
                d="M6 6l12 12M18 6 6 18"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
            />
        </svg>
    )
}

function CheckIcon() {
    return (
        <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
            <path
                d="m5 12 5 5 9-10"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    )
}

function ChevronIcon({ open }: { open: boolean }) {
    return (
        <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            aria-hidden="true"
            style={{
                transition: "transform .2s ease",
                transform: open ? "rotate(180deg)" : "none",
            }}
        >
            <path
                d="m6 9 6 6 6-6"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    )
}

/**
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 720
 */
export default function AddTaskForm(props) {
    const {
        accent = "#B3C95A",
        errorColor = "#E5484D",
        background = "#FFFFFF",
        fieldBackground = "#F4F5F1",
        textColor = "#1A1E1F",
        fontFamily = "Manrope, Inter, system-ui, sans-serif",
        minLength = 3,
        titleMaxLength = 60,
        categoryMaxLength = 24,
        errorText = "Назва обов’язкова · щонайменше 3 символи",
        defaultCategories = ["Робота", "Навчання", "Практика", "Особисте"],
        onCreate,
        onCancel,
        initialTask,
        style,
    } = props

    const isEdit = Boolean(initialTask)

    const [title, setTitle] = useState<string>(initialTask?.title ?? "")
    const [description, setDescription] = useState<string>(
        initialTask?.description ?? ""
    )
    const [categories, setCategories] = useState<string[]>(defaultCategories)
    const [category, setCategory] = useState<string>(
        initialTask?.category ?? defaultCategories?.[0] ?? ""
    )
    const [deadline, setDeadline] = useState<string>(
        initialTask ? (initialTask.deadline ?? "") : todayISO()
    )
    const [submitted, setSubmitted] = useState(false)
    const [difficulty, setDifficulty] = useState<Difficulty>(initialTask?.difficulty ?? "easy")
    const [subtasks, setSubtasks] = useState<Subtask[]>(initialTask?.subtasks ?? [])
    const [newSub, setNewSub] = useState("")
    const addSub = () => {
        const t = newSub.trim()
        if (!t) return
        setSubtasks((list) => [...list, { id: makeId(), title: t.slice(0, 80), done: false }])
        setNewSub("")
    }

    const [listOpen, setListOpen] = useState(false)
    const [editingCat, setEditingCat] = useState<string | null>(null)
    const [editValue, setEditValue] = useState("")
    const [addingNew, setAddingNew] = useState(false)
    const [newValue, setNewValue] = useState("")
    const [catMessage, setCatMessage] = useState("")

    const titleRef = useRef<HTMLInputElement>(null)
    const pickerRef = useRef<HTMLDivElement>(null)
    const triggerRef = useRef<HTMLButtonElement>(null)

    useEffect(() => {
        const list = loadCategories(defaultCategories)
        setCategories(list)
        if (!initialTask)
            setCategory((c) =>
                list.some((x) => x === c) ? c : (list[0] ?? "")
            )
    }, [])

    useEffect(() => {
        if (!listOpen) return
        const onDown = (e: MouseEvent) => {
            if (!pickerRef.current?.contains(e.target as Node)) closeList()
        }
        document.addEventListener("mousedown", onDown)
        return () => document.removeEventListener("mousedown", onDown)
    }, [listOpen])

    const shownCategories =
        category && !categories.some((c) => c === category)
            ? [...categories, category]
            : categories

    const titleValid = title.trim().length >= minLength
    const showError = submitted && !titleValid

    function closeList() {
        setListOpen(false)
        setEditingCat(null)
        setAddingNew(false)
        setNewValue("")
        setCatMessage("")
    }

    function saveCategoryList(next: string[]) {
        setCategories(next)
        writeJSON(CATEGORY_LIST_KEY, next)
    }

    function addCategory() {
        const name = newValue.trim()
        if (!name) {
            setAddingNew(false)
            return
        }
        const existing = categories.find((c) => sameName(c, name))
        if (!existing) saveCategoryList([...categories, name])
        setCategory(existing ?? name)
        closeList()
        triggerRef.current?.focus()
    }

    function renameCategory(oldName: string) {
        const name = editValue.trim()
        if (!name || name === oldName) {
            setEditingCat(null)
            return
        }
        if (categories.some((c) => c !== oldName && sameName(c, name))) {
            setCatMessage("Така категорія вже є")
            return
        }
        saveCategoryList(categories.map((c) => (c === oldName ? name : c)))
        if (category === oldName) setCategory(name)
        const tasks = readJSON<Task[]>(TASKS_KEY, [])
        if (tasks.some((t) => t.category === oldName)) {
            writeJSON(
                TASKS_KEY,
                tasks.map((t) =>
                    t.category === oldName ? { ...t, category: name } : t
                )
            )
            window.dispatchEvent(new CustomEvent(TASKS_EVENT))
        }
        setEditingCat(null)
        setCatMessage("")
    }

    function deleteCategory(name: string) {
        if (categories.length <= 1) {
            setCatMessage("Має лишитися хоча б одна категорія")
            return
        }
        const next = categories.filter((c) => c !== name)
        saveCategoryList(next)
        if (category === name) setCategory(next[0])
        setCatMessage("")
    }

    function reset() {
        setTitle("")
        setDescription("")
        setCategory(categories[0] ?? "")
        setDeadline(todayISO())
        setDifficulty("easy")
        setSubtasks([])
        setNewSub("")
        setSubmitted(false)
        closeList()
    }

    function handleSave() {
        setSubmitted(true)
        if (!titleValid) {
            titleRef.current?.focus()
            return
        }
        const tasks = readJSON<Task[]>(TASKS_KEY, [])
        let task: Task
        if (initialTask) {
            task = {
                ...initialTask,
                title: title.trim(),
                description: description.trim(),
                category,
                deadline: deadline || null,
                difficulty,
                subtasks,
            }
            writeJSON(
                TASKS_KEY,
                tasks.map((t) => (t.id === task.id ? task : t))
            )
        } else {
            task = {
                id: makeId(),
                title: title.trim(),
                description: description.trim(),
                category,
                deadline: deadline || null,
                done: false,
                createdAt: new Date().toISOString(),
                doneAt: null,
                difficulty,
                subtasks,
            }
            writeJSON(TASKS_KEY, [...tasks, task])
            logTaskAdded()
        }
        if (typeof window !== "undefined") {
            window.dispatchEvent(new CustomEvent(TASKS_EVENT, { detail: task }))
        }
        reset()
        onCreate?.()
    }

    function handleCancel() {
        reset()
        onCancel?.()
    }

    const cssVars = {
        "--accent": accent,
        "--error": errorColor,
        "--field": fieldBackground,
        "--text": textColor,
    } as React.CSSProperties

    const label: React.CSSProperties = {
        display: "block",
        fontSize: 13,
        fontWeight: 600,
        marginBottom: 8,
    }

    const field: React.CSSProperties = {
        width: "100%",
        boxSizing: "border-box",
        padding: "12px 14px",
        borderRadius: 12,
        border: "1.5px solid transparent",
        background: "var(--field)",
        color: "var(--text)",
        fontFamily: "inherit",
        fontSize: 14,
        outline: "none",
        transition: "border-color 0.2s ease, box-shadow 0.2s ease",
    }

    const dot = (
        <span
            aria-hidden="true"
            style={{
                width: 8,
                height: 8,
                borderRadius: "50%",
                background: "var(--accent)",
                flexShrink: 0,
            }}
        />
    )

    const iconBtn: React.CSSProperties = {
        display: "grid",
        placeItems: "center",
        width: 28,
        height: 28,
        flexShrink: 0,
        border: "none",
        borderRadius: 8,
        background: "transparent",
        color: "var(--text)",
        cursor: "pointer",
    }

    return (
        <div
            className="glob-atf"
            style={{
                ...style,
                ...cssVars,
                boxSizing: "border-box",
                width: "100%",
                background,
                color: textColor,
                fontFamily,
                borderRadius: 24,
                padding: 24,
                display: "flex",
                flexDirection: "column",
                gap: 18,
            }}
            onKeyDown={(e) => {
                if (e.key === "Escape") handleCancel()
            }}
        >
            <style>{`
                .glob-atf input::placeholder,
                .glob-atf textarea::placeholder { color: color-mix(in srgb, var(--text) 40%, transparent); }
                .glob-atf .glob-field:focus-visible { border-color: var(--accent); }
                .glob-atf .glob-title.is-error,
                .glob-atf .glob-title.is-error:focus-visible {
                    border-color: var(--error);
                    box-shadow: 0 0 0 4px color-mix(in srgb, var(--error) 18%, transparent);
                }
                .glob-atf .glob-btn { transition: transform .2s ease, background .2s ease, color .2s ease; cursor: pointer; }
                .glob-atf .glob-btn:hover { background: var(--accent) !important; color: var(--text) !important; transform: scale(1.04); }
                .glob-atf .glob-btn:active { transform: scale(.98); }
                .glob-atf .glob-btn:focus-visible,
                .glob-atf .glob-icon:focus-visible,
                .glob-atf .glob-opt:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }

                .glob-atf .glob-list { animation: glob-list-in .15s ease both; }
                @keyframes glob-list-in { from { opacity: 0; transform: translateY(-4px); } }
                .glob-atf .glob-row { border-radius: 10px; transition: background .15s ease; }
                .glob-atf .glob-row:hover,
                .glob-atf .glob-row:focus-within { background: color-mix(in srgb, var(--accent) 16%, white); }
                .glob-atf .glob-row.is-selected { background: color-mix(in srgb, var(--accent) 28%, white); }
                .glob-atf .glob-row .glob-icon { opacity: 0; transition: opacity .15s ease, background .15s ease; }
                .glob-atf .glob-row:hover .glob-icon,
                .glob-atf .glob-row:focus-within .glob-icon { opacity: .55; }
                .glob-atf .glob-row .glob-icon:hover { opacity: 1; background: rgba(0,0,0,.06); }
                .glob-atf .glob-row .glob-icon.is-danger:hover { color: var(--error); }

                @media (prefers-reduced-motion: reduce) {
                    .glob-atf * { transition: none !important; animation: none !important; }
                }
            `}</style>

            <div>
                <label htmlFor="glob-title" style={label}>
                    Назва завдання
                </label>
                <input
                    id="glob-title"
                    ref={titleRef}
                    className={`glob-field glob-title${showError ? " is-error" : ""}`}
                    type="text"
                    value={title}
                    placeholder="Введіть значення"
                    maxLength={titleMaxLength}
                    aria-invalid={showError}
                    aria-describedby={
                        showError ? "glob-title-error" : undefined
                    }
                    onChange={(e) => setTitle(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === "Enter") {
                            e.preventDefault()
                            handleSave()
                        }
                    }}
                    style={{
                        ...field,
                        background: "#FFFFFF",
                        borderColor: "var(--accent)",
                    }}
                />
                {showError && (
                    <div
                        id="glob-title-error"
                        role="alert"
                        style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 6,
                            marginTop: 6,
                            fontSize: 12,
                            color: "var(--error)",
                        }}
                    >
                        <svg
                            width="14"
                            height="14"
                            viewBox="0 0 24 24"
                            aria-hidden="true"
                        >
                            <path
                                d="M12 3 2 21h20L12 3Z"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinejoin="round"
                            />
                            <path
                                d="M12 10v5M12 17.5v.5"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                            />
                        </svg>
                        {errorText}
                    </div>
                )}
            </div>

            <div>
                <label htmlFor="glob-description" style={label}>
                    Опис
                </label>
                <textarea
                    id="glob-description"
                    className="glob-field"
                    value={description}
                    placeholder="Додай деталі, щоб легше було почати…"
                    onChange={(e) => setDescription(e.target.value)}
                    rows={3}
                    style={{
                        ...field,
                        resize: "vertical",
                        minHeight: 88,
                        lineHeight: 1.4,
                    }}
                />
            </div>

            <div
                ref={pickerRef}
                style={{ position: "relative" }}
                onKeyDown={(e) => {
                    if (e.key === "Escape" && listOpen) {
                        e.stopPropagation()
                        closeList()
                        triggerRef.current?.focus()
                    }
                }}
            >
                <span id="glob-category-label" style={label}>
                    Категорія
                </span>
                <button
                    ref={triggerRef}
                    type="button"
                    className="glob-field"
                    aria-haspopup="true"
                    aria-expanded={listOpen}
                    aria-labelledby="glob-category-label"
                    onClick={() => (listOpen ? closeList() : setListOpen(true))}
                    style={{
                        ...field,
                        display: "flex",
                        alignItems: "center",
                        gap: 10,
                        textAlign: "left",
                        cursor: "pointer",
                        borderColor: listOpen ? "var(--accent)" : "transparent",
                    }}
                >
                    {dot}
                    <span style={{ flex: 1 }}>
                        {category || "Оберіть категорію"}
                    </span>
                    <ChevronIcon open={listOpen} />
                </button>

                {listOpen && (
                    <div
                        className="glob-list"
                        style={{
                            position: "absolute",
                            left: 0,
                            right: 0,
                            top: "100%",
                            marginTop: 6,
                            zIndex: 20,
                            padding: 6,
                            borderRadius: 14,
                            background: "#FFFFFF",
                            boxShadow: "0 12px 32px rgba(26, 30, 31, 0.14)",
                            maxHeight: 280,
                            overflowY: "auto",
                        }}
                    >
                        {shownCategories.map((c) => {
                            const selected = c === category
                            if (editingCat === c) {
                                return (
                                    <div
                                        key={c}
                                        style={{
                                            display: "flex",
                                            gap: 6,
                                            padding: 4,
                                            alignItems: "center",
                                        }}
                                    >
                                        <input
                                            autoFocus
                                            className="glob-field"
                                            value={editValue}
                                            maxLength={categoryMaxLength}
                                            aria-label={`Нова назва для категорії «${c}»`}
                                            onChange={(e) => {
                                                setEditValue(
                                                    e.target.value.slice(
                                                        0,
                                                        categoryMaxLength
                                                    )
                                                )
                                                setCatMessage("")
                                            }}
                                            onKeyDown={(e) => {
                                                if (e.key === "Enter") {
                                                    e.preventDefault()
                                                    renameCategory(c)
                                                }
                                                if (e.key === "Escape") {
                                                    e.stopPropagation()
                                                    setEditingCat(null)
                                                    setCatMessage("")
                                                }
                                            }}
                                            style={{
                                                ...field,
                                                padding: "8px 12px",
                                            }}
                                        />
                                        <button
                                            type="button"
                                            className="glob-btn"
                                            onClick={() => renameCategory(c)}
                                            style={{
                                                flexShrink: 0,
                                                padding: "8px 14px",
                                                borderRadius: 10,
                                                border: "none",
                                                background: "var(--text)",
                                                color: "#FFFFFF",
                                                fontFamily: "inherit",
                                                fontSize: 13,
                                                fontWeight: 600,
                                            }}
                                        >
                                            Зберегти
                                        </button>
                                    </div>
                                )
                            }
                            return (
                                <div
                                    key={c}
                                    className={`glob-row${selected ? " is-selected" : ""}`}
                                    style={{
                                        display: "flex",
                                        alignItems: "center",
                                        gap: 2,
                                        paddingRight: 6,
                                    }}
                                >
                                    <button
                                        type="button"
                                        className="glob-opt"
                                        aria-pressed={selected}
                                        onClick={() => {
                                            setCategory(c)
                                            closeList()
                                            triggerRef.current?.focus()
                                        }}
                                        style={{
                                            flex: 1,
                                            display: "flex",
                                            alignItems: "center",
                                            gap: 10,
                                            padding: "10px 12px",
                                            border: "none",
                                            borderRadius: 10,
                                            background: "transparent",
                                            color: "var(--text)",
                                            fontFamily: "inherit",
                                            fontSize: 14,
                                            fontWeight: selected ? 600 : 500,
                                            textAlign: "left",
                                            cursor: "pointer",
                                        }}
                                    >
                                        {dot}
                                        <span style={{ flex: 1 }}>{c}</span>
                                        {selected && <CheckIcon />}
                                    </button>
                                    <button
                                        type="button"
                                        className="glob-icon"
                                        aria-label={`Перейменувати категорію «${c}»`}
                                        title="Перейменувати"
                                        onClick={() => {
                                            setEditingCat(c)
                                            setEditValue(c)
                                            setAddingNew(false)
                                            setCatMessage("")
                                        }}
                                        style={iconBtn}
                                    >
                                        <PencilIcon />
                                    </button>
                                    <button
                                        type="button"
                                        className="glob-icon is-danger"
                                        aria-label={`Видалити категорію «${c}»`}
                                        title="Видалити"
                                        onClick={() => deleteCategory(c)}
                                        style={iconBtn}
                                    >
                                        <CrossIcon />
                                    </button>
                                </div>
                            )
                        })}

                        {catMessage && (
                            <p
                                role="alert"
                                style={{
                                    margin: "4px 12px",
                                    fontSize: 12,
                                    color: "var(--error)",
                                }}
                            >
                                {catMessage}
                            </p>
                        )}

                        <div
                            style={{
                                height: 1,
                                margin: "6px 4px",
                                background:
                                    "color-mix(in srgb, var(--text) 8%, transparent)",
                            }}
                        />

                        {addingNew ? (
                            <div
                                style={{
                                    display: "flex",
                                    gap: 6,
                                    padding: 4,
                                    alignItems: "center",
                                }}
                            >
                                <input
                                    autoFocus
                                    className="glob-field"
                                    value={newValue}
                                    maxLength={categoryMaxLength}
                                    placeholder={`Назва категорії (до ${categoryMaxLength} символів)`}
                                    aria-label="Назва нової категорії"
                                    onChange={(e) =>
                                        setNewValue(
                                            e.target.value.slice(
                                                0,
                                                categoryMaxLength
                                            )
                                        )
                                    }
                                    onKeyDown={(e) => {
                                        if (e.key === "Enter") {
                                            e.preventDefault()
                                            addCategory()
                                        }
                                        if (e.key === "Escape") {
                                            e.stopPropagation()
                                            setAddingNew(false)
                                            setNewValue("")
                                        }
                                    }}
                                    style={{ ...field, padding: "8px 12px" }}
                                />
                                <button
                                    type="button"
                                    className="glob-btn"
                                    onClick={addCategory}
                                    style={{
                                        flexShrink: 0,
                                        padding: "8px 14px",
                                        borderRadius: 10,
                                        border: "none",
                                        background: "var(--text)",
                                        color: "#FFFFFF",
                                        fontFamily: "inherit",
                                        fontSize: 13,
                                        fontWeight: 600,
                                    }}
                                >
                                    Додати
                                </button>
                            </div>
                        ) : (
                            <button
                                type="button"
                                className="glob-opt glob-row"
                                onClick={() => {
                                    setAddingNew(true)
                                    setEditingCat(null)
                                    setCatMessage("")
                                }}
                                style={{
                                    width: "100%",
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 10,
                                    padding: "10px 12px",
                                    border: "none",
                                    background: "transparent",
                                    color: "var(--text)",
                                    fontFamily: "inherit",
                                    fontSize: 14,
                                    fontWeight: 600,
                                    textAlign: "left",
                                    cursor: "pointer",
                                }}
                            >
                                <span
                                    aria-hidden="true"
                                    style={{ width: 8, textAlign: "center" }}
                                >
                                    +
                                </span>
                                Нова категорія
                            </button>
                        )}
                    </div>
                )}
            </div>

            <div>
                <span style={label}>Складність</span>
                <div role="radiogroup" aria-label="Складність" style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8 }}>
                    {(Object.keys(DIFF) as Difficulty[]).map((d) => {
                        const on = difficulty === d
                        return (
                            <button
                                key={d}
                                type="button"
                                role="radio"
                                aria-checked={on}
                                className="glob-diff"
                                onClick={() => setDifficulty(d)}
                                style={{
                                    padding: "10px 6px",
                                    borderRadius: 14,
                                    border: `2px solid ${on ? DIFF[d].color : "transparent"}`,
                                    background: on ? `color-mix(in srgb, ${DIFF[d].color} 18%, white)` : "var(--field)",
                                    color: "var(--text)",
                                    fontFamily: "inherit",
                                    cursor: "pointer",
                                    display: "flex",
                                    flexDirection: "column",
                                    alignItems: "center",
                                    gap: 2,
                                }}
                            >
                                <span style={{ fontSize: 14, fontWeight: 700 }}>
                                    {d === "boss" ? "⚔ " : ""}
                                    {DIFF[d].label}
                                </span>
                                <span style={{ fontSize: 11, opacity: 0.65, fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 3 }}>+{DIFF[d].xp} XP · +{DIFF[d].leaves} <LeafIcon size={11} /></span>
                            </button>
                        )
                    })}
                </div>
                {difficulty === "boss" && (
                    <div style={{ fontSize: 12, marginTop: 8, opacity: 0.7, lineHeight: 1.4 }}>
                        Розбий боса на підзадачі: кожна знімає йому здоровʼя, а остання перемагає.
                    </div>
                )}
            </div>

            <div>
                <span style={label}>Підзадачі {subtasks.length > 0 && <span style={{ opacity: 0.5 }}>· {subtasks.length}</span>}</span>
                {subtasks.length > 0 && (
                    <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 8 }}>
                        {subtasks.map((st, i) => (
                            <div key={st.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 8px 8px 12px", borderRadius: 12, background: "var(--field)" }}>
                                <span style={{ fontSize: 12, fontWeight: 700, opacity: 0.45, width: 16 }}>{i + 1}</span>
                                <span style={{ flex: 1, fontSize: 14, textDecoration: st.done ? "line-through" : "none", opacity: st.done ? 0.55 : 1 }}>{st.title}</span>
                                <button
                                    type="button"
                                    aria-label={`Прибрати підзадачу «${st.title}»`}
                                    onClick={() => setSubtasks((l) => l.filter((x) => x.id !== st.id))}
                                    style={{ ...iconBtn, opacity: 0.55 }}
                                >
                                    <CrossIcon />
                                </button>
                            </div>
                        ))}
                    </div>
                )}
                <div style={{ display: "flex", gap: 8 }}>
                    <input
                        className="glob-field"
                        value={newSub}
                        placeholder="Новий крок…"
                        aria-label="Нова підзадача"
                        onChange={(e) => setNewSub(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === "Enter") {
                                e.preventDefault()
                                addSub()
                            }
                        }}
                        style={{ ...field }}
                    />
                    <button
                        type="button"
                        className="glob-btn"
                        onClick={addSub}
                        aria-label="Додати підзадачу"
                        style={{ flexShrink: 0, width: 46, borderRadius: 12, border: "none", background: "var(--text)", color: "#fff", fontSize: 22, fontWeight: 600, fontFamily: "inherit" }}
                    >
                        +
                    </button>
                </div>
            </div>

            <div>
                <label htmlFor="glob-deadline" style={label}>
                    Дедлайн
                </label>
                <input
                    id="glob-deadline"
                    className="glob-field"
                    type="date"
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    style={{ ...field, cursor: "pointer" }}
                />
            </div>

            <div
                style={{
                    height: 1,
                    background:
                        "color-mix(in srgb, var(--text) 10%, transparent)",
                }}
            />

            <div style={{ display: "flex", gap: 10, flexWrap: "nowrap", justifyContent: "center", alignItems: "center" }}>
                <button
                    type="button"
                    className="glob-btn"
                    onClick={handleCancel}
                    style={{
                        padding: "12px 20px",
                        whiteSpace: "nowrap",
                        borderRadius: 999,
                        border: "none",
                        background:
                            "color-mix(in srgb, var(--accent) 22%, white)",
                        color: "color-mix(in srgb, var(--accent) 45%, black)",
                        fontFamily: "inherit",
                        fontSize: 14,
                        fontWeight: 600,
                    }}
                >
                    Скасувати
                </button>
                <button
                    type="button"
                    className="glob-btn"
                    onClick={handleSave}
                    style={{
                        padding: "12px 22px",
                        whiteSpace: "nowrap",
                        borderRadius: 999,
                        border: "none",
                        background: "var(--text)",
                        color: "#FFFFFF",
                        fontFamily: "inherit",
                        fontSize: 14,
                        fontWeight: 600,
                    }}
                >
                    {isEdit ? "Зберегти зміни" : "Створити завдання"}
                </button>
            </div>
        </div>
    )
}

addPropertyControls(AddTaskForm, {
    accent: {
        type: ControlType.Color,
        title: "Акцент",
        defaultValue: "#B3C95A",
    },
    errorColor: {
        type: ControlType.Color,
        title: "Помилка",
        defaultValue: "#E5484D",
    },
    background: {
        type: ControlType.Color,
        title: "Фон картки",
        defaultValue: "#FFFFFF",
    },
    fieldBackground: {
        type: ControlType.Color,
        title: "Фон полів",
        defaultValue: "#F4F5F1",
    },
    textColor: {
        type: ControlType.Color,
        title: "Текст",
        defaultValue: "#1A1E1F",
    },
    fontFamily: {
        type: ControlType.String,
        title: "Шрифт",
        defaultValue: "Manrope, Inter, system-ui, sans-serif",
    },
    minLength: {
        type: ControlType.Number,
        title: "Мін. символів",
        defaultValue: 3,
        min: 1,
        max: 30,
        step: 1,
        displayStepper: true,
    },
    titleMaxLength: {
        type: ControlType.Number,
        title: "Макс. назва",
        defaultValue: 60,
        min: 10,
        max: 200,
        step: 5,
    },
    categoryMaxLength: {
        type: ControlType.Number,
        title: "Макс. категорія",
        defaultValue: 24,
        min: 5,
        max: 60,
        step: 1,
    },
    errorText: {
        type: ControlType.String,
        title: "Текст помилки",
        defaultValue: "Назва обов’язкова · щонайменше 3 символи",
    },
    defaultCategories: {
        type: ControlType.Array,
        title: "Стартові категорії",
        control: { type: ControlType.String },
        defaultValue: ["Робота", "Навчання", "Практика", "Особисте"],
    },
    onCreate: { type: ControlType.EventHandler, title: "Після збереження" },
    onCancel: { type: ControlType.EventHandler, title: "Скасувати" },
})
