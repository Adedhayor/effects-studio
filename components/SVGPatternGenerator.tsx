import * as React from "react"
import { addPropertyControls, ControlType } from "framer"

/**
 * SVG Pattern Generator
 * ---------------------------------------------------------------------------
 * Generate decorative patterns from a predefined set of SVG vector shapes.
 * - Pick a shape, colour and size.
 * - Choose one of 10 arrangement algorithms.
 * - Push gaps negative to make shapes overlap and collide freely.
 * - Everything random is seeded, so the same seed always looks identical.
 *
 * Works directly in Framer (imports from "framer"). No external dependencies.
 * ---------------------------------------------------------------------------
 */

// ===========================================================================
// 1. SHAPE LIBRARY  — easy to edit: add an entry with a 0 0 100 100 viewBox.
//    Every shape uses currentColor so the Color control drives the whole thing.
// ===========================================================================

type Shape = {
    label: string
    // Raw inner SVG markup, drawn inside a "0 0 100 100" viewBox.
    markup: string
}

const SHAPES: Record<string, Shape> = {
    ring: {
        label: "Ring",
        markup: `<path fill-rule="evenodd" fill="currentColor" d="M50 8a42 42 0 1 0 0.1 0Z M50 30a20 20 0 1 1 -0.1 0Z"/>`,
    },
    circle: {
        label: "Circle",
        markup: `<circle cx="50" cy="50" r="42" fill="currentColor"/>`,
    },
    dot: {
        label: "Dot (small)",
        markup: `<circle cx="50" cy="50" r="18" fill="currentColor"/>`,
    },
    square: {
        label: "Square",
        markup: `<path fill="currentColor" d="M12 12 H88 V88 H12 Z"/>`,
    },
    triangle: {
        label: "Triangle",
        markup: `<path fill="currentColor" d="M50 4 L89.8 73 L10.2 73 Z"/>`,
    },
    diamond: {
        label: "Diamond",
        markup: `<path fill="currentColor" d="M50 4 L96 50 L50 96 L4 50 Z"/>`,
    },
    hexagon: {
        label: "Hexagon",
        markup: `<path fill="currentColor" d="M50 4 L89.8 27 L89.8 73 L50 96 L10.2 73 L10.2 27 Z"/>`,
    },
    star: {
        label: "Star",
        markup: `<path fill="currentColor" d="M50 4 L61.2 34.6 L93.8 35.8 L68.1 55.9 L77 87.2 L50 69 L23 87.2 L31.9 55.9 L6.3 35.8 L38.8 34.6 Z"/>`,
    },
    sparkle: {
        label: "Sparkle",
        markup: `<path fill="currentColor" d="M50 6 Q56 44 94 50 Q56 56 50 94 Q44 56 6 50 Q44 44 50 6 Z"/>`,
    },
    plus: {
        label: "Plus / Cross",
        markup: `<path fill="currentColor" d="M38 8 H62 V38 H92 V62 H62 V92 H38 V62 H8 V38 H38 Z"/>`,
    },
    chevron: {
        label: "Chevron",
        markup: `<path fill="currentColor" d="M20 20 L50 44 L80 20 L88 32 L50 68 L12 32 Z"/>`,
    },
    heart: {
        label: "Heart",
        markup: `<path fill="currentColor" d="M50 88 C20 64 8 45 8 30 A20 20 0 0 1 50 22 A20 20 0 0 1 92 30 C92 45 80 64 50 88 Z"/>`,
    },
    leaf: {
        label: "Leaf",
        markup: `<path fill="currentColor" d="M50 6 C86 20 86 80 50 94 C14 80 14 20 50 6 Z"/>`,
    },
    blob: {
        label: "Blob",
        markup: `<path fill="currentColor" d="M50 10 C74 10 92 26 90 50 C88 74 70 92 46 90 C22 88 8 68 12 44 C15 24 26 10 50 10 Z"/>`,
    },
    wave: {
        label: "Wave (line)",
        markup: `<path fill="none" stroke="currentColor" stroke-width="9" stroke-linecap="round" d="M4 50 Q27 20 50 50 T96 50"/>`,
    },
}

const SHAPE_KEYS = Object.keys(SHAPES)
const SHAPE_TITLES = SHAPE_KEYS.map((k) => SHAPES[k].label)

// ===========================================================================
// 2. DETERMINISTIC RNG  — mulberry32, seeded per-shape so patterns are stable.
// ===========================================================================

function mulberry32(a: number) {
    return function () {
        a |= 0
        a = (a + 0x6d2b79f5) | 0
        let t = Math.imul(a ^ (a >>> 15), 1 | a)
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
}

// A tiny per-index rng: independent, stable stream for shape i given the seed.
function rngFor(seed: number, i: number) {
    return mulberry32((seed | 0) * 374761393 + i * 668265263 + 0x9e3779b9)
}

// ===========================================================================
// 3. ALGORITHMS  — each returns base pixel points {x, y} across `area`.
//    `area` is already expanded for rotation overscan + inset by padding.
// ===========================================================================

type Pt = { x: number; y: number }
type Area = { x0: number; y0: number; x1: number; y1: number }

const HARD_CAP = 4000 // absolute ceiling regardless of controls

function clampStep(v: number) {
    // Negative gaps are welcome, but the stepping value must stay positive.
    return Math.max(2, v)
}

function gridPoints(
    area: Area,
    stepX: number,
    stepY: number,
    brick: boolean,
    diagonal: boolean,
    max: number
): Pt[] {
    const pts: Pt[] = []
    stepX = clampStep(stepX)
    stepY = clampStep(stepY)
    let row = 0
    for (let y = area.y0; y <= area.y1 && pts.length < max; y += stepY) {
        let shift = 0
        if (brick) shift = row % 2 === 0 ? 0 : stepX / 2
        if (diagonal) shift = (row * stepX * 0.5) % stepX
        for (let x = area.x0 + shift; x <= area.x1 && pts.length < max; x += stepX) {
            pts.push({ x, y })
        }
        row++
    }
    return pts
}

function hexPoints(area: Area, stepX: number, stepY: number, max: number): Pt[] {
    const pts: Pt[] = []
    stepX = clampStep(stepX)
    const rowH = clampStep(stepY) * 0.866 // hex rows sit closer vertically
    let row = 0
    for (let y = area.y0; y <= area.y1 && pts.length < max; y += rowH) {
        const shift = row % 2 === 0 ? 0 : stepX / 2
        for (let x = area.x0 + shift; x <= area.x1 && pts.length < max; x += stepX) {
            pts.push({ x, y })
        }
        row++
    }
    return pts
}

function wavePoints(
    area: Area,
    stepX: number,
    stepY: number,
    size: number,
    max: number
): Pt[] {
    const pts: Pt[] = []
    stepX = clampStep(stepX)
    stepY = clampStep(stepY)
    const amp = size * 0.7
    const wavelength = Math.max(80, size * 4)
    let row = 0
    for (let y = area.y0; y <= area.y1 && pts.length < max; y += stepY) {
        for (let x = area.x0; x <= area.x1 && pts.length < max; x += stepX) {
            const dy = amp * Math.sin((x / wavelength) * Math.PI * 2 + row * 0.6)
            pts.push({ x, y: y + dy })
        }
        row++
    }
    return pts
}

function scatterPoints(area: Area, seed: number, count: number): Pt[] {
    const pts: Pt[] = []
    const w = area.x1 - area.x0
    const h = area.y1 - area.y0
    for (let i = 0; i < count; i++) {
        const r = rngFor(seed, i)
        pts.push({ x: area.x0 + r() * w, y: area.y0 + r() * h })
    }
    return pts
}

function densePoints(area: Area, seed: number, count: number): Pt[] {
    // Jittered grid biased to fully cover the area with heavy overlap.
    const pts: Pt[] = []
    const w = area.x1 - area.x0
    const h = area.y1 - area.y0
    const aspect = w / Math.max(1, h)
    const cols = Math.max(1, Math.ceil(Math.sqrt(count * aspect)))
    const rows = Math.max(1, Math.ceil(count / cols))
    const stepX = w / cols
    const stepY = h / rows
    let i = 0
    for (let cy = 0; cy < rows && pts.length < count; cy++) {
        for (let cx = 0; cx < cols && pts.length < count; cx++) {
            const r = rngFor(seed, i++)
            pts.push({
                x: area.x0 + (cx + 0.5) * stepX + (r() - 0.5) * stepX,
                y: area.y0 + (cy + 0.5) * stepY + (r() - 0.5) * stepY,
            })
        }
    }
    return pts
}

function organicPoints(
    area: Area,
    seed: number,
    stepX: number,
    stepY: number,
    max: number
): Pt[] {
    // Grid whose cells are pushed around by strong seeded noise.
    const pts: Pt[] = []
    stepX = clampStep(stepX)
    stepY = clampStep(stepY)
    let i = 0
    for (let y = area.y0; y <= area.y1 && pts.length < max; y += stepY) {
        for (let x = area.x0; x <= area.x1 && pts.length < max; x += stepX) {
            const r = rngFor(seed, i++)
            pts.push({
                x: x + (r() - 0.5) * stepX * 1.4,
                y: y + (r() - 0.5) * stepY * 1.4,
            })
        }
    }
    return pts
}

function radialPoints(area: Area, size: number, gap: number, max: number): Pt[] {
    const cx = (area.x0 + area.x1) / 2
    const cy = (area.y0 + area.y1) / 2
    const maxR = Math.hypot(area.x1 - cx, area.y1 - cy)
    const ringGap = clampStep(size + gap)
    const pts: Pt[] = [{ x: cx, y: cy }]
    for (let r = ringGap; r <= maxR && pts.length < max; r += ringGap) {
        const circumference = 2 * Math.PI * r
        const n = Math.max(3, Math.floor(circumference / ringGap))
        for (let k = 0; k < n && pts.length < max; k++) {
            const a = (k / n) * Math.PI * 2
            pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r })
        }
    }
    return pts
}

function spiralPoints(area: Area, size: number, gap: number, count: number): Pt[] {
    const cx = (area.x0 + area.x1) / 2
    const cy = (area.y0 + area.y1) / 2
    const spacing = clampStep(size + gap) * 0.6
    const golden = Math.PI * (3 - Math.sqrt(5)) // ~137.5°
    const pts: Pt[] = []
    for (let i = 0; i < count; i++) {
        const r = spacing * Math.sqrt(i)
        const a = i * golden
        pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r })
    }
    return pts
}

// ===========================================================================
// 3b. MOTION  — CSS keyframes so shapes animate on their own. Amplitude is
//     driven by per-shape CSS vars, so motion scales with each shape's size.
//     Seeded negative delays desync the shapes into organic movement.
// ===========================================================================

const MOTION_CSS = `
@keyframes spg-spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
@keyframes spg-spin-rev { from { transform: rotate(0deg); } to { transform: rotate(-360deg); } }
@keyframes spg-pulse { 0%,100% { transform: scale(1); } 50% { transform: scale(var(--spg-scale)); } }
@keyframes spg-float {
  0%,100% { transform: translateY(calc(var(--spg-amp) * -1)); }
  50%     { transform: translateY(var(--spg-amp)); }
}
@keyframes spg-drift {
  0%   { transform: translate(var(--spg-amp), 0); }
  25%  { transform: translate(0, var(--spg-amp)); }
  50%  { transform: translate(calc(var(--spg-amp) * -1), 0); }
  75%  { transform: translate(0, calc(var(--spg-amp) * -1)); }
  100% { transform: translate(var(--spg-amp), 0); }
}
@keyframes spg-sway {
  0%,100% { transform: rotate(calc(var(--spg-rot) * -1)); }
  50%     { transform: rotate(var(--spg-rot)); }
}
@keyframes spg-twinkle {
  0%,100% { opacity: 1; transform: scale(1); }
  50%     { opacity: var(--spg-op); transform: scale(var(--spg-scale)); }
}
@keyframes spg-breathe {
  0%,100% { transform: scale(1); opacity: 1; }
  50%     { transform: scale(var(--spg-scale)); opacity: var(--spg-op); }
}
`

// Map the animation name to its keyframe + timing function.
const MOTION: Record<string, { keyframes: string; timing: string } | null> = {
    none: null,
    spin: { keyframes: "spg-spin", timing: "linear" },
    "spin-rev": { keyframes: "spg-spin-rev", timing: "linear" },
    pulse: { keyframes: "spg-pulse", timing: "ease-in-out" },
    float: { keyframes: "spg-float", timing: "ease-in-out" },
    drift: { keyframes: "spg-drift", timing: "linear" },
    sway: { keyframes: "spg-sway", timing: "ease-in-out" },
    twinkle: { keyframes: "spg-twinkle", timing: "ease-in-out" },
    breathe: { keyframes: "spg-breathe", timing: "ease-in-out" },
}

// ===========================================================================
// 4. COMPONENT
// ===========================================================================

type Props = {
    shape: string
    color: string
    opacity: number
    shapeSize: number
    backgroundColor: string
    blendMode: any
    patternRotation: number
    shapeRotation: number
    randomRotation: boolean
    scaleVariation: boolean
    gapX: number
    gapY: number
    offsetX: number
    offsetY: number
    padding: number
    seed: number
    algorithm: string
    density: number
    jitter: number
    sizeVariation: number
    rotationVariation: number
    opacityVariation: number
    maxShapes: number
    animation: string
    animationSpeed: number
    animationAmount: number
    animationStagger: boolean
}

export default function SVGPatternGenerator(props: Partial<Props>) {
    const {
        shape = "ring",
        color = "#ffffff",
        opacity = 1,
        shapeSize = 64,
        backgroundColor = "#000000",
        blendMode = "normal",
        patternRotation = 8,
        shapeRotation = 0,
        randomRotation = false,
        scaleVariation = false,
        gapX = -20,
        gapY = -20,
        offsetX = 0,
        offsetY = 0,
        padding = 0,
        seed = 1,
        algorithm = "grid",
        density = 300,
        jitter = 0,
        sizeVariation = 0.4,
        rotationVariation = 0,
        opacityVariation = 0,
        maxShapes = 1200,
        animation = "drift",
        animationSpeed = 6,
        animationAmount = 0.5,
        animationStagger = true,
    } = props

    const ref = React.useRef<HTMLDivElement>(null)
    const [size, setSize] = React.useState({ w: 0, h: 0 })

    // Measure the Framer layer so the pattern can tile across it precisely.
    React.useLayoutEffect(() => {
        const el = ref.current
        if (!el) return
        const update = () => {
            const r = el.getBoundingClientRect()
            setSize({ w: Math.round(r.width), h: Math.round(r.height) })
        }
        update()
        const ro = new ResizeObserver(update)
        ro.observe(el)
        return () => ro.disconnect()
    }, [])

    const def = SHAPES[shape] ? shape : SHAPE_KEYS[0]
    const shapeMarkup = SHAPES[def].markup

    const placements = React.useMemo(() => {
        const { w, h } = size
        if (w === 0 || h === 0) return []

        const cap = Math.min(maxShapes, HARD_CAP)

        // Per-axis overscan: expand generation only as much as the rotation
        // actually needs so the cap isn't wasted on off-screen shapes. The
        // viewport, rotated by -angle, has this bounding half-size; generate
        // over it (+ half a shape for bleed, + offset so shifting leaves no gap).
        const rad = (patternRotation * Math.PI) / 180
        const c = Math.abs(Math.cos(rad))
        const s = Math.abs(Math.sin(rad))
        const marginX = (w / 2) * c + (h / 2) * s - w / 2 + shapeSize / 2 + Math.abs(offsetX)
        const marginY = (w / 2) * s + (h / 2) * c - h / 2 + shapeSize / 2 + Math.abs(offsetY)
        const area: Area = {
            x0: padding - marginX,
            y0: padding - marginY,
            x1: w - padding + marginX,
            y1: h - padding + marginY,
        }

        const stepX = shapeSize + gapX
        const stepY = shapeSize + gapY

        let base: Pt[] = []
        switch (algorithm) {
            case "grid":
                base = gridPoints(area, stepX, stepY, false, false, cap)
                break
            case "brick":
                base = gridPoints(area, stepX, stepY, true, false, cap)
                break
            case "diagonal":
                base = gridPoints(area, stepX, stepY, false, true, cap)
                break
            case "hex":
                base = hexPoints(area, stepX, stepY, cap)
                break
            case "scatter":
                base = scatterPoints(area, seed, Math.min(density, cap))
                break
            case "radial":
                base = radialPoints(area, shapeSize, gapX, cap)
                break
            case "spiral":
                base = spiralPoints(area, shapeSize, gapX, Math.min(density, cap))
                break
            case "wave":
                base = wavePoints(area, stepX, stepY, shapeSize, cap)
                break
            case "dense":
                base = densePoints(area, seed, Math.min(density, cap))
                break
            case "organic":
                base = organicPoints(area, seed, stepX, stepY, cap)
                break
            default:
                base = gridPoints(area, stepX, stepY, false, false, cap)
        }

        // Apply per-shape seeded variation (stable order of rng consumption).
        return base.map((p, i) => {
            const r = rngFor(seed + 101, i)
            const jx = (r() * 2 - 1) * jitter
            const jy = (r() * 2 - 1) * jitter
            const sv = r()
            const rv = r()
            const ov = r()
            const dl = r() // 0..1 → per-shape animation phase offset

            let s = shapeSize
            if (scaleVariation) s = shapeSize * (1 + (sv * 2 - 1) * sizeVariation)
            s = Math.max(1, s)

            let rot = shapeRotation
            if (randomRotation) rot += rv * 360
            else rot += (rv * 2 - 1) * rotationVariation

            let op = opacity
            if (opacityVariation > 0) op = opacity * (1 - ov * opacityVariation)

            return { x: p.x + jx + offsetX, y: p.y + jy + offsetY, s, rot, op, dl }
        })
    }, [
        size,
        algorithm,
        shapeSize,
        gapX,
        gapY,
        offsetX,
        offsetY,
        padding,
        seed,
        density,
        jitter,
        sizeVariation,
        rotationVariation,
        opacityVariation,
        scaleVariation,
        randomRotation,
        shapeRotation,
        opacity,
        patternRotation,
        maxShapes,
    ])

    const motion = MOTION[animation] || null

    return (
        <div
            ref={ref}
            style={{
                width: "100%",
                height: "100%",
                overflow: "hidden",
                position: "relative",
                background: backgroundColor,
            }}
        >
            {/* Keyframes are injected only when a motion preset is active. */}
            {motion && <style dangerouslySetInnerHTML={{ __html: MOTION_CSS }} />}

            {/* Rotation layer — the whole pattern tilts as one. */}
            <div
                style={{
                    position: "absolute",
                    inset: 0,
                    transform: `rotate(${patternRotation}deg)`,
                    transformOrigin: "center",
                }}
            >
                {placements.map((p, i) => {
                    const half = p.s / 2

                    // Per-shape animation: amplitude scales with the shape's own
                    // size; a seeded negative delay desyncs the loop.
                    let animStyle: React.CSSProperties = {}
                    if (motion) {
                        const delay = animationStagger ? -(p.dl * animationSpeed) : 0
                        animStyle = {
                            animation: `${motion.keyframes} ${animationSpeed}s ${motion.timing} ${delay}s infinite`,
                            // CSS custom props consumed inside the keyframes.
                            ["--spg-amp" as any]: `${animationAmount * p.s * 0.4}px`,
                            ["--spg-scale" as any]: `${1 + animationAmount * 0.6}`,
                            ["--spg-op" as any]: `${Math.max(0.1, 1 - animationAmount)}`,
                            ["--spg-rot" as any]: `${animationAmount * 30}deg`,
                        }
                    }

                    return (
                        <div
                            key={i}
                            style={{
                                position: "absolute",
                                left: p.x - half,
                                top: p.y - half,
                                width: p.s,
                                height: p.s,
                                color,
                                opacity: p.op,
                                mixBlendMode: blendMode,
                                transform: `rotate(${p.rot}deg)`,
                                transformOrigin: "center",
                            }}
                        >
                            {/* Inner holder carries the animation so it composes
                                with the static rotation above it. */}
                            <div
                                style={{
                                    width: "100%",
                                    height: "100%",
                                    transformOrigin: "center",
                                    ...animStyle,
                                }}
                            >
                                <svg
                                    viewBox="0 0 100 100"
                                    width="100%"
                                    height="100%"
                                    style={{ display: "block", overflow: "visible" }}
                                    dangerouslySetInnerHTML={{ __html: shapeMarkup }}
                                />
                            </div>
                        </div>
                    )
                })}
            </div>
        </div>
    )
}

// ===========================================================================
// 5. PROPERTY CONTROLS  — designer-friendly titles, sensible min/max/step.
// ===========================================================================

addPropertyControls(SVGPatternGenerator, {
    shape: {
        type: ControlType.Enum,
        title: "Shape",
        options: SHAPE_KEYS,
        optionTitles: SHAPE_TITLES,
        defaultValue: "ring",
    },
    algorithm: {
        type: ControlType.Enum,
        title: "Pattern algorithm",
        options: [
            "grid",
            "brick",
            "diagonal",
            "hex",
            "scatter",
            "radial",
            "spiral",
            "wave",
            "dense",
            "organic",
        ],
        optionTitles: [
            "Grid",
            "Brick / offset rows",
            "Diagonal repeat",
            "Hex-style repeat",
            "Random scatter",
            "Radial burst",
            "Spiral",
            "Wave",
            "Dense overlap",
            "Organic noise",
        ],
        defaultValue: "grid",
    },

    // --- Look -------------------------------------------------------------
    color: { type: ControlType.Color, title: "Color", defaultValue: "#ffffff" },
    backgroundColor: {
        type: ControlType.Color,
        title: "Background",
        defaultValue: "#000000",
    },
    opacity: {
        type: ControlType.Number,
        title: "Opacity",
        min: 0,
        max: 1,
        step: 0.01,
        defaultValue: 1,
        displayStepper: true,
    },
    blendMode: {
        type: ControlType.Enum,
        title: "Blend mode",
        options: [
            "normal",
            "multiply",
            "screen",
            "overlay",
            "darken",
            "lighten",
            "color-dodge",
            "color-burn",
            "hard-light",
            "soft-light",
            "difference",
            "exclusion",
            "hue",
            "saturation",
            "color",
            "luminosity",
        ],
        optionTitles: [
            "Normal",
            "Multiply",
            "Screen",
            "Overlay",
            "Darken",
            "Lighten",
            "Color dodge",
            "Color burn",
            "Hard light",
            "Soft light",
            "Difference",
            "Exclusion",
            "Hue",
            "Saturation",
            "Color",
            "Luminosity",
        ],
        defaultValue: "normal",
    },

    // --- Size & spacing ---------------------------------------------------
    shapeSize: {
        type: ControlType.Number,
        title: "Shape size",
        min: 4,
        max: 400,
        step: 1,
        unit: "px",
        defaultValue: 64,
    },
    gapX: {
        type: ControlType.Number,
        title: "Gap X",
        min: -300, // negative → heavy horizontal overlap
        max: 300,
        step: 1,
        unit: "px",
        defaultValue: -20,
    },
    gapY: {
        type: ControlType.Number,
        title: "Gap Y",
        min: -300, // negative → heavy vertical overlap
        max: 300,
        step: 1,
        unit: "px",
        defaultValue: -20,
    },
    offsetX: {
        type: ControlType.Number,
        title: "Offset X",
        min: -400,
        max: 400,
        step: 1,
        unit: "px",
        defaultValue: 0,
    },
    offsetY: {
        type: ControlType.Number,
        title: "Offset Y",
        min: -400,
        max: 400,
        step: 1,
        unit: "px",
        defaultValue: 0,
    },
    padding: {
        type: ControlType.Number,
        title: "Padding / crop",
        min: -200,
        max: 300,
        step: 1,
        unit: "px",
        defaultValue: 0,
    },
    density: {
        type: ControlType.Number,
        title: "Density",
        min: 10,
        max: 2000,
        step: 10,
        defaultValue: 300,
        description: "Used by scatter, spiral, dense & radial-style algorithms",
    },

    // --- Rotation ---------------------------------------------------------
    patternRotation: {
        type: ControlType.Number,
        title: "Pattern angle",
        min: -180,
        max: 180,
        step: 1,
        unit: "°",
        defaultValue: 8,
    },
    shapeRotation: {
        type: ControlType.Number,
        title: "Shape angle",
        min: -180,
        max: 180,
        step: 1,
        unit: "°",
        defaultValue: 0,
    },
    randomRotation: {
        type: ControlType.Boolean,
        title: "Random rotation",
        defaultValue: false,
    },
    scaleVariation: {
        type: ControlType.Boolean,
        title: "Scale variation",
        defaultValue: false,
    },

    // --- Randomness (all seeded) -----------------------------------------
    seed: {
        type: ControlType.Number,
        title: "Seed",
        min: 0,
        max: 9999,
        step: 1,
        defaultValue: 1,
        description: "Same seed → same pattern",
    },
    jitter: {
        type: ControlType.Number,
        title: "Position jitter",
        min: 0,
        max: 200,
        step: 1,
        unit: "px",
        defaultValue: 0,
    },
    sizeVariation: {
        type: ControlType.Number,
        title: "Size variation",
        min: 0,
        max: 1,
        step: 0.01,
        defaultValue: 0.4,
        description: "Amount used when Scale variation is on",
    },
    rotationVariation: {
        type: ControlType.Number,
        title: "Rotation variation",
        min: 0,
        max: 180,
        step: 1,
        unit: "°",
        defaultValue: 0,
    },
    opacityVariation: {
        type: ControlType.Number,
        title: "Opacity variation",
        min: 0,
        max: 1,
        step: 0.01,
        defaultValue: 0,
    },

    // --- Motion -----------------------------------------------------------
    animation: {
        type: ControlType.Enum,
        title: "Animation",
        options: [
            "none",
            "drift",
            "float",
            "pulse",
            "breathe",
            "sway",
            "spin",
            "spin-rev",
            "twinkle",
        ],
        optionTitles: [
            "None",
            "Drift",
            "Float",
            "Pulse",
            "Breathe",
            "Sway",
            "Spin",
            "Spin (reverse)",
            "Twinkle",
        ],
        defaultValue: "drift",
    },
    animationSpeed: {
        type: ControlType.Number,
        title: "Anim. speed",
        min: 0.5,
        max: 30,
        step: 0.5,
        unit: "s",
        defaultValue: 6,
        description: "Seconds per cycle (lower = faster)",
    },
    animationAmount: {
        type: ControlType.Number,
        title: "Anim. amount",
        min: 0,
        max: 1,
        step: 0.01,
        defaultValue: 0.5,
        description: "Motion intensity / amplitude",
    },
    animationStagger: {
        type: ControlType.Boolean,
        title: "Anim. stagger",
        defaultValue: true,
        enabledTitle: "Organic",
        disabledTitle: "In sync",
    },

    // --- Performance ------------------------------------------------------
    maxShapes: {
        type: ControlType.Number,
        title: "Max shapes",
        min: 50,
        max: 4000,
        step: 50,
        defaultValue: 1200,
        description: "Performance cap on rendered shapes",
    },
})

// ===========================================================================
// 6. SHARED OPTION LISTS  — exported for the dashboard control panel so the
//    Framer component stays the single source of truth for shapes/algorithms.
// ===========================================================================

export const PATTERN_SHAPES = SHAPE_KEYS.map((k) => ({
    value: k,
    label: SHAPES[k].label,
}))

export const PATTERN_ALGORITHMS = [
    { value: "grid", label: "Grid" },
    { value: "brick", label: "Brick / offset rows" },
    { value: "diagonal", label: "Diagonal repeat" },
    { value: "hex", label: "Hex-style repeat" },
    { value: "scatter", label: "Random scatter" },
    { value: "radial", label: "Radial burst" },
    { value: "spiral", label: "Spiral" },
    { value: "wave", label: "Wave" },
    { value: "dense", label: "Dense overlap" },
    { value: "organic", label: "Organic noise" },
]

export const PATTERN_BLEND_MODES = [
    "normal", "multiply", "screen", "overlay", "darken", "lighten",
    "color-dodge", "color-burn", "hard-light", "soft-light",
    "difference", "exclusion", "hue", "saturation", "color", "luminosity",
].map((v) => ({ value: v, label: v[0].toUpperCase() + v.slice(1).replace("-", " ") }))

export const PATTERN_ANIMATIONS = [
    { value: "none", label: "None" },
    { value: "drift", label: "Drift" },
    { value: "float", label: "Float" },
    { value: "pulse", label: "Pulse" },
    { value: "breathe", label: "Breathe" },
    { value: "sway", label: "Sway" },
    { value: "spin", label: "Spin" },
    { value: "spin-rev", label: "Spin (reverse)" },
    { value: "twinkle", label: "Twinkle" },
]
