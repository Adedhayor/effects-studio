"use client"

import * as React from "react"
import { Shuffle, RotateCcw } from "lucide-react"
// Core (framework-agnostic) API — the "/react" subpath needs React 19's use()
// hook, but this project is pinned to React 18 for Agentation, so we drive the
// engine directly and provide our own React glue.
import { defineSound, createMasterAnalyser, ensureReady } from "@web-kits/audio"
import { AppShell, type NavItem } from "./app-shell"
import { Section, SliderRow, SelectRow, SwitchRow, CopyButton } from "./controls"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/sensory-ui/checkbox"
import { SensoryUIProvider, useSensoryUI } from "@/lib/provider"
import type { SoundRole } from "@/lib/sound-roles"

type ShellProps = {
    nav: NavItem[]
    active: string
    onNavigate: (id: string) => void
}

const DEFAULTS = {
    waveform: "sawtooth",
    frequency: 220,
    detune: 0,
    fmRatio: 2,
    fmDepth: 0,
    filterType: "lowpass",
    cutoff: 1200,
    resonance: 6,
    attack: 0.02,
    decay: 0.3,
    sustain: 0.7,
    release: 0.4,
    volume: 0.5,
}

// The sensory-ui checkboxes demo the installed component playing UI sounds.
const UI_SOUNDS: { role: SoundRole; label: string }[] = [
    { role: "interaction.toggle", label: "Toggle" },
    { role: "notification.success", label: "Success" },
    { role: "overlay.open", label: "Overlay open" },
    { role: "navigation.forward", label: "Navigate" },
]

export function SoundTool(props: ShellProps) {
    // The synth uses the global master bus directly; sensory-ui needs its provider.
    return (
        <SensoryUIProvider>
            <SoundToolInner {...props} />
        </SensoryUIProvider>
    )
}

type Analyser = ReturnType<typeof createMasterAnalyser>

function SoundToolInner({ nav, active, onNavigate }: ShellProps) {
    const [s, setS] = React.useState({ ...DEFAULTS })
    const set = <K extends keyof typeof DEFAULTS>(k: K, v: (typeof DEFAULTS)[K]) =>
        setS((prev) => ({ ...prev, [k]: v }))

    const { muted, setMuted } = useSensoryUI()

    // Build the voice definition from the controls.
    const soundDef = React.useMemo(
        () => ({
            source: {
                type: s.waveform as any,
                frequency: s.frequency,
                detune: s.detune,
                ...(s.fmDepth > 0 ? { fm: { ratio: s.fmRatio, depth: s.fmDepth } } : {}),
            },
            filter: { type: s.filterType as any, frequency: s.cutoff, resonance: s.resonance },
            envelope: { attack: s.attack, decay: s.decay, sustain: s.sustain, release: s.release },
            gain: s.volume,
        }),
        [s]
    )

    // A play() trigger for the current voice definition.
    const play = React.useMemo(() => defineSound(soundDef as any), [soundDef])

    const [analyser, setAnalyser] = React.useState<Analyser | null>(null)
    const analyserRef = React.useRef<Analyser | null>(null)
    const voice = React.useRef<{ stop: (r?: number) => void } | undefined>(undefined)

    // Dispose the analyser tap on unmount.
    React.useEffect(() => () => analyserRef.current?.dispose(), [])

    const start = async () => {
        await ensureReady() // unlock the AudioContext on the user gesture
        if (!analyserRef.current) {
            const a = createMasterAnalyser({ fftSize: 2048 })
            analyserRef.current = a
            setAnalyser(a)
        }
        voice.current = play()
    }
    const stop = () => {
        voice.current?.stop(s.release)
        voice.current = undefined
    }

    // Ready-to-paste snippet reproducing the current voice.
    const snippet = () =>
        `// npm i @web-kits/audio\n` +
        `import { defineSound, ensureReady } from "@web-kits/audio"\n\n` +
        `const play = defineSound(${JSON.stringify(soundDef, null, 2)})\n\n` +
        `// on a user gesture:\n` +
        `// await ensureReady()\n` +
        `// const voice = play()   // later: voice.stop(${s.release})`

    const randomize = () => {
        const waves = ["sine", "triangle", "square", "sawtooth"]
        setS((p) => ({
            ...p,
            waveform: waves[Math.floor(Math.random() * waves.length)],
            frequency: Math.round(80 + Math.random() * 600),
            cutoff: Math.round(300 + Math.random() * 4000),
            resonance: Math.round(Math.random() * 16),
            fmDepth: Math.random() < 0.5 ? 0 : Math.round(Math.random() * 300),
            fmRatio: +(0.5 + Math.random() * 6).toFixed(1),
        }))
    }

    return (
        <AppShell
            nav={nav}
            active={active}
            onNavigate={onNavigate}
            title="Sound Lab"
            subtitle="Synth voice · live scope · UI feedback sounds"
            actions={
                <>
                    <Button
                        size="sm"
                        onPointerDown={start}
                        onPointerUp={stop}
                        onPointerLeave={stop}
                        className="select-none"
                    >
                        Hold to play
                    </Button>
                    <Button variant="outline" size="sm" onClick={randomize}>
                        <Shuffle className="h-3.5 w-3.5" /> Randomize
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => setS({ ...DEFAULTS })}>
                        <RotateCcw className="h-3.5 w-3.5" /> Reset
                    </Button>
                </>
            }
            canvas={
                <div className="relative h-full w-full overflow-hidden rounded-xl border border-border/60 bg-black">
                    <Scope analyser={analyser} />
                    <CopyButton getText={snippet} className="absolute right-3 top-3 z-10" />
                    <button
                        onPointerDown={start}
                        onPointerUp={stop}
                        onPointerLeave={stop}
                        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 select-none rounded-full border border-white/15 bg-white/5 px-8 py-8 text-xs font-medium tracking-wide text-white/80 backdrop-blur-sm transition-colors hover:border-white/30 hover:bg-white/10 active:scale-95"
                    >
                        HOLD
                    </button>
                </div>
            }
            panel={
                <>
                    <Section title="Voice">
                        <SelectRow label="Waveform" value={s.waveform} options={[
                            { value: "sine", label: "Sine" },
                            { value: "triangle", label: "Triangle" },
                            { value: "square", label: "Square" },
                            { value: "sawtooth", label: "Sawtooth" },
                        ]} onChange={(v) => set("waveform", v)} />
                        <SliderRow label="Frequency" value={s.frequency} min={40} max={2000} step={1} unit="Hz" onChange={(v) => set("frequency", v)} />
                        <SliderRow label="Detune" value={s.detune} min={-100} max={100} step={1} unit="¢" onChange={(v) => set("detune", v)} />
                        <SliderRow label="FM depth" value={s.fmDepth} min={0} max={400} step={5} onChange={(v) => set("fmDepth", v)} />
                        <SliderRow label="FM ratio" value={s.fmRatio} min={0.25} max={8} step={0.25} onChange={(v) => set("fmRatio", v)} />
                    </Section>

                    <Section title="Filter">
                        <SelectRow label="Type" value={s.filterType} options={[
                            { value: "lowpass", label: "Low-pass" },
                            { value: "highpass", label: "High-pass" },
                            { value: "bandpass", label: "Band-pass" },
                            { value: "notch", label: "Notch" },
                        ]} onChange={(v) => set("filterType", v)} />
                        <SliderRow label="Cutoff" value={s.cutoff} min={50} max={8000} step={10} unit="Hz" onChange={(v) => set("cutoff", v)} />
                        <SliderRow label="Resonance" value={s.resonance} min={0} max={20} step={0.5} onChange={(v) => set("resonance", v)} />
                    </Section>

                    <Section title="Envelope (ADSR)">
                        <SliderRow label="Attack" value={s.attack} min={0} max={2} step={0.01} unit="s" onChange={(v) => set("attack", v)} />
                        <SliderRow label="Decay" value={s.decay} min={0} max={2} step={0.01} unit="s" onChange={(v) => set("decay", v)} />
                        <SliderRow label="Sustain" value={s.sustain} min={0} max={1} step={0.01} onChange={(v) => set("sustain", v)} />
                        <SliderRow label="Release" value={s.release} min={0} max={3} step={0.01} unit="s" onChange={(v) => set("release", v)} />
                    </Section>

                    <Section title="Output">
                        <SliderRow label="Volume" value={s.volume} min={0} max={1} step={0.01} onChange={(v) => set("volume", v)} />
                    </Section>

                    <Section title="UI feedback · sensory-ui">
                        <p className="-mt-1 text-[10px] leading-relaxed text-muted-foreground">
                            Toggle a box to hear its semantic UI sound (sensory-ui checkbox).
                        </p>
                        <div className="grid grid-cols-2 gap-x-3 gap-y-2.5">
                            {UI_SOUNDS.map((u) => (
                                <label
                                    key={u.role}
                                    className="flex cursor-pointer items-center gap-2 text-xs text-foreground/90"
                                >
                                    <Checkbox sound={u.role} />
                                    {u.label}
                                </label>
                            ))}
                        </div>
                        <SwitchRow label="Mute UI sounds" value={muted} onChange={setMuted} />
                    </Section>
                </>
            }
        />
    )
}

// Oscilloscope + spectrum drawn from the analyser tap on the master bus.
// `analyser` is null until the first note unlocks the AudioContext.
function Scope({ analyser }: { analyser: Analyser | null }) {
    const ref = React.useRef<HTMLCanvasElement>(null)

    React.useEffect(() => {
        const canvas = ref.current
        if (!canvas) return
        const ctx = canvas.getContext("2d")!
        let raf = 0

        const draw = () => {
            const dpr = Math.min(window.devicePixelRatio || 1, 2)
            const w = canvas.clientWidth
            const h = canvas.clientHeight
            if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
                canvas.width = w * dpr
                canvas.height = h * dpr
            }
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
            ctx.clearRect(0, 0, w, h)

            if (analyser) {
                // spectrum bars (bottom, faint)
                const freq = analyser.getFrequencyData()
                const bins = Math.min(96, freq.length)
                const bw = w / bins
                ctx.fillStyle = "rgba(120,170,255,0.16)"
                for (let i = 0; i < bins; i++) {
                    const v = freq[Math.floor((i / bins) * freq.length)] / 255
                    const bh = v * h * 0.7
                    ctx.fillRect(i * bw, h - bh, bw * 0.7, bh)
                }

                // oscilloscope (center line)
                const time = analyser.getFloatTimeDomainData()
                ctx.beginPath()
                for (let i = 0; i < time.length; i++) {
                    const x = (i / (time.length - 1)) * w
                    const y = h / 2 + time[i] * h * 0.4
                    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)
                }
                ctx.strokeStyle = "rgba(150,190,255,0.9)"
                ctx.lineWidth = 1.5
                ctx.stroke()
            } else {
                // idle baseline before the first note
                ctx.beginPath()
                ctx.moveTo(0, h / 2)
                ctx.lineTo(w, h / 2)
                ctx.strokeStyle = "rgba(150,190,255,0.25)"
                ctx.lineWidth = 1
                ctx.stroke()
            }

            raf = requestAnimationFrame(draw)
        }
        draw()
        return () => cancelAnimationFrame(raf)
    }, [analyser])

    return <canvas ref={ref} className="absolute inset-0 h-full w-full" />
}
