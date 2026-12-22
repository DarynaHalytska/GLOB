// Ілюстрації GLOB у пласкому «мальованому» стилі: тонкий темний контур, пласкі кольори, зерно.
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

export function LeafIcon({ size = 16 }: { size?: number }) {
    const g = uid()
    return (
        <svg width={size} height={size} viewBox="-4 -4 108 108" aria-hidden="true" style={{ flexShrink: 0, overflow: "visible" }}>
            <defs>
                <Grain id={g} f={0.35} o={0.18} />
            </defs>
            <g filter={`url(#${g})`}>
                <LeafShape w={size < 24 ? 7 : 5} />
            </g>
        </svg>
    )
}

// ---------- hats (координати анімації Глоба 512×512, якір — середина низу шапки) ----------
function Beanie() {
    const ribs = [-58, -36, -12, 12, 36, 58]
    return (
        <>
            <path d="M -80 -20 C -84 -64 -42 -96 2 -95 C 48 -94 84 -62 80 -20 Z" fill={C.yellow} {...ink()} />
            {ribs.map((x) => (
                <path key={x} d={`M ${x} -24 Q ${x * 0.8} -56 ${x * 0.5} ${-90 + 30 * (x / 80) ** 2}`} fill="none" stroke={C.yellowDark} strokeWidth={4} strokeLinecap="round" />
            ))}
            <path d="M -89 -26 Q -88 -35 -77 -34 L 77 -35 Q 88 -35 89 -26 L 90 -6 Q 89 3 78 3 L -78 4 Q -90 4 -90 -6 Z" fill="#F2B93A" {...ink()} />
            {Array.from({ length: 13 }, (_, i) => -72 + i * 12).map((x) => (
                <path key={x} d={`M ${x} -27 L ${x} -4`} stroke={C.yellowDark} strokeWidth={3.5} strokeLinecap="round" />
            ))}
            <path d="M -56 -70 Q -48 -82 -34 -86" fill="none" stroke="#fff" strokeOpacity=".6" strokeWidth={5} strokeLinecap="round" />
        </>
    )
}

function Bow() {
    return (
        <>
            <path d="M -6 -18 L -20 14 L -10 10 L -4 18 Z" fill={C.coralDark} {...ink(3.5)} />
            <path d="M 6 -18 L 22 12 L 12 10 L 6 18 Z" fill={C.coralDark} {...ink(3.5)} />
            <path d="M -4 -22 C -22 -50 -60 -46 -56 -20 C -52 4 -22 2 -4 -14 Z" fill={C.coral} {...ink()} />
            <path d="M 4 -22 C 22 -50 60 -46 56 -20 C 52 4 22 2 4 -14 Z" fill={C.coral} {...ink()} />
            <path d="M -14 -20 Q -30 -30 -44 -24" fill="none" stroke={C.coralDark} strokeWidth={3.5} strokeLinecap="round" />
            <path d="M 14 -20 Q 30 -30 44 -24" fill="none" stroke={C.coralDark} strokeWidth={3.5} strokeLinecap="round" />
            <ellipse cx="0" cy="-18" rx="11" ry="13" fill={C.coralLight} {...ink()} />
            <path d="M -40 -38 Q -46 -32 -48 -24" fill="none" stroke="#fff" strokeOpacity=".6" strokeWidth={4} strokeLinecap="round" />
        </>
    )
}

function Party() {
    return (
        <>
            <path d="M -44 0 Q -20 -60 4 -112 Q 28 -60 46 0 Q 0 10 -44 0 Z" fill={C.coral} {...ink()} />
            {[
                [-18, -20],
                [14, -30],
                [-4, -56],
                [16, -72],
                [-2, -90],
                [30, -6],
                [-32, -6],
            ].map(([x, y], i) => (
                <circle key={i} cx={x} cy={y} r={i % 2 ? 5 : 6} fill={i % 3 === 0 ? C.mint : C.yellow} {...ink(3)} />
            ))}
            <path d="M -46 -2 Q 0 12 48 -2" fill="none" {...ink(5)} />
            <path d="M 4 -112 m -13 0 a 13 12 0 1 0 26 0 a 13 12 0 1 0 -26 0" fill={C.pink} {...ink()} />
        </>
    )
}

function Crown() {
    return (
        <>
            <path d="M -54 2 L -58 -56 L -30 -30 L 0 -68 L 30 -30 L 58 -56 L 54 2 Q 0 10 -54 2 Z" fill={C.yellow} {...ink()} />
            <path d="M -54 -14 Q 0 -6 54 -14" fill="none" stroke={C.yellowDark} strokeWidth={4} strokeLinecap="round" />
            {[
                [-58, -58],
                [0, -70],
                [58, -58],
            ].map(([x, y]) => (
                <circle key={x} cx={x} cy={y} r={7} fill={C.yellow} {...ink(3.5)} />
            ))}
            <circle cx="-28" cy="-14" r="7" fill={C.coral} {...ink(3)} />
            <path d="M 0 -26 L 9 -14 L 0 -2 L -9 -14 Z" fill={C.mint} {...ink(3)} />
            <circle cx="28" cy="-14" r="7" fill={C.coral} {...ink(3)} />
            <path d="M -40 -42 L -36 -26" stroke="#fff" strokeOpacity=".6" strokeWidth={4} strokeLinecap="round" />
        </>
    )
}

function Wizard() {
    return (
        <>
            <path d="M -46 -10 C -38 -60 -10 -108 26 -126 C 42 -134 56 -122 64 -106 C 48 -114 36 -110 32 -96 C 34 -62 40 -36 48 -10 Z" fill={C.navy} {...ink()} />
            <path d="M -76 -6 Q -76 -22 0 -22 Q 76 -22 76 -6 Q 76 8 0 8 Q -76 8 -76 -6 Z" fill="#2A2870" {...ink()} />
            <path d="M -40 -16 Q 0 -8 42 -16" fill="none" stroke={C.yellow} strokeWidth={8} strokeLinecap="round" />
            <path d="M -8 -62 l 5 10 11 2 -8 8 2 11 -10 -5 -10 5 2 -11 -8 -8 11 -2 Z" fill={C.yellow} {...ink(3)} />
            <circle cx="20" cy="-40" r="4" fill={C.yellow} />
            <circle cx="12" cy="-90" r="3.5" fill={C.yellow} />
        </>
    )
}

// Листочок, що стирчить із шапки або визирає з-за неї (перекриває листочок анімації).
function HatLeaf({ mode }: { mode: "top" | "behind" }) {
    if (mode === "behind")
        return (
            <g transform="translate(322 48) scale(-0.92 0.92)">
                <LeafShape />
            </g>
        )
    return (
        <g transform="translate(306 18) scale(-0.68 0.68)">
            <LeafShape w={6} />
        </g>
    )
}

type HatDef = { art: () => JSX.Element; t: string; leaf?: "top" | "behind" }
export const HAT_DEFS: Record<string, HatDef> = {
    "hat:beanie": { art: Beanie, t: "translate(252 174) rotate(-5) scale(1.06)", leaf: "top" },
    "hat:bow": { art: Bow, t: "translate(330 150) rotate(22) scale(1.15)" },
    "hat:party": { art: Party, t: "translate(306 146) rotate(18) scale(1.05)", leaf: "behind" },
    "hat:crown": { art: Crown, t: "translate(254 152) rotate(-6) scale(1.12)", leaf: "behind" },
    "hat:wizard": { art: Wizard, t: "translate(256 164) rotate(-4) scale(1.0)", leaf: "behind" },
}

export function HatGroup({ id, grain }: { id: string; grain: string }) {
    const d = HAT_DEFS[id]
    if (!d) return null
    const Art = d.art
    return (
        <g filter={`url(#${grain})`}>
            {d.leaf === "behind" && <HatLeaf mode="behind" />}
            <g transform={d.t}>
                <Art />
            </g>
            {d.leaf === "top" && <HatLeaf mode="top" />}
        </g>
    )
}

// Шар шапки: той самий простір, що й анімація Глоба, тож шапка завжди на голові.
export function HatLayer({ hat }: { hat: string | null }) {
    const g = uid()
    if (!hat || !HAT_DEFS[hat]) return null
    return (
        <svg
            key={hat}
            viewBox="0 0 512 512"
            preserveAspectRatio="xMidYMid meet"
            aria-hidden="true"
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%", overflow: "visible", pointerEvents: "none", animation: "gm-hat .6s cubic-bezier(0.34, 1.45, 0.55, 1)" }}
        >
            <defs>
                <Grain id={g} f={0.55} o={0.2} />
            </defs>
            <HatGroup id={hat} grain={g} />
        </svg>
    )
}

// Маленький Глоб для магазину — в тому ж стилі й тих самих координатах.
export function MiniGlob({ hat, size = 84 }: { hat?: string; size?: number }) {
    const g = uid()
    return (
        <svg width={size} height={size} viewBox="96 16 320 320" aria-hidden="true">
            <defs>
                <Grain id={g} f={0.5} o={0.2} />
            </defs>
            <g filter={`url(#${g})`}>
                <path d="M 120 230 Q 100 250 112 276" fill="none" stroke={C.purpleDark} strokeWidth={22} strokeLinecap="round" />
                <path d="M 392 230 Q 412 250 400 276" fill="none" stroke={C.purpleDark} strokeWidth={22} strokeLinecap="round" />
                <g transform="translate(322 48) scale(-0.92 0.92)">
                    <LeafShape />
                </g>
                <rect x="140" y="136" width="232" height="196" rx="66" fill={C.purple} {...ink(5)} />
                <path d="M 172 300 Q 256 330 340 300" fill="none" stroke={C.purpleDark} strokeWidth={10} strokeLinecap="round" opacity=".6" />
                <circle cx="212" cy="220" r="36" fill="#fff" {...ink(4)} />
                <circle cx="302" cy="220" r="36" fill="#fff" {...ink(4)} />
                <circle cx="220" cy="212" r="16" fill={INK} />
                <circle cx="310" cy="212" r="16" fill={INK} />
                <path d="M 240 276 Q 256 290 274 276" fill="none" {...ink(5)} />
                <ellipse cx="178" cy="270" rx="14" ry="9" fill={C.pink} opacity=".7" />
                <ellipse cx="338" cy="270" rx="14" ry="9" fill={C.pink} opacity=".7" />
            </g>
            {hat && <HatGroup id={hat} grain={g} />}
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
