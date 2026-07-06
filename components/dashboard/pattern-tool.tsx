"use client"

import * as React from "react"
import { Shuffle, RotateCcw } from "lucide-react"
import { AppShell, type NavItem } from "./app-shell"
import { Section, SliderRow, SelectRow, SwitchRow, ColorRow, CopyButton, jsxProps } from "./controls"
import { Button } from "@/components/ui/button"
import SVGPatternGenerator, {
    PATTERN_SHAPES,
    PATTERN_ALGORITHMS,
    PATTERN_BLEND_MODES,
    PATTERN_ANIMATIONS,
} from "@/components/SVGPatternGenerator"

type ShellProps = {
    nav: NavItem[]
    active: string
    onNavigate: (id: string) => void
}

// Mirrors the component's own defaults — the graphic, overlapping-ring look.
const DEFAULTS = {
    shape: "ring",
    algorithm: "grid",
    color: "#ffffff",
    backgroundColor: "#000000",
    opacity: 1,
    blendMode: "normal",
    shapeSize: 64,
    gapX: -20,
    gapY: -20,
    offsetX: 0,
    offsetY: 0,
    padding: 0,
    density: 300,
    patternRotation: 8,
    shapeRotation: 0,
    randomRotation: false,
    scaleVariation: false,
    seed: 1,
    jitter: 0,
    sizeVariation: 0.4,
    rotationVariation: 0,
    opacityVariation: 0,
    animation: "drift",
    animationSpeed: 6,
    animationAmount: 0.5,
    animationStagger: true,
    maxShapes: 1200,
}

export function PatternTool({ nav, active, onNavigate }: ShellProps) {
    const [s, setS] = React.useState({ ...DEFAULTS })
    const set = <K extends keyof typeof DEFAULTS>(k: K, v: (typeof DEFAULTS)[K]) =>
        setS((prev) => ({ ...prev, [k]: v }))

    // Ready-to-paste snippet reproducing the current configuration.
    const snippet = () =>
        `// SVG Pattern Generator — paste components/SVGPatternGenerator.tsx into your\n` +
        `// project (or into Framer: Assets → Code → New Component). It imports from "framer".\n` +
        `import SVGPatternGenerator from "./SVGPatternGenerator"\n\n` +
        `<SVGPatternGenerator\n${jsxProps(s)}\n/>`

    return (
        <AppShell
            nav={nav}
            active={active}
            onNavigate={onNavigate}
            title="SVG Pattern Generator"
            subtitle="Decorative patterns from vector shapes"
            actions={
                <>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => set("seed", Math.floor(Math.random() * 9999))}
                    >
                        <Shuffle className="h-3.5 w-3.5" /> New seed
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => setS({ ...DEFAULTS })}>
                        <RotateCcw className="h-3.5 w-3.5" /> Reset
                    </Button>
                </>
            }
            canvas={
                <div className="relative h-full w-full overflow-hidden rounded-xl border border-border/60">
                    <SVGPatternGenerator {...s} />
                    <CopyButton getText={snippet} className="absolute right-3 top-3 z-10" />
                </div>
            }
            panel={
                <>
                    <Section title="Shape & algorithm">
                        <SelectRow label="Shape" value={s.shape} options={PATTERN_SHAPES} onChange={(v) => set("shape", v)} />
                        <SelectRow label="Algorithm" value={s.algorithm} options={PATTERN_ALGORITHMS} onChange={(v) => set("algorithm", v)} />
                        <SliderRow label="Density" value={s.density} min={10} max={2000} step={10} onChange={(v) => set("density", v)} />
                    </Section>

                    <Section title="Look">
                        <ColorRow label="Color" value={s.color} onChange={(v) => set("color", v)} />
                        <ColorRow label="Background" value={s.backgroundColor} onChange={(v) => set("backgroundColor", v)} />
                        <SliderRow label="Opacity" value={s.opacity} min={0} max={1} step={0.01} onChange={(v) => set("opacity", v)} />
                        <SelectRow label="Blend mode" value={s.blendMode} options={PATTERN_BLEND_MODES} onChange={(v) => set("blendMode", v)} />
                    </Section>

                    <Section title="Size & spacing">
                        <SliderRow label="Shape size" value={s.shapeSize} min={4} max={400} step={1} unit="px" onChange={(v) => set("shapeSize", v)} />
                        <SliderRow label="Gap X" value={s.gapX} min={-300} max={300} step={1} unit="px" onChange={(v) => set("gapX", v)} />
                        <SliderRow label="Gap Y" value={s.gapY} min={-300} max={300} step={1} unit="px" onChange={(v) => set("gapY", v)} />
                        <SliderRow label="Offset X" value={s.offsetX} min={-400} max={400} step={1} unit="px" onChange={(v) => set("offsetX", v)} />
                        <SliderRow label="Offset Y" value={s.offsetY} min={-400} max={400} step={1} unit="px" onChange={(v) => set("offsetY", v)} />
                        <SliderRow label="Padding / crop" value={s.padding} min={-200} max={300} step={1} unit="px" onChange={(v) => set("padding", v)} />
                    </Section>

                    <Section title="Rotation">
                        <SliderRow label="Pattern angle" value={s.patternRotation} min={-180} max={180} step={1} unit="°" onChange={(v) => set("patternRotation", v)} />
                        <SliderRow label="Shape angle" value={s.shapeRotation} min={-180} max={180} step={1} unit="°" onChange={(v) => set("shapeRotation", v)} />
                        <SwitchRow label="Random rotation" value={s.randomRotation} onChange={(v) => set("randomRotation", v)} />
                        <SwitchRow label="Scale variation" value={s.scaleVariation} onChange={(v) => set("scaleVariation", v)} />
                    </Section>

                    <Section title="Randomness (seeded)">
                        <SliderRow label="Seed" value={s.seed} min={0} max={9999} step={1} onChange={(v) => set("seed", v)} />
                        <SliderRow label="Position jitter" value={s.jitter} min={0} max={200} step={1} unit="px" onChange={(v) => set("jitter", v)} />
                        <SliderRow label="Size variation" value={s.sizeVariation} min={0} max={1} step={0.01} onChange={(v) => set("sizeVariation", v)} />
                        <SliderRow label="Rotation variation" value={s.rotationVariation} min={0} max={180} step={1} unit="°" onChange={(v) => set("rotationVariation", v)} />
                        <SliderRow label="Opacity variation" value={s.opacityVariation} min={0} max={1} step={0.01} onChange={(v) => set("opacityVariation", v)} />
                    </Section>

                    <Section title="Motion">
                        <SelectRow label="Animation" value={s.animation} options={PATTERN_ANIMATIONS} onChange={(v) => set("animation", v)} />
                        <SliderRow label="Speed" value={s.animationSpeed} min={0.5} max={30} step={0.5} unit="s" onChange={(v) => set("animationSpeed", v)} />
                        <SliderRow label="Amount" value={s.animationAmount} min={0} max={1} step={0.01} onChange={(v) => set("animationAmount", v)} />
                        <SwitchRow label="Stagger" hint="Organic vs in-sync" value={s.animationStagger} onChange={(v) => set("animationStagger", v)} />
                    </Section>

                    <Section title="Performance">
                        <SliderRow label="Max shapes" value={s.maxShapes} min={50} max={4000} step={50} onChange={(v) => set("maxShapes", v)} />
                    </Section>
                </>
            }
        />
    )
}
