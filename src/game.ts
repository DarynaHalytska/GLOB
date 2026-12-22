// Ігрова логіка GLOB: досвід, рівні, листочки, потреби Глоба, квести, досягнення,
// серія з оберегом, магазин і бос-задачі. Усе зберігається в localStorage.
import { useEffect, useState } from "react"

export const TASKS_KEY = "glob:tasks"
export const TASKS_EVENT = "glob:tasks-changed"
const MOOD_KEY = "glob:mood"
const MOOD_EVENT = "glob:mood-changed"
export const GAME_KEY = "glob:game"
export const GAME_EVENT = "glob:game-changed"
export const REWARD_EVENT = "glob:reward"

export type Difficulty = "easy" | "medium" | "boss"
export type Subtask = { id: string; title: string; done: boolean }
export type TaskItem = {
    id: string
    title: string
    description: string
    category: string
    deadline: string | null
    done: boolean
    createdAt: string
    doneAt?: string | null
    difficulty?: Difficulty
    subtasks?: Subtask[]
}

type LogType = "task" | "subtask" | "focus" | "quest" | "chest" | "achievement" | "buy" | "add" | "bonus"
export type LogEntry = {
    t: number
    type: LogType
    xp: number
    leaves: number
    ref?: string
    diff?: Difficulty
    min?: number
}

export type GameState = {
    v: 1
    xp: number
    leaves: number
    owned: string[]
    equipped: { hat: string | null; card: string; scene: string }
    achievements: Record<string, number>
    quests: { day: string; claimed: string[]; chest: boolean }
    freezes: number
    frozenDays: string[]
    lastSeenDay: string | null
    energy: number
    joy: number
    needsAt: number
    awarded: Record<string, { xp: number; leaves: number }>
    log: LogEntry[]
}

export type Reward = {
    kind: "task" | "subtask" | "focus" | "quest" | "chest" | "achievement" | "levelup" | "boss" | "buy" | "freeze"
    xp?: number
    leaves?: number
    title: string
    subtitle?: string
    level?: number
    icon?: string
}

// ---------- utils ----------
export function readJSON<T>(key: string, fallback: T): T {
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
export const dayKey = (d: Date | number = new Date()) => {
    const x = new Date(d)
    return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`
}
const addDays = (key: string, n: number) => {
    const [y, m, d] = key.split("-").map(Number)
    const x = new Date(y, m - 1, d)
    x.setDate(x.getDate() + n)
    return dayKey(x)
}
const clamp = (v: number, a = 0, b = 100) => Math.max(a, Math.min(b, v))
const emit = (name: string, detail?: unknown) =>
    typeof window !== "undefined" && window.dispatchEvent(new CustomEvent(name, { detail }))

// ---------- levels ----------
export const xpForLevel = (L: number) => 50 * (L - 1) * L
export function levelOf(xp: number) {
    let L = 1
    while (xpForLevel(L + 1) <= xp) L++
    return L
}
export function levelProgress(xp: number) {
    const L = levelOf(xp)
    const a = xpForLevel(L)
    const b = xpForLevel(L + 1)
    return { level: L, into: xp - a, need: b - a, pct: Math.round(((xp - a) / (b - a)) * 100) }
}
export const STAGES = [
    { from: 1, name: "Паросток", color: "#B3CB5E" },
    { from: 5, name: "Листочок", color: "#7FD1A8" },
    { from: 10, name: "Гілочка", color: "#8E6CF0" },
    { from: 20, name: "Квітка", color: "#FF9EC7" },
]
export const stageOf = (level: number) => [...STAGES].reverse().find((s) => level >= s.from)!

// ---------- rewards table ----------
export const DIFF = {
    easy: { label: "Легка", xp: 10, leaves: 5, color: "#B3CB5E" },
    medium: { label: "Середня", xp: 20, leaves: 10, color: "#FFB547" },
    boss: { label: "Бос", xp: 60, leaves: 30, color: "#8E6CF0" },
} as const
const SUBTASK = { xp: 5, leaves: 2 }
const focusReward = (min: number) => ({
    xp: Math.max(5, Math.round((30 * min) / 25)),
    leaves: Math.max(2, Math.round((15 * min) / 25)),
})

// ---------- shop ----------
export type ShopItem = {
    id: string
    kind: "hat" | "card" | "scene" | "freeze"
    name: string
    price: number
    note?: string
}
export const SHOP: ShopItem[] = [
    { id: "freeze", kind: "freeze", name: "Листочок-оберіг", price: 60, note: "Зберігає серію, якщо пропустиш день" },
    { id: "hat:beanie", kind: "hat", name: "Шапка-біні", price: 40 },
    { id: "hat:bow", kind: "hat", name: "Бантик", price: 40 },
    { id: "hat:party", kind: "hat", name: "Святковий ковпак", price: 60 },
    { id: "hat:crown", kind: "hat", name: "Корона", price: 120 },
    { id: "hat:wizard", kind: "hat", name: "Капелюх чарівника", price: 150 },
    { id: "card:default", kind: "card", name: "Лайм", price: 0 },
    { id: "card:peach", kind: "card", name: "Персик", price: 50 },
    { id: "card:mint", kind: "card", name: "Мʼята", price: 50 },
    { id: "card:dusk", kind: "card", name: "Сутінки", price: 80 },
    { id: "card:aurora", kind: "card", name: "Аврора", price: 100 },
    { id: "scene:rain", kind: "scene", name: "Дощ у лісі", price: 0, note: "Відео й шум дощу" },
    { id: "scene:aurora", kind: "scene", name: "Північне сяйво", price: 90 },
    { id: "scene:stars", kind: "scene", name: "Зоряна ніч", price: 90 },
    { id: "scene:sunset", kind: "scene", name: "Захід сонця", price: 90 },
    { id: "scene:deep", kind: "scene", name: "Глибокий фокус", price: 60, note: "Мінімум відволікань" },
]

// ---------- achievements ----------
type Stats = {
    tasks: number
    bosses: number
    focus: number
    focusMin: number
    streak: number
    level: number
    bought: number
    night: boolean
    early: boolean
    allQuests: number
    subtasks: number
}
export const ACHIEVEMENTS: { id: string; name: string; desc: string; icon: string; test: (s: Stats) => boolean }[] = [
    { id: "first-task", name: "Перший крок", desc: "Виконай першу задачу", icon: "✓", test: (s) => s.tasks >= 1 },
    { id: "first-focus", name: "У фокусі", desc: "Заверши першу фокус-сесію", icon: "◎", test: (s) => s.focus >= 1 },
    { id: "tasks-10", name: "Розігрів", desc: "Виконай 10 задач", icon: "10", test: (s) => s.tasks >= 10 },
    { id: "tasks-50", name: "Продуктивна машина", desc: "Виконай 50 задач", icon: "50", test: (s) => s.tasks >= 50 },
    { id: "tasks-100", name: "Легенда списку", desc: "Виконай 100 задач", icon: "100", test: (s) => s.tasks >= 100 },
    { id: "boss-1", name: "Переможець боса", desc: "Перемож першу бос-задачу", icon: "⚔", test: (s) => s.bosses >= 1 },
    { id: "boss-5", name: "Мисливець на босів", desc: "Перемож 5 бос-задач", icon: "♛", test: (s) => s.bosses >= 5 },
    { id: "focus-10", name: "Майстер помодоро", desc: "10 фокус-сесій", icon: "◉", test: (s) => s.focus >= 10 },
    { id: "focus-600", name: "10 годин фокусу", desc: "Сумарно 600 хвилин фокусу", icon: "⏱", test: (s) => s.focusMin >= 600 },
    { id: "streak-3", name: "Три дні поспіль", desc: "Серія 3 дні", icon: "3", test: (s) => s.streak >= 3 },
    { id: "streak-7", name: "Тиждень вогню", desc: "Серія 7 днів", icon: "7", test: (s) => s.streak >= 7 },
    { id: "streak-30", name: "Місяць сили", desc: "Серія 30 днів", icon: "30", test: (s) => s.streak >= 30 },
    { id: "level-5", name: "Листочок", desc: "Досягни 5 рівня", icon: "L5", test: (s) => s.level >= 5 },
    { id: "level-10", name: "Гілочка", desc: "Досягни 10 рівня", icon: "L10", test: (s) => s.level >= 10 },
    { id: "subtasks-20", name: "Крок за кроком", desc: "Відміть 20 підзадач", icon: "≡", test: (s) => s.subtasks >= 20 },
    { id: "quests-all", name: "Ідеальний день", desc: "Виконай усі квести дня", icon: "★", test: (s) => s.allQuests >= 1 },
    { id: "night-owl", name: "Нічна сова", desc: "Виконай задачу після 23:00", icon: "☾", test: (s) => s.night },
    { id: "early-bird", name: "Ранній птах", desc: "Виконай задачу до 8:00", icon: "☀", test: (s) => s.early },
    { id: "shopper", name: "Модник", desc: "Купи першу річ у магазині", icon: "◆", test: (s) => s.bought >= 1 },
]

// ---------- quests ----------
export type QuestDef = { id: string; title: string; goal: number; unit?: string }
const QUEST_POOL: QuestDef[] = [
    { id: "tasks3", title: "Виконай 3 задачі", goal: 3 },
    { id: "focus2", title: "Проведи 2 фокус-сесії", goal: 2 },
    { id: "focus50", title: "Фокусуйся 50 хвилин", goal: 50, unit: "хв" },
    { id: "morning", title: "Виконай задачу до 12:00", goal: 1 },
    { id: "hard", title: "Виконай середню або бос-задачу", goal: 1 },
    { id: "subtasks3", title: "Відміть 3 підзадачі", goal: 3 },
    { id: "plan", title: "Додай 2 нові задачі", goal: 2 },
    { id: "tasks1focus1", title: "Задача + фокус-сесія", goal: 2 },
]
const QUEST_REWARD = { xp: 20, leaves: 15 }
const CHEST_REWARD = { xp: 40, leaves: 40 }

function seeded(seed: string) {
    let h = 2166136261
    for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
    return () => {
        h ^= h << 13
        h ^= h >>> 17
        h ^= h << 5
        return ((h >>> 0) % 10000) / 10000
    }
}
export function questsFor(day: string): QuestDef[] {
    const rnd = seeded("glob" + day)
    const pool = [...QUEST_POOL]
    const out: QuestDef[] = []
    while (out.length < 3) out.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0])
    return out
}
export function questProgress(s: GameState, q: QuestDef, day = dayKey()) {
    const today = s.log.filter((e) => dayKey(e.t) === day)
    const tasks = today.filter((e) => e.type === "task")
    const focus = today.filter((e) => e.type === "focus")
    let v = 0
    switch (q.id) {
        case "tasks3": v = tasks.length; break
        case "focus2": v = focus.length; break
        case "focus50": v = focus.reduce((a, e) => a + (e.min || 0), 0); break
        case "morning": v = tasks.filter((e) => new Date(e.t).getHours() < 12).length; break
        case "hard": v = tasks.filter((e) => e.diff === "medium" || e.diff === "boss").length; break
        case "subtasks3": v = today.filter((e) => e.type === "subtask").length; break
        case "plan": v = today.filter((e) => e.type === "add").length; break
        case "tasks1focus1": v = Math.min(1, tasks.length) + Math.min(1, focus.length); break
    }
    return Math.min(q.goal, Math.round(v))
}

// ---------- state ----------
const fresh = (): GameState => ({
    v: 1,
    xp: 0,
    leaves: 30,
    owned: ["card:default", "scene:rain"],
    equipped: { hat: null, card: "card:default", scene: "scene:rain" },
    achievements: {},
    quests: { day: dayKey(), claimed: [], chest: false },
    freezes: 0,
    frozenDays: [],
    lastSeenDay: null,
    energy: 70,
    joy: 70,
    needsAt: Date.now(),
    awarded: {},
    log: [],
})

let state: GameState | null = null
export function getGame(): GameState {
    if (!state) state = { ...fresh(), ...readJSON<Partial<GameState>>(GAME_KEY, {}) } as GameState
    return state
}
function commit(s: GameState) {
    state = s
    if (s.log.length > 3000) s.log = s.log.slice(-3000)
    writeJSON(GAME_KEY, s)
    emit(GAME_EVENT)
}
export function useGame(): GameState {
    const [s, set] = useState<GameState>(() => getGame())
    useEffect(() => {
        const up = () => set({ ...getGame() })
        up()
        const onStorage = (e: StorageEvent) => {
            if (e.key === GAME_KEY) {
                state = null
                up()
            }
        }
        window.addEventListener(GAME_EVENT, up)
        window.addEventListener("storage", onStorage)
        return () => {
            window.removeEventListener(GAME_EVENT, up)
            window.removeEventListener("storage", onStorage)
        }
    }, [])
    return s
}

// ---------- needs ----------
function decay(s: GameState) {
    const hours = (Date.now() - s.needsAt) / 3600000
    if (hours < 0.25) return
    s.energy = clamp(s.energy - hours * 2)
    s.joy = clamp(s.joy - hours * 1.5)
    s.needsAt = Date.now()
}

// ---------- streak ----------
export function activeDays(s: GameState) {
    const set = new Set<string>()
    s.log.forEach((e) => {
        if (e.type === "task" || e.type === "focus" || e.type === "subtask") set.add(dayKey(e.t))
    })
    return set
}
export function streakOf(s: GameState) {
    const active = activeDays(s)
    const frozen = new Set(s.frozenDays)
    let d = dayKey()
    if (!active.has(d)) d = addDays(d, -1)
    let n = 0
    while (active.has(d) || frozen.has(d)) {
        if (active.has(d)) n++
        d = addDays(d, -1)
    }
    return n
}
function useFreezes(s: GameState) {
    const today = dayKey()
    const last = s.lastSeenDay
    s.lastSeenDay = today
    if (!last || last >= today) return
    const active = activeDays(s)
    // Пропущені дні між останнім відвідуванням і вчора закриваємо оберегами, якщо серія була.
    if (streakBefore(s, last) === 0) return
    let d = addDays(last, 1)
    const used: string[] = []
    while (d < today) {
        if (!active.has(d)) {
            if (s.freezes <= 0) break
            s.freezes--
            s.frozenDays.push(d)
            used.push(d)
        }
        d = addDays(d, 1)
    }
    if (used.length) {
        setTimeout(
            () =>
                emit(REWARD_EVENT, {
                    kind: "freeze",
                    title: "Оберіг зберіг серію",
                    subtitle: used.length > 1 ? `Використано оберегів: ${used.length}` : "Учора ти пропустив день, але серія жива",
                } as Reward),
            900
        )
    }
}
function streakBefore(s: GameState, day: string) {
    const active = activeDays(s)
    return active.has(day) ? 1 : 0
}

// ---------- core award ----------
function statsOf(s: GameState): Stats {
    const tasks = s.log.filter((e) => e.type === "task")
    const focus = s.log.filter((e) => e.type === "focus")
    return {
        tasks: tasks.length,
        bosses: tasks.filter((e) => e.diff === "boss").length,
        focus: focus.length,
        focusMin: focus.reduce((a, e) => a + (e.min || 0), 0),
        streak: streakOf(s),
        level: levelOf(s.xp),
        bought: s.log.filter((e) => e.type === "buy").length,
        night: tasks.some((e) => new Date(e.t).getHours() >= 23),
        early: tasks.some((e) => new Date(e.t).getHours() < 8),
        allQuests: s.log.filter((e) => e.type === "chest").length,
        subtasks: s.log.filter((e) => e.type === "subtask").length,
    }
}
function gain(s: GameState, entry: Omit<LogEntry, "t">, reward?: Reward) {
    const before = levelOf(s.xp)
    s.xp = Math.max(0, s.xp + entry.xp)
    s.leaves = Math.max(0, s.leaves + entry.leaves)
    s.log.push({ ...entry, t: Date.now() })
    if (reward) emit(REWARD_EVENT, reward)
    const after = levelOf(s.xp)
    if (after > before) {
        const st = stageOf(after)
        const evolved = st.from === after && after > 1
        emit(REWARD_EVENT, {
            kind: "levelup",
            level: after,
            title: `Рівень ${after}!`,
            subtitle: evolved ? `Глоб еволюціонував: тепер він «${st.name}»` : "Глоб стає сильнішим",
            leaves: 10,
        } as Reward)
        s.leaves += 10
    }
}
function checkAchievements(s: GameState) {
    const st = statsOf(s)
    for (const a of ACHIEVEMENTS) {
        if (s.achievements[a.id] || !a.test(st)) continue
        s.achievements[a.id] = Date.now()
        s.leaves += 15
        emit(REWARD_EVENT, { kind: "achievement", title: a.name, subtitle: a.desc, leaves: 15, icon: a.icon } as Reward)
    }
}
function update(fn: (s: GameState) => void) {
    const s = { ...getGame() }
    s.log = [...s.log]
    s.awarded = { ...s.awarded }
    s.achievements = { ...s.achievements }
    s.owned = [...s.owned]
    s.frozenDays = [...s.frozenDays]
    s.equipped = { ...s.equipped }
    s.quests = s.quests.day === dayKey() ? { ...s.quests, claimed: [...s.quests.claimed] } : { day: dayKey(), claimed: [], chest: false }
    decay(s)
    fn(s)
    checkAchievements(s)
    commit(s)
}

// ---------- tasks API (shared by all screens) ----------
export function readTasks() {
    return readJSON<TaskItem[]>(TASKS_KEY, [])
}
function saveTasks(tasks: TaskItem[]) {
    writeJSON(TASKS_KEY, tasks)
    emit(TASKS_EVENT)
}
function moodBy(delta: number, reason: string) {
    const m = readJSON<number>(MOOD_KEY, 50)
    const next = clamp(m + delta)
    writeJSON(MOOD_KEY, next)
    emit(MOOD_EVENT, { mood: next, reason })
}
export function setTaskDone(id: string, done: boolean) {
    const tasks = readTasks()
    const t = tasks.find((x) => x.id === id)
    if (!t || t.done === done) return
    saveTasks(tasks.map((x) => (x.id === id ? { ...x, done, doneAt: done ? new Date().toISOString() : null } : x)))
    moodBy(done ? 10 : -10, done ? "task-completed" : "task-reopened")
    emit("glob:event", { type: done ? "taskDone" : "taskUndone", id })
}
export function toggleSubtask(taskId: string, subId: string) {
    const tasks = readTasks()
    const t = tasks.find((x) => x.id === taskId)
    if (!t || !t.subtasks) return
    const sub = t.subtasks.find((x) => x.id === subId)
    if (!sub) return
    const done = !sub.done
    const subtasks = t.subtasks.map((x) => (x.id === subId ? { ...x, done } : x))
    saveTasks(tasks.map((x) => (x.id === taskId ? { ...x, subtasks } : x)))
    emit("glob:event", { type: done ? "subtaskDone" : "subtaskUndone", id: taskId, sub: subId })
    if (done && subtasks.every((x) => x.done) && !t.done) setTimeout(() => setTaskDone(taskId, true), 450)
}

// ---------- event handlers ----------
function onTaskDone(id: string) {
    const t = readTasks().find((x) => x.id === id)
    if (!t) return
    update((s) => {
        if (s.awarded[id]) return
        const diff: Difficulty = t.difficulty || "easy"
        const base = DIFF[diff]
        const todayTasks = s.log.filter((e) => e.type === "task" && dayKey(e.t) === dayKey()).length
        const combo = todayTasks >= 2 ? 1.5 : 1
        const xp = Math.round(base.xp * combo)
        const leaves = Math.round(base.leaves * combo)
        s.awarded[id] = { xp, leaves }
        s.joy = clamp(s.joy + (diff === "boss" ? 35 : 15))
        gain(
            s,
            { type: "task", xp, leaves, ref: id, diff },
            diff === "boss"
                ? { kind: "boss", xp, leaves, title: "Боса переможено!", subtitle: t.title }
                : { kind: "task", xp, leaves, title: combo > 1 ? "Комбо ×1.5!" : "Задачу виконано", subtitle: t.title }
        )
    })
}
function onTaskUndone(id: string) {
    update((s) => {
        const a = s.awarded[id]
        if (!a) return
        delete s.awarded[id]
        s.xp = Math.max(0, s.xp - a.xp)
        s.leaves = Math.max(0, s.leaves - a.leaves)
        const i = s.log.map((e) => e.type === "task" && e.ref === id).lastIndexOf(true)
        if (i >= 0) s.log.splice(i, 1)
        s.joy = clamp(s.joy - 10)
    })
}
function onSubtask(id: string, sub: string, done: boolean) {
    const key = `${id}:${sub}`
    update((s) => {
        if (done) {
            if (s.awarded[key]) return
            s.awarded[key] = { ...SUBTASK }
            s.joy = clamp(s.joy + 4)
            gain(s, { type: "subtask", ...SUBTASK, ref: key }, { kind: "subtask", ...SUBTASK, title: "Підзадачу відмічено" })
        } else {
            const a = s.awarded[key]
            if (!a) return
            delete s.awarded[key]
            s.xp = Math.max(0, s.xp - a.xp)
            s.leaves = Math.max(0, s.leaves - a.leaves)
            const i = s.log.map((e) => e.type === "subtask" && e.ref === key).lastIndexOf(true)
            if (i >= 0) s.log.splice(i, 1)
        }
    })
}
function onFocus(min: number) {
    update((s) => {
        const r = focusReward(min)
        s.energy = clamp(s.energy + 30)
        gain(s, { type: "focus", ...r, min }, { kind: "focus", ...r, title: "Фокус-сесію завершено", subtitle: `${Math.round(min)} хв зосередженості` })
    })
}
export function logTaskAdded() {
    update((s) => {
        s.log.push({ t: Date.now(), type: "add", xp: 0, leaves: 0 })
    })
}

if (typeof window !== "undefined" && !(window as any).__globGameBound) {
    ;(window as any).__globGameBound = true
    window.addEventListener("glob:event", (e: Event) => {
        const d = (e as CustomEvent).detail
        if (!d) return
        if (d.type === "taskDone") onTaskDone(String(d.id))
        if (d.type === "taskUndone") onTaskUndone(String(d.id))
        if (d.type === "subtaskDone") onSubtask(String(d.id), String(d.sub), true)
        if (d.type === "subtaskUndone") onSubtask(String(d.id), String(d.sub), false)
        if (d.type === "focusComplete") onFocus((window as any).__globFocusMin || 25)
    })
    // щоденне оновлення: потреби, обереги, квести
    update((s) => useFreezes(s))
}

// ---------- quests / shop API ----------
export function claimQuest(id: string) {
    update((s) => {
        const q = questsFor(s.quests.day).find((x) => x.id === id)
        if (!q || s.quests.claimed.includes(id) || questProgress(s, q) < q.goal) return
        s.quests.claimed.push(id)
        gain(s, { type: "quest", ...QUEST_REWARD, ref: id }, { kind: "quest", ...QUEST_REWARD, title: "Квест виконано", subtitle: q.title })
    })
}
export function claimChest() {
    update((s) => {
        if (s.quests.chest || s.quests.claimed.length < 3) return
        s.quests.chest = true
        const bonusFreeze = s.freezes < 2
        if (bonusFreeze) s.freezes++
        gain(s, { type: "chest", ...CHEST_REWARD }, {
            kind: "chest",
            ...CHEST_REWARD,
            title: "Скриня дня відкрита!",
            subtitle: bonusFreeze ? "А всередині ще й листочок-оберіг" : "Усі квести дня виконано",
        })
    })
}
export function buy(id: string) {
    const item = SHOP.find((x) => x.id === id)
    if (!item) return false
    let ok = false
    update((s) => {
        if (s.leaves < item.price) return
        if (item.kind === "freeze") {
            if (s.freezes >= 3) return
            s.freezes++
        } else {
            if (s.owned.includes(id)) return
            s.owned.push(id)
            equipInto(s, item)
        }
        s.leaves -= item.price
        s.log.push({ t: Date.now(), type: "buy", xp: 0, leaves: -item.price, ref: id })
        ok = true
        emit(REWARD_EVENT, { kind: "buy", title: item.kind === "freeze" ? "Оберіг у кишені" : "Нова річ!", subtitle: item.name } as Reward)
    })
    return ok
}
function equipInto(s: GameState, item: ShopItem) {
    if (item.kind === "hat") s.equipped.hat = item.id
    if (item.kind === "card") s.equipped.card = item.id
    if (item.kind === "scene") s.equipped.scene = item.id
}
export function equip(id: string | null, kind: "hat" | "card" | "scene") {
    update((s) => {
        if (id && !s.owned.includes(id)) return
        if (kind === "hat") s.equipped.hat = s.equipped.hat === id ? null : id
        else if (id) s.equipped[kind] = id
    })
}

// ---------- backup ----------
const BACKUP_KEYS = ["glob:tasks", "glob:game", "glob:mood", "glob-mood-v1", "glob:focus-log", "glob:category-list", "glob:theme"]
export function exportBackup() {
    const data: Record<string, unknown> = { app: "GLOB", exportedAt: new Date().toISOString() }
    for (const k of BACKUP_KEYS) data[k] = readJSON(k, null)
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" })
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = `glob-backup-${dayKey()}.json`
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
export async function importBackup(file: File) {
    const data = JSON.parse(await file.text())
    if (!data || data.app !== "GLOB") throw new Error("Це не резервна копія GLOB")
    for (const k of BACKUP_KEYS) if (data[k] !== null && data[k] !== undefined) writeJSON(k, data[k])
    location.reload()
}

// ---------- derived helpers for UI ----------
export function weekTasks(tasks: TaskItem[]) {
    const out: number[] = []
    for (let i = 6; i >= 0; i--) {
        const d = addDays(dayKey(), -i)
        out.push(tasks.filter((t) => t.done && t.doneAt && dayKey(new Date(t.doneAt)) === d).length)
    }
    return out
}
export { statsOf }
