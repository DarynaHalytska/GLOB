// Мінімальна заміна пакета "framer", щоб компоненти з Framer працювали як звичайний React.
export function addPropertyControls(_component: unknown, _controls: unknown) {}

export const ControlType = new Proxy({} as Record<string, string>, {
    get: (_t, key) => String(key),
})

export const RenderTarget = {
    canvas: "canvas",
    export: "export",
    thumbnail: "thumbnail",
    preview: "preview",
    current: () => "preview",
}
