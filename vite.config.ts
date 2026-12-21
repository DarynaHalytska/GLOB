import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"
import { fileURLToPath } from "node:url"

export default defineConfig({
    base: "/GLOB/",
    plugins: [react()],
    resolve: {
        alias: { framer: fileURLToPath(new URL("./src/framer-shim.ts", import.meta.url)) },
    },
})
