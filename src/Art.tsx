// Іконка листочка і стікери нагород. Стікери — у пласкому «мальованому» стилі: тонкий темний контур, пласкі кольори, зерно.
import { useId } from "react"

export const INK = "#2A2020"
const C = {
    yellow: "#F7C84A",
    yellowDark: "#DCA12C",
    coral: "#FF5E4D",
    coralLight: "#FF8B73",
    coralDark: "#D9443A",
    pink: "#FFB0A6",
    mint: "#33E08C",
    leaf: "#A9C95B",
    leafDark: "#7E9E33",
    purple: "#7C5CE8",
    purpleDark: "#5A3CC8",
    navy: "#34338A",
    cream: "#FFF6E8",
}

const uid = () => "a" + useId().replace(/[^a-zA-Z0-9]/g, "")

// Зерно, як на референсах: дрібні темні цятки лише всередині фігур.
function Grain({ id, f = 0.6, o = 0.2 }: { id: string; f?: number; o?: number }) {
    return (
        <filter id={id} x="-5%" y="-5%" width="110%" height="110%" colorInterpolationFilters="sRGB">
            <feTurbulence type="fractalNoise" baseFrequency={f} numOctaves={2} seed={4} result="n" />
            <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  4 0 0 0 -2.35" result="d" />
            <feComposite in="d" in2="SourceAlpha" operator="in" result="dc" />
            <feComponentTransfer in="dc" result="dd">
                <feFuncA type="linear" slope={o} />
            </feComponentTransfer>
            <feMerge>
                <feMergeNode in="SourceGraphic" />
                <feMergeNode in="dd" />
            </feMerge>
        </filter>
    )
}

const ink = (w = 4) => ({ stroke: INK, strokeWidth: w, strokeLinejoin: "round" as const, strokeLinecap: "round" as const })

// ---------- leaf ----------
function LeafShape({ w = 4 }: { w?: number }) {
    // у координатах 0..100, черешок унизу праворуч
    return (
        <>
            <path d="M 70 94 C 30 84 8 50 22 8 C 64 12 92 50 70 94 Z" fill={C.leaf} {...ink(w)} />
            <path d="M 67 86 Q 46 56 28 18" fill="none" stroke={C.leafDark} strokeWidth={w * 0.8} strokeLinecap="round" />
            <path d="M 60 22 Q 70 32 74 44" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth={w * 0.9} strokeLinecap="round" />
        </>
    )
}

// Листочок-валюта: дві пласкі половинки без контуру, чіткий навіть у 11 px.
export function LeafIcon({ size = 16 }: { size?: number }) {
    return (
        <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true" style={{ flexShrink: 0 }}>
            <path d="M 28 78 C -4 40 24 6 92 6 C 98 66 72 102 28 78 Z" fill="#B9DB62" />
            <path d="M 28 78 C 46 52 66 28 92 6 C 98 66 72 102 28 78 Z" fill="#8FB53A" />
            <path d="M 10 95 C 24 74 42 54 62 36" fill="none" stroke="#5F8020" strokeWidth="7" strokeLinecap="round" />
        </svg>
    )
}

// ---------- 2D-стікери: біла обвідка, контур, пласкі кольори ----------
function StickerFilter({ id }: { id: string }) {
    return (
        <filter id={id} x="-25%" y="-25%" width="150%" height="150%" colorInterpolationFilters="sRGB">
            <feMorphology in="SourceAlpha" operator="dilate" radius="5" result="d" />
            <feFlood floodColor="#fff" result="w0" />
            <feComposite in="w0" in2="d" operator="in" result="w" />
            <feGaussianBlur in="d" stdDeviation="3" result="b" />
            <feOffset in="b" dy="3" result="bo" />
            <feFlood floodColor="#2A2020" floodOpacity=".18" result="s0" />
            <feComposite in="s0" in2="bo" operator="in" result="sh" />
            <feMerge>
                <feMergeNode in="sh" />
                <feMergeNode in="w" />
                <feMergeNode in="SourceGraphic" />
            </feMerge>
        </filter>
    )
}

function Spark({ x, y, r = 7, fill = C.mint }: { x: number; y: number; r?: number; fill?: string }) {
    return <path d={`M ${x} ${y - r} Q ${x + r * 0.2} ${y - r * 0.2} ${x + r} ${y} Q ${x + r * 0.2} ${y + r * 0.2} ${x} ${y + r} Q ${x - r * 0.2} ${y + r * 0.2} ${x - r} ${y} Q ${x - r * 0.2} ${y - r * 0.2} ${x} ${y - r} Z`} fill={fill} {...ink(2.5)} />
}

function Chest({ open }: { open?: boolean }) {
    return (
        <>
            {open ? (
                <>
                    <path d="M 22 52 L 28 22 Q 60 12 92 22 L 98 52 Z" fill={C.coralLight} {...ink(3.5)} />
                    <path d="M 30 26 Q 60 18 90 26 L 92 34 Q 60 26 28 34 Z" fill={C.coralDark} />
                    <path d="M 36 20 L 34 50 M 84 20 L 86 50" stroke={C.yellow} strokeWidth={7} />
                    <ellipse cx="60" cy="56" rx="38" ry="8" fill="#3A2020" {...ink(3.5)} />
                    <circle cx="46" cy="52" r="8" fill={C.yellow} {...ink(3)} />
                    <circle cx="62" cy="48" r="9" fill={C.yellow} {...ink(3)} />
                    <circle cx="76" cy="53" r="7" fill={C.yellow} {...ink(3)} />
                    <Spark x={22} y={16} r={8} />
                    <Spark x={102} y={12} r={6} fill={C.yellow} />
                    <Spark x={60} y={6} r={5} fill={C.pink} />
                </>
            ) : (
                <>
                    <path d="M 18 58 C 18 26 102 26 102 58 Z" fill={C.coralLight} {...ink(3.5)} />
                    <path d="M 36 32 L 36 58 M 84 32 L 84 58" stroke={C.yellow} strokeWidth={8} />
                    <path d="M 36 32 L 36 58 M 84 32 L 84 58" stroke={INK} strokeWidth={0} />
                    <path d="M 30 40 Q 40 30 54 30" fill="none" stroke="#fff" strokeOpacity=".6" strokeWidth={4} strokeLinecap="round" />
                    <Spark x={104} y={22} r={7} />
                </>
            )}
            <rect x="18" y="56" width="84" height="46" rx="7" fill={C.coral} {...ink(3.5)} />
            <path d="M 36 57 L 36 101 M 84 57 L 84 101" stroke={C.yellow} strokeWidth={8} />
            <path d="M 18 70 L 102 70" stroke={C.coralDark} strokeWidth={3} />
            <rect x="18" y="56" width="84" height="46" rx="7" fill="none" {...ink(3.5)} />
            {!open && (
                <>
                    <rect x="51" y="50" width="18" height="22" rx="5" fill={C.yellow} {...ink(3)} />
                    <circle cx="60" cy="59" r="3" fill={INK} />
                    <path d="M 60 60 L 60 66" {...ink(3)} />
                </>
            )}
        </>
    )
}

function Medal({ label }: { label: string }) {
    return (
        <>
            <path d="M 40 10 L 58 54 L 46 58 L 26 14 Z" fill={C.coral} {...ink(3.5)} />
            <path d="M 80 10 L 62 54 L 74 58 L 94 14 Z" fill={C.mint} {...ink(3.5)} />
            <circle cx="60" cy="74" r="32" fill={C.yellow} {...ink(3.5)} />
            <circle cx="60" cy="74" r="23" fill="none" stroke={C.yellowDark} strokeWidth={4} />
            <path d="M 40 58 Q 46 50 56 48" fill="none" stroke="#fff" strokeOpacity=".65" strokeWidth={4} strokeLinecap="round" />
            <text x="60" y="75" textAnchor="middle" dominantBaseline="central" fontFamily='"Unbounded", "Onest", sans-serif' fontWeight={700} fontSize={label.length > 2 ? 15 : 24} fill={INK}>
                {label}
            </text>
        </>
    )
}

function Swords() {
    const sword = (flip: boolean) => (
        <g transform={flip ? "translate(120 0) scale(-1 1)" : undefined}>
            <path d="M 22 16 L 30 12 L 84 74 L 76 82 Z" fill="#EDEAF5" {...ink(3.5)} />
            <path d="M 30 18 L 78 74" stroke="#fff" strokeWidth={3} strokeLinecap="round" />
            <path d="M 68 86 L 90 64" stroke={C.yellow} strokeWidth={10} strokeLinecap="round" />
            <path d="M 68 86 L 90 64" fill="none" {...ink(3)} strokeOpacity="0" />
            <path d="M 82 80 L 98 98" stroke={C.coral} strokeWidth={11} strokeLinecap="round" />
            <circle cx="102" cy="102" r="7" fill={C.yellow} {...ink(3)} />
        </g>
    )
    return (
        <>
            {sword(false)}
            {sword(true)}
            <Spark x={60} y={22} r={9} fill={C.yellow} />
        </>
    )
}

function LevelLeaf({ n }: { n: number | string }) {
    return (
        <>
            <g transform="translate(6 6) scale(1.08)">
                <LeafShape w={3.5} />
            </g>
            <text x="58" y="62" textAnchor="middle" dominantBaseline="central" fontFamily='"Unbounded", "Onest", sans-serif' fontWeight={700} fontSize={String(n).length > 1 ? 30 : 38} fill={INK}>
                {n}
            </text>
            <Spark x={106} y={20} r={8} fill={C.yellow} />
        </>
    )
}

export type StickerKind = "chest" | "chestOpen" | "medal" | "swords" | "level"
export function Sticker({ kind, size = 96, label = "★", n = 1 }: { kind: StickerKind; size?: number; label?: string; n?: number | string }) {
    const s = uid()
    const g = uid()
    return (
        <svg width={size} height={size} viewBox="-6 -6 132 132" aria-hidden="true" style={{ overflow: "visible", flexShrink: 0 }}>
            <defs>
                <StickerFilter id={s} />
                <Grain id={g} f={0.45} o={0.2} />
            </defs>
            <g filter={`url(#${s})`}>
                <g filter={`url(#${g})`}>
                    {kind === "chest" && <Chest />}
                    {kind === "chestOpen" && <Chest open />}
                    {kind === "medal" && <Medal label={label} />}
                    {kind === "swords" && <Swords />}
                    {kind === "level" && <LevelLeaf n={n} />}
                </g>
            </g>
        </svg>
    )
}
