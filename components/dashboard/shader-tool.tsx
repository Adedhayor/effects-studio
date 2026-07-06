"use client"

import * as React from "react"
import { Shuffle, RotateCcw } from "lucide-react"
import { AppShell, type NavItem } from "./app-shell"
import { SHADERS, type ShaderControl } from "./shader-registry"
import { Section, SliderRow, ColorRow, ColorsRow, SelectRow, CopyButton, jsxProps } from "./controls"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

type ShellProps = {
    nav: NavItem[]
    active: string
    onNavigate: (id: string) => void
}

// Import name per shader id, for the copy snippet.
const IMPORT_NAME: Record<string, string> = {
    fold: "FoldGradient", mesh: "MeshGradient", swirl: "Swirl", dots: "DotOrbit",
    voronoi: "Voronoi", warp: "Warp", godrays: "GodRays", dithering: "Dithering",
    waves: "Waves", metaballs: "Metaballs", neuro: "NeuroNoise", liquid: "LiquidMetal",
    grain: "GrainGradient", spiral: "Spiral", smoke: "SmokeRing",
    pulseborder: "PulsingBorder", water: "Water", simplex: "SimplexNoise", dotgrid: "DotGrid",
}

const PALETTE = [
    "#5b8cff", "#c04cff", "#00d4ff", "#ff4d6d", "#ffd60a",
    "#00e08a", "#ff8c00", "#ffffff", "#ff2d55", "#5e5ce6",
]
const rand = (n: number) => Math.floor(Math.random() * n)

export function ShaderTool({ nav, active, onNavigate }: ShellProps) {
    const [shaderId, setShaderId] = React.useState(SHADERS[0].id)
    // Per-shader params, remembered across switches within the session.
    const [paramsById, setParamsById] = React.useState<Record<string, any>>(() =>
        Object.fromEntries(SHADERS.map((s) => [s.id, { ...s.defaults }]))
    )

    const def = SHADERS.find((s) => s.id === shaderId)!
    const params = paramsById[shaderId]

    const update = (k: string, v: any) =>
        setParamsById((p) => ({ ...p, [shaderId]: { ...p[shaderId], [k]: v } }))

    const reset = () =>
        setParamsById((p) => ({ ...p, [shaderId]: { ...def.defaults } }))

    const randomize = () => {
        const next = { ...params }
        // Shuffle whichever color controls this shader exposes.
        for (const c of def.controls) {
            if (c.type === "colors") {
                const count = (params[c.k] as string[]).length
                next[c.k] = Array.from({ length: count }, () => PALETTE[rand(PALETTE.length)])
            } else if (c.type === "color") {
                next[c.k] = PALETTE[rand(PALETTE.length)]
            }
        }
        setParamsById((p) => ({ ...p, [shaderId]: next }))
    }

    const Shader = def.Component
    const name = IMPORT_NAME[shaderId] ?? "Shader"

    // Ready-to-paste snippet reproducing the current shader configuration.
    const snippet = () => {
        const body = `<${name}\n${jsxProps(params)}\n  style={{ width: "100%", height: "100%" }}\n/>`
        if (shaderId === "fold")
            return (
                `// Custom Paper shader — copy components/shaders/FoldGradient.tsx +\n` +
                `// foldGradientShader.ts into your project. Runtime: @paper-design/shaders-react\n` +
                `import FoldGradient from "./shaders/FoldGradient"\n\n${body}`
            )
        return `// npm i @paper-design/shaders-react\nimport { ${name} } from "@paper-design/shaders-react"\n\n${body}`
    }

    return (
        <AppShell
            nav={nav}
            active={active}
            onNavigate={onNavigate}
            title={def.label}
            subtitle={def.blurb}
            actions={
                <>
                    <Button variant="outline" size="sm" onClick={randomize}>
                        <Shuffle className="h-3.5 w-3.5" /> Randomize
                    </Button>
                    <Button variant="ghost" size="sm" onClick={reset}>
                        <RotateCcw className="h-3.5 w-3.5" /> Reset
                    </Button>
                </>
            }
            canvas={
                <div className="relative h-full w-full overflow-hidden rounded-xl border border-border/60 bg-black">
                    {/* key forces a clean remount when switching shaders */}
                    <Shader key={shaderId} {...params} style={{ width: "100%", height: "100%" }} />
                    <CopyButton getText={snippet} className="absolute right-3 top-3 z-10" />
                </div>
            }
            panel={
                <>
                    <Section title="Shader">
                        <div className="grid grid-cols-2 gap-1.5">
                            {SHADERS.map((s) => (
                                <button
                                    key={s.id}
                                    onClick={() => setShaderId(s.id)}
                                    className={cn(
                                        "cursor-pointer rounded-md border px-2 py-1.5 text-left text-xs transition-colors",
                                        s.id === shaderId
                                            ? "border-foreground/30 bg-accent text-foreground"
                                            : "border-border/60 text-muted-foreground hover:border-border hover:text-foreground"
                                    )}
                                >
                                    {s.label}
                                </button>
                            ))}
                        </div>
                    </Section>

                    <Section title="Parameters">
                        {def.controls.map((c) => renderControl(c, params, update))}
                    </Section>
                </>
            }
        />
    )
}

function renderControl(
    c: ShaderControl,
    params: Record<string, any>,
    update: (k: string, v: any) => void
) {
    switch (c.type) {
        case "slider":
            return (
                <SliderRow
                    key={c.k}
                    label={c.label}
                    value={params[c.k]}
                    min={c.min}
                    max={c.max}
                    step={c.step}
                    unit={c.unit}
                    onChange={(v) => update(c.k, v)}
                />
            )
        case "color":
            return (
                <ColorRow
                    key={c.k}
                    label={c.label}
                    value={params[c.k]}
                    onChange={(v) => update(c.k, v)}
                />
            )
        case "colors":
            return (
                <ColorsRow
                    key={c.k}
                    label={c.label}
                    values={params[c.k]}
                    max={c.max}
                    onChange={(v) => update(c.k, v)}
                />
            )
        case "select":
            return (
                <SelectRow
                    key={c.k}
                    label={c.label}
                    value={params[c.k]}
                    options={c.options}
                    onChange={(v) => update(c.k, v)}
                />
            )
    }
}
