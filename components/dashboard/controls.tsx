"use client"

import * as React from "react"
import { X, Plus, ChevronDown, Copy, Check } from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { Label } from "@/components/ui/label"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { Input } from "@/components/ui/input"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"

/**
 * Shared control-panel primitives. Both the Pattern tool and the Shaders tool
 * build their panels from these, so every control looks and behaves the same.
 */

// A collapsible titled group of controls (property-panel accordion section).
export function Section({
    title,
    children,
    defaultOpen = true,
}: {
    title: string
    children: React.ReactNode
    defaultOpen?: boolean
}) {
    const [open, setOpen] = React.useState(defaultOpen)
    return (
        <section className="border-t border-border/60 first:border-t-0">
            <button
                onClick={() => setOpen((o) => !o)}
                className="flex w-full cursor-pointer items-center justify-between px-4 py-3 text-left transition-colors hover:bg-muted/30"
                aria-expanded={open}
            >
                <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    {title}
                </span>
                <ChevronDown
                    className={cn(
                        "h-3.5 w-3.5 text-muted-foreground transition-transform duration-200",
                        !open && "-rotate-90"
                    )}
                />
            </button>
            {/* grid-rows trick → smooth height collapse without measuring */}
            <div
                className={cn(
                    "grid transition-[grid-template-rows] duration-200 ease-out",
                    open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                )}
            >
                <div className="overflow-hidden">
                    <div className="space-y-4 px-4 pb-4">{children}</div>
                </div>
            </div>
        </section>
    )
}

// Format a props object into indented JSX attributes for copy snippets.
export function jsxProps(obj: Record<string, any>, indent = "  ") {
    return Object.entries(obj)
        .map(([k, v]) => {
            if (typeof v === "string") return `${indent}${k}="${v}"`
            if (typeof v === "boolean" || typeof v === "number")
                return `${indent}${k}={${v}}`
            return `${indent}${k}={${JSON.stringify(v)}}`
        })
        .join("\n")
}

// Floating "Copy code" button — copies a generated snippet to the clipboard.
export function CopyButton({
    getText,
    className,
}: {
    getText: () => string
    className?: string
}) {
    const [done, setDone] = React.useState(false)
    const onClick = async () => {
        try {
            await navigator.clipboard.writeText(getText())
            setDone(true)
            toast.success("Copied to clipboard")
            setTimeout(() => setDone(false), 1500)
        } catch {
            toast.error("Couldn't copy")
        }
    }
    return (
        <button
            onClick={onClick}
            className={cn(
                "inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-white/15 bg-black/50 px-2.5 py-1.5 text-xs font-medium text-white/90 backdrop-blur-sm transition-colors hover:bg-black/70",
                className
            )}
        >
            {done ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {done ? "Copied" : "Copy code"}
        </button>
    )
}

// Label + mono value readout + slider.
export function SliderRow({
    label,
    value,
    min,
    max,
    step = 1,
    unit = "",
    onChange,
}: {
    label: string
    value: number
    min: number
    max: number
    step?: number
    unit?: string
    onChange: (v: number) => void
}) {
    const display = Number.isInteger(step) ? value : value.toFixed(2)
    return (
        <div className="space-y-2">
            <div className="flex items-center justify-between">
                <Label className="text-xs font-normal text-muted-foreground">
                    {label}
                </Label>
                <span className="font-mono text-xs tabular-nums text-foreground/80">
                    {display}
                    {unit}
                </span>
            </div>
            <Slider
                value={[value]}
                min={min}
                max={max}
                step={step}
                onValueChange={(v) => onChange(v[0])}
            />
        </div>
    )
}

// Label + dropdown.
export function SelectRow({
    label,
    value,
    options,
    onChange,
}: {
    label: string
    value: string
    options: { value: string; label: string }[]
    onChange: (v: string) => void
}) {
    return (
        <div className="flex items-center justify-between gap-3">
            <Label className="shrink-0 text-xs font-normal text-muted-foreground">
                {label}
            </Label>
            <Select value={value} onValueChange={onChange}>
                <SelectTrigger size="sm" className="h-8 w-[150px] text-xs">
                    <SelectValue />
                </SelectTrigger>
                <SelectContent>
                    {options.map((o) => (
                        <SelectItem key={o.value} value={o.value} className="text-xs">
                            {o.label}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </div>
    )
}

// Label + switch, with an optional hint under the label.
export function SwitchRow({
    label,
    value,
    hint,
    onChange,
}: {
    label: string
    value: boolean
    hint?: string
    onChange: (v: boolean) => void
}) {
    return (
        <div className="flex items-center justify-between gap-3">
            <div className="space-y-0.5">
                <Label className="text-xs font-normal text-foreground/90">{label}</Label>
                {hint && (
                    <p className="text-[10px] leading-tight text-muted-foreground">{hint}</p>
                )}
            </div>
            <Switch checked={value} onCheckedChange={onChange} />
        </div>
    )
}

// A single color swatch that opens the native picker, plus an editable hex.
function Swatch({
    value,
    onChange,
}: {
    value: string
    onChange: (v: string) => void
}) {
    return (
        <div className="relative h-7 w-7 shrink-0 overflow-hidden rounded-md border border-border/80">
            <div className="absolute inset-0" style={{ background: value }} />
            <input
                type="color"
                value={/^#([0-9a-f]{6})$/i.test(value) ? value : "#000000"}
                onChange={(e) => onChange(e.target.value)}
                className="absolute inset-0 cursor-pointer opacity-0"
                aria-label="Pick color"
            />
        </div>
    )
}

// Label + swatch + hex input.
export function ColorRow({
    label,
    value,
    onChange,
}: {
    label: string
    value: string
    onChange: (v: string) => void
}) {
    return (
        <div className="flex items-center justify-between gap-3">
            <Label className="text-xs font-normal text-muted-foreground">{label}</Label>
            <div className="flex items-center gap-2">
                <Input
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    className="h-7 w-[92px] font-mono text-xs"
                    spellCheck={false}
                />
                <Swatch value={value} onChange={onChange} />
            </div>
        </div>
    )
}

// An editable list of colors (add / remove up to `max`).
export function ColorsRow({
    label,
    values,
    max = 10,
    onChange,
}: {
    label: string
    values: string[]
    max?: number
    onChange: (v: string[]) => void
}) {
    const set = (i: number, v: string) => {
        const next = values.slice()
        next[i] = v
        onChange(next)
    }
    const remove = (i: number) => onChange(values.filter((_, idx) => idx !== i))
    const add = () => onChange([...values, "#ffffff"])

    return (
        <div className="space-y-2">
            <div className="flex items-center justify-between">
                <Label className="text-xs font-normal text-muted-foreground">{label}</Label>
                <span className="font-mono text-[10px] text-muted-foreground/70">
                    {values.length}/{max}
                </span>
            </div>
            <div className="flex flex-wrap gap-2">
                {values.map((c, i) => (
                    <div
                        key={i}
                        className="group relative h-8 w-8 overflow-hidden rounded-md border border-border/80"
                    >
                        <div className="absolute inset-0" style={{ background: c }} />
                        <input
                            type="color"
                            value={/^#([0-9a-f]{6})$/i.test(c) ? c : "#000000"}
                            onChange={(e) => set(i, e.target.value)}
                            className="absolute inset-0 cursor-pointer opacity-0"
                            aria-label={`Color ${i + 1}`}
                        />
                        {values.length > 1 && (
                            <button
                                onClick={() => remove(i)}
                                className="absolute right-0 top-0 hidden h-3.5 w-3.5 items-center justify-center rounded-bl bg-black/70 text-white group-hover:flex"
                                aria-label="Remove color"
                            >
                                <X className="h-2.5 w-2.5" />
                            </button>
                        )}
                    </div>
                ))}
                {values.length < max && (
                    <button
                        onClick={add}
                        className={cn(
                            "flex h-8 w-8 items-center justify-center rounded-md border border-dashed border-border",
                            "text-muted-foreground transition-colors hover:border-foreground/40 hover:text-foreground"
                        )}
                        aria-label="Add color"
                    >
                        <Plus className="h-3.5 w-3.5" />
                    </button>
                )}
            </div>
        </div>
    )
}
