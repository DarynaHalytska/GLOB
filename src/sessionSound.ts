// Звук помодоро-сесії, який не зникає, коли екран вимкнено або відкрито іншу вкладку.
//
// Мобільні браузери ставлять на паузу <video> у фоні й «заморожують» таймери JavaScript, але
// продовжують грати <audio>. Тому вся сесія збирається в одну доріжку: дощ потрібної тривалості,
// а одразу за ним — сигнал завершення. Навіть якщо скрипт спить, сигнал пролунає вчасно.
//
// rain.mp3 і done.mp3 мають однаковий формат (MP3 CBR 96 кбіт/с, 48 кГц, без ID3/Xing), тож їхні
// кадри можна просто склеювати. Якщо змінюєш ці файли — збережи формат.
const FRAME_BYTES = 288
const FRAME_MS = 24
const CHIME_WINDOW_MS = 2500
const DRIFT_MS = 1500

export type SoundState = {
    ambience: string
    chime: string
    totalMs: number
    /** скільки мілісекунд сесії вже минуло */
    position: () => number
}

const fetchBlob = async (url: string) => {
    const r = await fetch(url)
    if (!r.ok) throw new Error(`${r.status} ${url}`)
    return r.blob()
}

export class SessionSound {
    private el: HTMLAudioElement | null = null
    private blobs = new Map<string, Blob>()
    private trackUrl = ""
    private trackKey = ""
    private state: SoundState | null = null

    private audio() {
        if (!this.el) {
            const el = new Audio()
            el.preload = "auto"
            const sync = () => this.sync()
            el.addEventListener("loadedmetadata", sync)
            el.addEventListener("playing", sync)
            this.el = el
        }
        return this.el
    }

    preload(...urls: string[]) {
        for (const url of urls) {
            if (!url || this.blobs.has(url)) continue
            fetchBlob(url)
                .then((b) => this.blobs.set(url, b))
                .catch(() => {})
        }
    }

    // Одна доріжка на всю сесію. Якщо файли ще не завантажились — null.
    private buildTrack(s: SoundState) {
        const key = `${s.ambience}|${s.chime}|${s.totalMs}`
        if (key === this.trackKey) return this.trackUrl
        const loop = this.blobs.get(s.ambience)
        const chime = this.blobs.get(s.chime)
        if (!loop || !chime) return null
        const bytes = Math.round(s.totalMs / FRAME_MS) * FRAME_BYTES
        const parts: Blob[] = Array(Math.floor(bytes / loop.size)).fill(loop)
        parts.push(loop.slice(0, bytes % loop.size), chime)
        if (this.trackUrl) URL.revokeObjectURL(this.trackUrl)
        this.trackUrl = URL.createObjectURL(new Blob(parts, { type: "audio/mpeg" }))
        this.trackKey = key
        return this.trackUrl
    }

    private setSource(url: string, loop: boolean) {
        const el = this.audio()
        el.loop = loop
        if (el.src !== new URL(url, location.href).href) el.src = url
    }

    /** Викликати одразу після натискання: iOS дозволяє звук лише у відповідь на дотик. */
    play(s: SoundState) {
        this.state = s
        const track = this.buildTrack(s)
        // Запасний варіант, поки файли вантажаться: дощ по колу, сигнал — окремо в finish().
        this.setSource(track ?? s.ambience, !track)
        this.resume()
    }

    /** Сцена без фонового звуку: лише готуємо сигнал завершення. */
    arm(chime: string) {
        this.state = null
        if (!chime) return
        this.setSource(chime, false)
        this.audio().load()
    }

    /** Відновити після дзвінка чи повернення на вкладку й наздогнати таймер. */
    resume() {
        if (!this.state) return
        this.sync()
        this.audio().play().catch(() => {})
    }

    private sync() {
        const el = this.el
        if (!el || !this.state || el.readyState < 1) return
        const target = this.state.position()
        if (el.loop || target >= this.state.totalMs) return
        if (Math.abs(el.currentTime * 1000 - target) > DRIFT_MS) el.currentTime = target / 1000
    }

    pause() {
        this.el?.pause()
    }

    stop() {
        this.state = null
        this.el?.pause()
    }

    setMuted(muted: boolean) {
        this.audio().muted = muted
    }

    /** Кінець сесії. Якщо сигнал уже лунає (або пролунав) у доріжці — не дублюємо його. */
    finish(chime: string) {
        const el = this.audio()
        const s = this.state
        this.state = null
        const wasMuted = el.muted
        el.muted = false
        if (s && !el.loop) {
            const nearEnd = el.currentTime * 1000 > s.totalMs - CHIME_WINDOW_MS
            if (nearEnd && !el.paused) return
            if (nearEnd && el.ended && !wasMuted) return
            el.currentTime = s.totalMs / 1000
        } else if (chime) {
            this.setSource(chime, false)
            el.currentTime = 0
        }
        el.play().catch(() => {})
    }

    dispose() {
        this.stop()
        this.el?.removeAttribute("src")
        this.el = null
        if (this.trackUrl) URL.revokeObjectURL(this.trackUrl)
        this.trackUrl = this.trackKey = ""
    }
}
