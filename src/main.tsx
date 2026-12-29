import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import GlobMobile from "./GlobMobile.tsx"

const BASE = import.meta.env.BASE_URL
const asset = (p: string) => `${BASE}${p}`

createRoot(document.getElementById("root")!).render(
    <StrictMode>
        <div style={{ maxWidth: 520, margin: "0 auto" }}>
            <GlobMobile
                petDefaultFile={asset("assets/default.json")}
                petReactHappyFile={asset("assets/react_happy.json")}
                petIdleHappyFile={asset("assets/idle_happy.json")}
                petReactSadFile={asset("assets/react_sad.json")}
                petIdleSadFile={asset("assets/idle_sad.json")}
                video={asset("media/rain.mp4")}
                poster={{ src: asset("media/poster.jpg") }}
                ambience={asset("media/rain.mp3")}
                artwork={asset("icons/icon-512.png")}
                endSound={asset("media/done.mp3")}
                focusMinutes={25}
                breakMinutes={5}
                tabBarLift={0}
            />
        </div>
    </StrictMode>
)
