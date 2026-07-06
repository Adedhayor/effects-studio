"use client"

import * as React from "react"
import { Shapes, Waves, AudioLines } from "lucide-react"
import type { NavItem } from "./app-shell"
import { PatternTool } from "./pattern-tool"
import { ShaderTool } from "./shader-tool"
import { SoundTool } from "./sound-tool"

// Top-level nav — each item is a tool that reuses the shared AppShell frame.
const NAV: NavItem[] = [
    { id: "patterns", label: "SVG Patterns", icon: Shapes },
    { id: "shaders", label: "Paper Shaders", icon: Waves },
    { id: "sounds", label: "Sound Lab", icon: AudioLines },
]

export function Dashboard() {
    const [active, setActive] = React.useState("patterns")

    // Sync the active tool with ?tab= so tools are deep-linkable / shareable.
    React.useEffect(() => {
        const tab = new URLSearchParams(window.location.search).get("tab")
        if (tab && NAV.some((n) => n.id === tab)) setActive(tab)
    }, [])

    const navigate = (id: string) => {
        setActive(id)
        const url = new URL(window.location.href)
        url.searchParams.set("tab", id)
        window.history.replaceState({}, "", url)
    }

    const shell = { nav: NAV, active, onNavigate: navigate }

    if (active === "shaders") return <ShaderTool {...shell} />
    if (active === "sounds") return <SoundTool {...shell} />
    return <PatternTool {...shell} />
}
