// Ілюстрації магазину: чисті форми без контурів, мʼякі градієнти й світло згори ліворуч —
// та сама мова, що й в анімації Глоба. Шапки й портрет живуть у координатах анімації (512×512).
import { useId } from "react"
import { cardBackground } from "./GameUI.tsx"

const uid = () => "s" + useId().replace(/[^a-zA-Z0-9]/g, "")

type Stops = [number, string, number?][]
function Lin({ id, s, x1 = 0, y1 = 0, x2 = 0, y2 = 1 }: { id: string; s: Stops; x1?: number; y1?: number; x2?: number; y2?: number }) {
    return (
        <linearGradient id={id} x1={x1} y1={y1} x2={x2} y2={y2}>
            {s.map(([o, c, a = 1], i) => (
                <stop key={i} offset={o} stopColor={c} stopOpacity={a} />
            ))}
        </linearGradient>
    )
}
function Rad({ id, s, cx = 0.35, cy = 0.28, r = 0.85 }: { id: string; s: Stops; cx?: number; cy?: number; r?: number }) {
    return (
        <radialGradient id={id} cx={cx} cy={cy} r={r}>
            {s.map(([o, c, a = 1], i) => (
                <stop key={i} offset={o} stopColor={c} stopOpacity={a} />
            ))}
        </radialGradient>
    )
}
const star = (x: number, y: number, r: number) =>
    `M ${x} ${y - r} Q ${x + r * 0.16} ${y - r * 0.16} ${x + r} ${y} Q ${x + r * 0.16} ${y + r * 0.16} ${x} ${y + r} Q ${x - r * 0.16} ${y + r * 0.16} ${x - r} ${y} Q ${x - r * 0.16} ${y - r * 0.16} ${x} ${y - r} Z`

// ---------- шапки ----------
type Art = (p: { u: string }) => JSX.Element

const Beanie: Art = ({ u }) => (
    <>
        <defs>
            <Rad id={u + "a"} s={[[0, "#FFE58A"], [0.55, "#FFC53D"], [1, "#EE8F1C"]]} />
            <Lin id={u + "b"} s={[[0, "#FFD866"], [1, "#F3A128"]]} />
            <Rad id={u + "c"} s={[[0, "#FFFFFF"], [0.6, "#FFF0DC"], [1, "#F4C99A"]]} />
            <clipPath id={u + "d"}>
                <path d="M 158 166 C 150 98 200 62 256 62 C 312 62 362 98 354 166 Z" />
            </clipPath>
        </defs>
        <path d="M 158 166 C 150 98 200 62 256 62 C 312 62 362 98 354 166 Z" fill={`url(#${u}a)`} />
        <g clipPath={`url(#${u}d)`} fill="none" strokeLinecap="round">
            {[-78, -52, -26, 0, 26, 52, 78].map((x) => (
                <path key={x} d={`M ${256 + x * 1.12} 170 C ${256 + x * 1.16} 120 ${256 + x * 0.7} 82 256 58`} stroke="#D97B12" strokeOpacity=".32" strokeWidth="5" />
            ))}
            {[-65, -39, -13].map((x) => (
                <path key={x} d={`M ${256 + x * 1.12} 160 C ${256 + x * 1.16} 118 ${256 + x * 0.7} 88 ${256 + x * 0.25} 70`} stroke="#FFF3BF" strokeOpacity=".55" strokeWidth="5" />
            ))}
        </g>
        <g>
            <circle cx="256" cy="54" r="24" fill={`url(#${u}c)`} />
            {Array.from({ length: 9 }, (_, i) => (i / 9) * Math.PI * 2).map((a) => (
                <circle key={a} cx={256 + Math.cos(a) * 19} cy={54 + Math.sin(a) * 19} r="10" fill={`url(#${u}c)`} />
            ))}
            <circle cx="250" cy="47" r="13" fill="#fff" opacity=".75" />
        </g>
        <path d="M 160 140 Q 256 124 352 140 Q 368 143 367 160 L 366 176 Q 364 190 349 188 Q 256 176 163 188 Q 148 190 146 176 L 145 160 Q 144 143 160 140 Z" fill={`url(#${u}b)`} />
        {Array.from({ length: 15 }, (_, i) => i - 7).map((i) => (
            <path key={i} d={`M ${256 + i * 14.2} ${137 + i * i * 0.12} v 38`} stroke="#DA8017" strokeOpacity=".34" strokeWidth="4.5" strokeLinecap="round" />
        ))}
        <path d="M 162 146 Q 256 131 350 146" fill="none" stroke="#FFF3BF" strokeOpacity=".7" strokeWidth="4" strokeLinecap="round" />
        <g transform="rotate(4 318 160)">
            <rect x="302" y="146" width="34" height="27" rx="7" fill="#6B4FE0" />
            <path d="M 313 166 C 308 156 315 151 327 152 C 329 162 324 168 313 166 Z" fill="#C6E26B" />
        </g>
    </>
)

const Bow: Art = ({ u }) => (
    <g transform="translate(326 128) rotate(20) scale(1.05)">
        <defs>
            <Lin id={u + "a"} s={[[0, "#FFA3C4"], [0.5, "#FF5C93"], [1, "#DB2C6E"]]} />
            <Lin id={u + "b"} s={[[0, "#E23A78"], [1, "#A91652"]]} />
            <Rad id={u + "c"} s={[[0, "#FFC1D8"], [0.6, "#FF6FA2"], [1, "#DB2C6E"]]} />
        </defs>
        <path d="M -4 4 C -10 24 -22 38 -34 48 L -18 50 L -14 62 C -2 46 6 26 6 6 Z" fill={`url(#${u}b)`} />
        <path d="M 4 4 C 10 22 24 34 38 42 L 23 47 L 21 60 C 6 48 -4 26 -4 6 Z" fill={`url(#${u}a)`} />
        <path d="M 0 0 C -14 -34 -58 -46 -68 -26 C -76 -8 -74 22 -60 28 C -42 34 -14 20 0 4 Z" fill={`url(#${u}a)`} />
        <path d="M 0 0 C 14 -34 58 -46 68 -26 C 76 -8 74 22 60 28 C 42 34 14 20 0 4 Z" fill={`url(#${u}a)`} />
        <path d="M -8 0 C -24 -16 -46 -20 -52 -10 C -56 2 -50 12 -42 13 C -30 14 -18 8 -8 3 Z" fill={`url(#${u}b)`} opacity=".72" />
        <path d="M 8 0 C 24 -16 46 -20 52 -10 C 56 2 50 12 42 13 C 30 14 18 8 8 3 Z" fill={`url(#${u}b)`} opacity=".72" />
        <path d="M -60 -26 C -52 -36 -34 -32 -22 -23" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="5" strokeLinecap="round" />
        <path d="M 24 -24 C 36 -32 48 -34 56 -30" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="5" strokeLinecap="round" />
        <rect x="-15" y="-17" width="30" height="36" rx="13" fill={`url(#${u}c)`} />
        <ellipse cx="-4" cy="-8" rx="5" ry="4" fill="#fff" opacity=".7" />
    </g>
)

const Party: Art = ({ u }) => (
    <g transform="rotate(9 256 150)">
        <defs>
            <Lin id={u + "a"} x2={1} y2={0} s={[[0, "#5FE3D0"], [0.45, "#27C2B4"], [1, "#0C8C93"]]} />
            <Lin id={u + "b"} x2={1} y2={0} s={[[0, "#FFF6D6"], [0.5, "#FFDF7A"], [1, "#F2A93B"]]} />
            <Rad id={u + "c"} s={[[0, "#FFC2D6"], [0.6, "#FF6F9F"], [1, "#DD3A74"]]} />
            <Lin id={u + "e"} s={[[0, "#FF8DB3"], [1, "#E9467F"]]} />
            <clipPath id={u + "d"}>
                <path d="M 190 156 L 248 38 Q 256 26 264 38 L 322 156 Q 256 172 190 156 Z" />
            </clipPath>
        </defs>
        <g clipPath={`url(#${u}d)`}>
            <rect x="180" y="20" width="160" height="160" fill={`url(#${u}a)`} />
            {[0, 1, 2, 3].map((i) => (
                <path key={i} d={`M 170 ${178 - i * 38} C 220 ${182 - i * 38} 290 ${160 - i * 38} 340 ${128 - i * 38} L 340 ${111 - i * 38} C 290 ${143 - i * 38} 220 ${165 - i * 38} 170 ${161 - i * 38} Z`} fill={`url(#${u}b)`} />
            ))}
            <path d="M 248 34 L 196 150 L 216 154 Z" fill="#fff" opacity=".28" />
        </g>
        {Array.from({ length: 11 }, (_, i) => i - 5).map((i) => (
            <circle key={i} cx={256 + i * 13} cy={159 - i * i * 0.28} r="11" fill={`url(#${u}e)`} />
        ))}
        {Array.from({ length: 10 }, (_, i) => i - 4.5).map((i) => (
            <circle key={i} cx={254 + i * 13} cy={155 - i * i * 0.28} r="3.4" fill="#fff" opacity=".5" />
        ))}
        {Array.from({ length: 10 }, (_, i) => (i / 10) * Math.PI * 2).map((a) => (
            <circle key={a} cx={256 + Math.cos(a) * 14} cy={36 + Math.sin(a) * 14} r="8.5" fill={`url(#${u}c)`} />
        ))}
        <circle cx="256" cy="36" r="15" fill={`url(#${u}c)`} />
        <circle cx="250" cy="30" r="5" fill="#fff" opacity=".65" />
    </g>
)

const Crown: Art = ({ u }) => (
    <g transform="rotate(-4 256 150)">
        <defs>
            <Lin id={u + "a"} s={[[0, "#FFF0A6"], [0.45, "#FFCB3C"], [1, "#EE9716"]]} />
            <Lin id={u + "b"} s={[[0, "#D98A12"], [1, "#B0660A"]]} />
            <Lin id={u + "c"} x2={1} y2={0} s={[[0, "#F6AE26"], [0.28, "#FFEFA0"], [0.6, "#FFC93B"], [1, "#E08A10"]]} />
            <Rad id={u + "p"} s={[[0, "#FFFFFF"], [0.5, "#FFF1DE"], [1, "#E9BFA0"]]} />
            <Rad id={u + "r"} s={[[0, "#FF9DBB"], [0.5, "#F43B76"], [1, "#A80F47"]]} />
            <Rad id={u + "g"} s={[[0, "#B9FFE4"], [0.5, "#25CF9A"], [1, "#0A7C62"]]} />
        </defs>
        <path d="M 180 112 L 204 82 L 228 108 L 256 74 L 284 108 L 308 82 L 332 112 L 326 146 Q 256 126 186 146 Z" fill={`url(#${u}b)`} />
        <path d="M 178 150 L 164 88 Q 163 80 170 85 L 206 114 L 250 58 Q 256 51 262 58 L 306 114 L 342 85 Q 349 80 348 88 L 334 150 Q 256 172 178 150 Z" fill={`url(#${u}a)`} />
        <path d="M 172 94 L 183 146 L 206 122 Z M 254 62 L 218 112 L 236 140 Z" fill="#fff" opacity=".35" />
        <path d="M 179 142 Q 256 164 333 142 Q 340 141 339 149 L 336 164 Q 335 170 329 172 Q 256 192 183 172 Q 177 170 176 164 L 173 149 Q 172 141 179 142 Z" fill={`url(#${u}c)`} />
        <circle cx="166" cy="82" r="11" fill={`url(#${u}p)`} />
        <circle cx="256" cy="52" r="13" fill={`url(#${u}p)`} />
        <circle cx="346" cy="82" r="11" fill={`url(#${u}p)`} />
        <path d="M 256 88 L 270 108 L 256 132 L 242 108 Z" fill={`url(#${u}r)`} />
        <path d="M 256 88 L 262 108 L 256 132 L 242 108 Z" fill="#fff" opacity=".22" />
        <circle cx="208" cy="162" r="7.5" fill={`url(#${u}g)`} />
        <circle cx="256" cy="169" r="8.5" fill={`url(#${u}r)`} />
        <circle cx="304" cy="162" r="7.5" fill={`url(#${u}g)`} />
        <circle cx="206" cy="159" r="2.3" fill="#fff" opacity=".85" />
        <circle cx="253" cy="166" r="2.6" fill="#fff" opacity=".85" />
        <circle cx="302" cy="159" r="2.3" fill="#fff" opacity=".85" />
    </g>
)

const Wizard: Art = ({ u }) => (
    <g transform="rotate(-3 256 150)">
        <defs>
            <Lin id={u + "a"} x2={1} y2={0.35} s={[[0, "#6E7BFF"], [0.45, "#3A3FC4"], [1, "#1D1B6E"]]} />
            <Rad id={u + "b"} cx={0.3} cy={0.2} s={[[0, "#6671F5"], [0.6, "#3035AE"], [1, "#191860"]]} />
            <Lin id={u + "c"} x2={1} y2={0} s={[[0, "#FFE58A"], [0.5, "#FFC53D"], [1, "#E08A10"]]} />
        </defs>
        <ellipse cx="256" cy="156" rx="138" ry="24" fill={`url(#${u}b)`} />
        <path d="M 178 150 C 196 108 214 66 254 40 C 286 20 326 22 346 48 C 350 55 344 60 337 57 C 318 48 304 56 306 76 C 308 104 322 126 334 150 Q 256 174 178 150 Z" fill={`url(#${u}a)`} />
        <path d="M 196 134 C 212 98 228 68 258 48" fill="none" stroke="#B9C2FF" strokeOpacity=".55" strokeWidth="7" strokeLinecap="round" />
        <path d="M 304 72 C 296 60 284 58 272 62" fill="none" stroke="#14124F" strokeOpacity=".4" strokeWidth="6" strokeLinecap="round" />
        <path d="M 185 134 Q 256 158 326 134 L 335 152 Q 256 178 177 152 Z" fill={`url(#${u}c)`} />
        <rect x="240" y="142" width="32" height="26" rx="6" fill="#FFF3C4" />
        <rect x="247" y="148.5" width="18" height="13" rx="3" fill="#3A3FC4" />
        <path d={star(262, 100, 17)} fill="#FFE58A" />
        <path d={star(228, 116, 8)} fill="#fff" opacity=".9" />
        <path d={star(288, 122, 7)} fill="#fff" opacity=".8" />
        <circle cx="282" cy="80" r="3.5" fill="#FFE58A" />
        <circle cx="248" cy="74" r="2.5" fill="#fff" opacity=".8" />
        <path d={star(345, 60, 13)} fill="#FFE58A" />
    </g>
)

const HATS: Record<string, { art: Art; bg: [string, string]; bgDark: [string, string] }> = {
    "hat:beanie": { art: Beanie, bg: ["#E9F7C8", "#BFE08A"], bgDark: ["#3C4A24", "#222B15"] },
    "hat:bow": { art: Bow, bg: ["#FFE9D6", "#FFC6A8"], bgDark: ["#4D3228", "#2B1B17"] },
    "hat:party": { art: Party, bg: ["#FFF3C2", "#FFD975"], bgDark: ["#4B3D1C", "#292110"] },
    "hat:crown": { art: Crown, bg: ["#FFE0EA", "#FFB3CB"], bgDark: ["#4C2838", "#2A1620"] },
    "hat:wizard": { art: Wizard, bg: ["#D8F1FF", "#A3D6F7"], bgDark: ["#1F3E52", "#11222F"] },
}

// Шар шапки: той самий простір, що й анімація Глоба, тож шапка завжди на голові.
export function HatLayer({ hat }: { hat: string | null }) {
    const u = uid()
    const Hat = hat ? HATS[hat]?.art : null
    if (!Hat) return null
    return (
        <svg
            key={hat}
            viewBox="0 0 512 512"
            preserveAspectRatio="xMidYMid meet"
            aria-hidden="true"
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%", overflow: "visible", pointerEvents: "none", animation: "gm-hat .6s cubic-bezier(0.34, 1.45, 0.55, 1)" }}
        >
            <Hat u={u} />
        </svg>
    )
}

// Портрет Глоба — точна копія першого кадру анімації.
function GlobBust({ hat, u }: { hat?: string | null; u: string }) {
    const Hat = hat ? HATS[hat]?.art : null
    return (
        <>
            <defs>
                <Lin id={u + "body"} s={[[0, "#8A74DC"], [0.4, "#775FC8"], [1, "#4D048A"]]} />
                <Lin id={u + "lf"} x2={1} y2={1} s={[[0, "#CBE67B"], [1, "#9ABB45"]]} />
                <clipPath id={u + "eyeL"}><circle cx="203" cy="231" r="36" /></clipPath>
                <clipPath id={u + "eyeR"}><circle cx="308" cy="231" r="36" /></clipPath>
                <clipPath id={u + "head"}><rect x="146" y="142" width="220" height="184" rx="73" /></clipPath>
            </defs>
            <path d="M 247 131 C 222 102 238 68 308 63 C 317 98 314 140 247 131 Z" fill={`url(#${u}lf)`} />
            <path d="M 252 126 C 262 106 278 90 298 75" fill="none" stroke="#7E9E33" strokeOpacity=".6" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M 250 128 L 252 146" stroke="#7E9E33" strokeWidth="6" strokeLinecap="round" />
            <rect x="146" y="142" width="220" height="184" rx="73" fill={`url(#${u}body)`} />
            {/* тінь від шапки */}
            {Hat && hat !== "hat:bow" && <ellipse cx="256" cy="166" rx={hat === "hat:party" ? 72 : hat === "hat:crown" ? 86 : 116} ry={hat === "hat:party" ? 14 : hat === "hat:crown" ? 20 : 28} fill="#2B0560" opacity=".22" clipPath={`url(#${u}head)`} />}
            <circle cx="203" cy="231" r="36" fill="#fff" />
            <circle cx="308" cy="231" r="36" fill="#fff" />
            <ellipse cx="214" cy="207" rx="29" ry="30" fill="#0B0712" clipPath={`url(#${u}eyeL)`} />
            <ellipse cx="315" cy="205" rx="30" ry="30" fill="#0B0712" clipPath={`url(#${u}eyeR)`} />
            <path d="M 243 255 Q 249 266 257 266 Q 266 265 269 254" fill="none" stroke="#0B0712" strokeWidth="4" strokeLinecap="round" />
            {Hat && <Hat u={u} />}
        </>
    )
}

const tile: React.CSSProperties = { display: "block", width: "100%", height: "100%" }

// ---------- превʼю шапки ----------
export function HatPreview({ hat, dark }: { hat: string; dark: boolean }) {
    const u = uid()
    const h = HATS[hat]
    const [a, b] = dark ? h.bgDark : h.bg
    return (
        <svg viewBox="82 6 348 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true" style={tile}>
            <defs>
                <Lin id={u + "bg"} x2={0.6} s={[[0, a], [1, b]]} />
                <Rad id={u + "halo"} cx={0.5} cy={0.5} r={0.5} s={[[0, "#fff", dark ? 0.2 : 0.85], [1, "#fff", 0]]} />
            </defs>
            <rect x="0" y="-60" width="512" height="420" fill={`url(#${u}bg)`} />
            <circle cx="256" cy="180" r="170" fill={`url(#${u}halo)`} />
            <g fill="#fff" opacity={dark ? 0.35 : 0.9}>
                <path d={star(122, 74, 13)} />
                <path d={star(396, 118, 10)} />
                <circle cx="106" cy="142" r="4" />
                <circle cx="388" cy="52" r="5" />
            </g>
            <GlobBust hat={hat} u={u} />
        </svg>
    )
}

// ---------- фони картки Глоба ----------
function Leafy({ x, y, r, s, fill, o = 1 }: { x: number; y: number; r: number; s: number; fill: string; o?: number }) {
    return (
        <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`} opacity={o}>
            <path d="M 0 0 C -34 -30 -30 -86 0 -120 C 30 -86 34 -30 0 0 Z" fill={fill} />
            <path d="M 0 0 L 0 -104 M 0 -28 L 15 -46 M 0 -28 L -15 -46 M 0 -54 L 14 -72 M 0 -54 L -14 -72" stroke="#fff" strokeOpacity=".32" strokeWidth="2.5" strokeLinecap="round" fill="none" />
        </g>
    )
}
function Cloud({ x, y, s, fill, o }: { x: number; y: number; s: number; fill: string; o: number }) {
    return <path transform={`translate(${x} ${y}) scale(${s})`} d="M 0 0 C -16 0 -18 -20 -2 -22 C 0 -40 28 -44 34 -26 C 46 -36 64 -26 60 -12 C 74 -12 74 0 62 0 Z" fill={fill} opacity={o} />
}

// Малюнок поверх градієнта. Праворуч лежить текст, тож там усе світле й неконтрастне.
export function CardDecor({ id, dark }: { id: string; dark: boolean }) {
    const u = uid()
    let art: JSX.Element
    if (id === "card:peach") {
        const [sun, d1, d2, d3] = dark ? ["#C96F48", "#4B3026", "#3E271F", "#2E1C16"] : ["#FF9C72", "#FFD3BB", "#FFC4A6", "#FFB28F"]
        art = (
            <>
                <defs>
                    <Lin id={u + "s"} s={[[0, dark ? "#E08A5C" : "#FFC79C"], [1, sun, 0.35]]} />
                </defs>
                <circle cx="96" cy="112" r="84" fill={`url(#${u}s)`} opacity={dark ? 0.45 : 0.75} />
                <path d="M 0 176 C 70 148 130 160 190 180 C 250 200 310 182 358 160 L 358 252 L 0 252 Z" fill={d1} opacity=".8" />
                <path d="M 0 206 C 60 184 120 196 180 208 C 250 222 300 214 358 196 L 358 252 L 0 252 Z" fill={d2} opacity=".85" />
                <path d="M 0 232 C 80 214 160 226 220 234 C 280 240 320 236 358 228 L 358 252 L 0 252 Z" fill={d3} opacity=".85" />
            </>
        )
    } else if (id === "card:mint") {
        const [l1, l2, l3] = dark ? ["#2F6B55", "#245443", "#1C4236"] : ["#8FDCBD", "#A6E5CB", "#C4F0DE"]
        art = (
            <>
                <circle cx="96" cy="126" r="92" fill={dark ? "#2C5B4A" : "#fff"} opacity={dark ? 0.35 : 0.6} />
                <Leafy x={-8} y={262} r={14} s={1.25} fill={l1} />
                <Leafy x={10} y={270} r={48} s={1.1} fill={l2} />
                <Leafy x={-14} y={40} r={118} s={0.8} fill={l2} o={0.8} />
                <Leafy x={192} y={268} r={-18} s={0.9} fill={l2} o={0.75} />
                <Leafy x={196} y={272} r={18} s={0.7} fill={l3} o={0.8} />
                <Leafy x={368} y={-6} r={-128} s={0.95} fill={l3} o={0.9} />
                <Leafy x={370} y={262} r={-34} s={0.95} fill={l3} o={0.75} />
            </>
        )
    } else if (id === "card:dusk") {
        const cl = dark ? "#6E55A6" : "#FFFFFF"
        art = (
            <>
                <defs>
                    <Rad id={u + "m"} s={[[0, dark ? "#FFF3D6" : "#FFFDF4"], [1, dark ? "#E3BFEA" : "#FFD9C9"]]} />
                </defs>
                <circle cx="54" cy="58" r="52" fill="#fff" opacity={dark ? 0.06 : 0.35} />
                <circle cx="54" cy="58" r="30" fill={`url(#${u}m)`} />
                <g fill={dark ? "#FFE9F8" : "#fff"}>
                    <path d={star(172, 34, 8)} /><path d={star(326, 26, 6)} opacity=".7" /><path d={star(20, 128, 6)} />
                    <circle cx="128" cy="22" r="2.5" /><circle cx="230" cy="18" r="2" /><circle cx="180" cy="98" r="2.5" />
                </g>
                <Cloud x={-20} y={216} s={1.7} fill={cl} o={dark ? 0.32 : 0.6} />
                <Cloud x={112} y={196} s={1.1} fill={cl} o={dark ? 0.22 : 0.45} />
                <Cloud x={226} y={246} s={2.2} fill={cl} o={dark ? 0.2 : 0.35} />
                <path d="M 0 226 C 50 206 90 216 126 224 C 180 236 250 226 358 238 L 358 252 L 0 252 Z" fill={cl} opacity={dark ? 0.3 : 0.6} />
            </>
        )
    } else if (id === "card:aurora") {
        art = (
            <>
                <defs>
                    <Lin id={u + "1"} s={[[0, "#3EE6B0", 0], [0.55, "#3EE6B0", dark ? 0.5 : 0.55], [1, "#3EE6B0", 0]]} />
                    <Lin id={u + "2"} s={[[0, "#9A7BFF", 0], [0.55, "#9A7BFF", dark ? 0.55 : 0.5], [1, "#9A7BFF", 0]]} />
                </defs>
                <path d="M -10 60 C 50 0 90 90 150 40 C 210 -10 270 70 368 10 L 368 110 C 280 160 220 80 150 140 C 90 190 50 100 -10 160 Z" fill={`url(#${u}1)`} />
                <path d="M -10 110 C 40 60 110 130 180 90 C 240 56 300 120 368 70 L 368 170 C 300 210 240 150 180 184 C 110 220 40 160 -10 210 Z" fill={`url(#${u}2)`} />
                <g fill="#fff"><path d={star(30, 40, 7)} /><path d={star(186, 28, 5)} /><circle cx="336" cy="40" r="2.5" /><circle cx="170" cy="76" r="2" /></g>
                <path d="M 0 214 L 40 184 L 66 202 L 112 166 L 150 200 L 186 184 L 232 212 L 290 188 L 358 216 L 358 252 L 0 252 Z" fill={dark ? "#1B2A52" : "#A99BE8"} opacity={dark ? 0.8 : 0.32} />
                <path d="M 0 234 L 60 212 L 120 230 L 180 214 L 250 234 L 310 220 L 358 232 L 358 252 L 0 252 Z" fill={dark ? "#131E3E" : "#8C7FD8"} opacity={dark ? 0.9 : 0.35} />
            </>
        )
    } else {
        const [h1, h2, h3] = dark ? ["#2C381F", "#35451F", "#3F5324"] : ["#D9EEB2", "#CBE69B", "#BADB80"]
        art = (
            <>
                <circle cx="92" cy="112" r="80" fill={dark ? "#C6E26B" : "#fff"} opacity={dark ? 0.07 : 0.7} />
                <path d="M 0 192 C 60 150 130 160 180 190 C 240 170 310 172 358 196 L 358 252 L 0 252 Z" fill={h1} opacity=".8" />
                <path d="M 0 218 C 70 190 150 200 200 218 C 260 204 320 210 358 222 L 358 252 L 0 252 Z" fill={h2} opacity=".85" />
                <path d="M 0 238 C 90 220 190 228 260 238 C 300 242 330 240 358 238 L 358 252 L 0 252 Z" fill={h3} opacity=".85" />
                <Leafy x={16} y={236} r={-16} s={0.36} fill={dark ? "#6E8C35" : "#9CC352"} />
                <Leafy x={17} y={236} r={24} s={0.3} fill={dark ? "#5C772C" : "#AFD166"} />
            </>
        )
    }
    return (
        <svg viewBox="0 0 358 252" preserveAspectRatio="xMinYMax slice" aria-hidden="true" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }}>
            {art}
        </svg>
    )
}

export function CardPreview({ id, hat, dark, fallback }: { id: string; hat: string | null; dark: boolean; fallback: string }) {
    const u = uid()
    return (
        <div style={{ position: "relative", width: "100%", height: "100%", overflow: "hidden", background: cardBackground(id, dark, fallback) }}>
            <CardDecor id={id} dark={dark} />
            <svg viewBox="96 20 320 300" preserveAspectRatio="xMidYMax meet" aria-hidden="true" style={{ position: "absolute", left: "2%", bottom: 0, width: "56%", height: "72%" }}>
                <GlobBust hat={hat} u={u} />
            </svg>
        </div>
    )
}

// ---------- пейзажі сцен (стоять на нижньому краї, ширина 100%) ----------
const pine = (x: number, y: number, h: number) => {
    const w = h * 0.36
    return `M ${x} ${y - h} L ${x + w * 0.5} ${y - h * 0.62} L ${x + w * 0.28} ${y - h * 0.62} L ${x + w * 0.78} ${y - h * 0.3} L ${x + w * 0.46} ${y - h * 0.3} L ${x + w} ${y} L ${x - w} ${y} L ${x - w * 0.46} ${y - h * 0.3} L ${x - w * 0.78} ${y - h * 0.3} L ${x - w * 0.28} ${y - h * 0.62} L ${x - w * 0.5} ${y - h * 0.62} Z`
}
const noise = (i: number, n: number) => ((((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1) + 1) % 1)
const forest = (seed: number, y: number, min: number, max: number, step: number) =>
    Array.from({ length: Math.ceil(420 / step) }, (_, i) => pine(i * step + noise(i, seed) * step * 0.6 - 6, y + noise(i, seed + 3) * 6, min + noise(i, seed + 7) * (max - min))).join(" ")

const AURORA_PINES = forest(1, 160, 22, 54, 15)
const STARS_PINES = forest(5, 162, 16, 40, 13)
const RAIN_BACK = forest(9, 196, 60, 104, 24)
const RAIN_MID = forest(12, 226, 74, 124, 30)
const RAIN_FRONT = forest(15, 262, 70, 120, 38)

const ground: React.CSSProperties = { position: "absolute", left: 0, bottom: 0, width: "100%", height: "auto", display: "block", overflow: "visible" }

export function AuroraLand() {
    const u = uid()
    return (
        <svg viewBox="0 0 400 160" aria-hidden="true" style={ground}>
            <defs>
                <Lin id={u + "a"} s={[[0, "#2C5C7E"], [1, "#143049"]]} />
                <Lin id={u + "b"} s={[[0, "#17405A"], [1, "#0B2236"]]} />
            </defs>
            <path d="M 0 96 L 52 50 L 84 78 L 138 22 L 190 76 L 226 52 L 282 92 L 334 46 L 400 90 L 400 160 L 0 160 Z" fill={`url(#${u}a)`} />
            <path d="M 138 22 L 118 43 L 130 48 L 140 41 L 150 50 L 160 45 Z M 334 46 L 318 60 L 328 64 L 337 58 L 346 64 L 354 59 Z M 52 50 L 38 62 L 48 65 L 56 60 L 66 62 Z" fill="#CFFBEA" opacity=".8" />
            <path d="M 0 124 C 70 96 130 112 200 118 C 270 124 330 100 400 116 L 400 160 L 0 160 Z" fill={`url(#${u}b)`} />
            <path d={AURORA_PINES} fill="#06131F" />
        </svg>
    )
}

// Стрічки сяйва: вертикальні пасма світла, що тануть догори.
export function AuroraSky() {
    const u = uid()
    return (
        <svg viewBox="0 0 400 220" aria-hidden="true" preserveAspectRatio="none" style={{ position: "absolute", left: 0, top: "4%", width: "100%", height: "62%", overflow: "visible" }}>
            <defs>
                <Lin id={u + "a"} s={[[0, "#3EF0B4", 0], [0.75, "#3EF0B4", 0.6], [1, "#C9FFE9", 0.9]]} />
                <Lin id={u + "b"} s={[[0, "#9A7BFF", 0], [0.7, "#8E6CF0", 0.55], [1, "#5FE0E8", 0.75]]} />
            </defs>
            <path className="gm-ribbon" d="M -20 30 C 60 -30 130 40 210 0 C 290 -40 350 10 420 -20 L 420 92 C 350 130 290 70 210 116 C 130 160 60 80 -20 142 Z" fill={`url(#${u}b)`} />
            <path className="gm-ribbon" style={{ animationDelay: "-6s" }} d="M -20 96 C 50 40 110 110 180 76 C 260 36 320 100 420 50 L 420 146 C 320 196 260 124 180 170 C 110 206 50 130 -20 190 Z" fill={`url(#${u}a)`} />
        </svg>
    )
}

export function StarsLand() {
    const u = uid()
    return (
        <svg viewBox="0 0 400 160" aria-hidden="true" style={ground}>
            <defs>
                <Lin id={u + "a"} s={[[0, "#3A3C93"], [1, "#1C1D55"]]} />
                <Lin id={u + "b"} s={[[0, "#24256A"], [1, "#101036"]]} />
                <Rad id={u + "g"} cx={0.5} cy={0.5} r={0.5} s={[[0, "#FFC46B", 0.75], [1, "#FFC46B", 0]]} />
                <Lin id={u + "t"} x2={1} s={[[0, "#FFD98A"], [1, "#F58A4B"]]} />
            </defs>
            <path d="M 0 92 C 50 58 96 66 146 88 C 200 58 262 52 312 84 C 346 66 378 68 400 80 L 400 160 L 0 160 Z" fill={`url(#${u}a)`} />
            <path d="M 0 124 C 80 96 160 108 230 124 C 290 104 350 106 400 120 L 400 160 L 0 160 Z" fill={`url(#${u}b)`} />
            <path d={STARS_PINES} fill="#08081F" />
            <circle cx="312" cy="136" r="46" fill={`url(#${u}g)`} />
            <path d="M 312 112 L 340 152 L 284 152 Z" fill={`url(#${u}t)`} />
            <path d="M 312 112 L 320 152 L 304 152 Z" fill="#5A2A1E" opacity=".75" />
            <path d="M 0 152 C 120 144 280 146 400 152 L 400 160 L 0 160 Z" fill="#06061A" />
        </svg>
    )
}

export function SunsetLand() {
    const u = uid()
    return (
        <svg viewBox="0 0 400 160" aria-hidden="true" style={ground}>
            <defs>
                <Lin id={u + "s"} s={[[0, "#FFF3B8"], [1, "#FF9A5C"]]} />
                <Rad id={u + "g"} cx={0.5} cy={0.5} r={0.5} s={[[0, "#FFE29A", 0.7], [1, "#FFB36B", 0]]} />
                <Lin id={u + "w"} s={[[0, "#F0668C"], [1, "#4A1F7A"]]} />
                <Lin id={u + "m"} s={[[0, "#A23C96"], [1, "#7A2C8C"]]} />
                <clipPath id={u + "c"}><rect x="0" y="-200" width="400" height="296" /></clipPath>
            </defs>
            <g clipPath={`url(#${u}c)`}>
                <circle cx="200" cy="56" r="150" fill={`url(#${u}g)`} />
                <circle cx="200" cy="56" r="66" fill={`url(#${u}s)`} className="gm-sunsvg" />
                <path d="M -10 96 L 36 62 L 70 82 L 104 58 L 150 96 Z M 270 96 L 312 54 L 344 80 L 372 60 L 410 90 L 410 96 Z" fill={`url(#${u}m)`} />
            </g>
            <rect x="0" y="96" width="400" height="64" fill={`url(#${u}w)`} />
            <g fill="#FFE9A8" strokeLinecap="round">
                {[[100, 74, 4], [108, 100, 4], [117, 58, 4], [126, 84, 4], [136, 42, 4], [146, 56, 4]].map(([y, w, h], i) => (
                    <rect key={i} x={200 - w / 2 + (i % 2 ? 7 : -5)} y={y} width={w} height={h} rx="2" opacity={0.85 - i * 0.11} />
                ))}
            </g>
            <path d="M 0 160 L 0 134 C 34 128 62 140 92 160 Z M 400 160 L 400 126 C 362 124 330 142 306 160 Z" fill="#2B0F4D" />
        </svg>
    )
}

export function SunsetClouds() {
    return (
        <svg viewBox="0 0 400 120" aria-hidden="true" style={{ position: "absolute", left: 0, top: "8%", width: "100%", height: "auto", overflow: "visible" }}>
            <g fill="#FFD0C2">
                <rect x="24" y="34" width="112" height="13" rx="6.5" opacity=".42" /><rect x="58" y="21" width="58" height="13" rx="6.5" opacity=".42" />
                <rect x="268" y="66" width="120" height="13" rx="6.5" opacity=".36" /><rect x="290" y="53" width="60" height="13" rx="6.5" opacity=".36" />
            </g>
        </svg>
    )
}

// Дощ у лісі: у таймері це відео, тут — його мальована мініатюра.
export function RainPreview() {
    const u = uid()
    return (
        <svg viewBox="0 0 400 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true" style={{ ...tile, position: "absolute", inset: 0 }}>
            <defs>
                <Lin id={u + "s"} s={[[0, "#5E7F86"], [0.6, "#A9C4B4"], [1, "#CFE0C4"]]} />
                <Lin id={u + "f"} s={[[0, "#D9EBDD", 0], [0.55, "#D9EBDD", 0.5], [1, "#D9EBDD", 0]]} />
            </defs>
            <rect width="400" height="260" fill={`url(#${u}s)`} />
            <Cloud x={28} y={62} s={1.9} fill="#E6EFEA" o={0.55} />
            <Cloud x={216} y={48} s={2.3} fill="#E6EFEA" o={0.4} />
            <path d={RAIN_BACK} fill="#7FA596" />
            <rect y="180" width="400" height="80" fill="#7FA596" />
            <rect y="110" width="400" height="100" fill={`url(#${u}f)`} />
            <path d={RAIN_MID} fill="#3F7362" />
            <rect y="205" width="400" height="55" fill="#3F7362" />
            <rect y="150" width="400" height="90" fill={`url(#${u}f)`} opacity=".6" />
            <path d={RAIN_FRONT} fill="#17463B" />
            <path d="M 0 236 C 90 222 160 244 240 234 C 310 226 360 238 400 230 L 400 260 L 0 260 Z" fill="#17463B" />
            <g stroke="#fff" strokeLinecap="round" strokeWidth="2.6">
                {Array.from({ length: 34 }, (_, i) => {
                    const x = noise(i, 21) * 420, y = noise(i, 23) * 240, l = 12 + noise(i, 25) * 16
                    return <path key={i} d={`M ${x} ${y} l ${-l * 0.28} ${l}`} opacity={0.35 + noise(i, 27) * 0.45} />
                })}
            </g>
        </svg>
    )
}

// ---------- листочок-оберіг ----------
export function AmuletPreview({ dark }: { dark: boolean }) {
    const u = uid()
    return (
        <svg viewBox="0 0 360 170" preserveAspectRatio="xMidYMid slice" aria-hidden="true" style={tile}>
            <defs>
                <Lin id={u + "bg"} x2={0.7} s={dark ? [[0, "#1D4A52"], [1, "#142B45"]] : [[0, "#D5F8EE"], [1, "#A9D8FA"]]} />
                <Rad id={u + "h"} cx={0.5} cy={0.5} r={0.5} s={[[0, "#fff", dark ? 0.32 : 0.95], [1, "#fff", 0]]} />
                <Rad id={u + "o"} s={[[0, "#FFFFFF", 0.95], [0.45, "#C8F3F2", 0.75], [1, "#5DB6E6", 0.9]]} />
                <Lin id={u + "au"} x2={1} y2={1} s={[[0, "#FFF0A6"], [0.5, "#FFC53D"], [1, "#DE8A12"]]} />
                <Lin id={u + "l"} x2={1} y2={1} s={[[0, "#CDEB78"], [1, "#7CA82F"]]} />
            </defs>
            <rect width="360" height="170" fill={`url(#${u}bg)`} />
            <circle cx="180" cy="92" r="100" fill={`url(#${u}h)`} />
            <path d="M 96 -10 C 116 22 158 24 180 30 C 202 24 244 22 264 -10" fill="none" stroke={`url(#${u}au)`} strokeWidth="4" strokeLinecap="round" />
            <circle cx="180" cy="34" r="9" fill="none" stroke={`url(#${u}au)`} strokeWidth="5" />
            <circle cx="180" cy="96" r="54" fill={`url(#${u}au)`} />
            <circle cx="180" cy="96" r="46" fill={dark ? "#1B5C78" : "#8FD3EE"} />
            <circle cx="180" cy="96" r="46" fill={`url(#${u}o)`} />
            <path d="M 164 124 C 142 96 158 68 206 64 C 212 98 200 128 164 124 Z" fill={`url(#${u}l)`} />
            <path d="M 160 131 C 168 108 180 92 196 76 M 173 106 L 172 90 M 173 106 L 190 104" fill="none" stroke="#fff" strokeOpacity=".65" strokeWidth="3" strokeLinecap="round" />
            <path d="M 144 86 A 38 38 0 0 1 168 60" fill="none" stroke="#fff" strokeOpacity=".9" strokeWidth="6" strokeLinecap="round" />
            <g fill={dark ? "#D9FBFF" : "#fff"}>
                <path d={star(92, 64, 13)} /><path d={star(276, 56, 10)} /><path d={star(262, 128, 14)} /><path d={star(104, 130, 8)} />
                <circle cx="66" cy="104" r="3.5" /><circle cx="300" cy="96" r="4" /><circle cx="126" cy="38" r="3" />
            </g>
            <Leafy x={-6} y={182} r={38} s={0.7} fill={dark ? "#2E7566" : "#8EDBC0"} o={0.8} />
            <Leafy x={366} y={182} r={-38} s={0.7} fill={dark ? "#2A5F85" : "#8CC4F0"} o={0.8} />
        </svg>
    )
}
