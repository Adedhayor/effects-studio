"use client"

import * as React from "react"
import type { LucideIcon } from "lucide-react"
import { Menu, PanelLeftClose, PanelLeftOpen, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

export type NavItem = {
    id: string
    label: string
    icon: LucideIcon
    hint?: string
}

/**
 * AppShell — the reusable dashboard frame: brand + sidebar nav on the left,
 * a top bar with title/actions, and a canvas + scrollable control panel.
 *
 * The sidebar collapses to an icon rail on desktop and becomes a slide-over
 * drawer on mobile, so the frame stays usable at any width.
 */
export function AppShell({
    nav,
    active,
    onNavigate,
    title,
    subtitle,
    actions,
    canvas,
    panel,
    panelTitle = "Controls",
}: {
    nav: NavItem[]
    active: string
    onNavigate: (id: string) => void
    title: string
    subtitle?: string
    actions?: React.ReactNode
    canvas: React.ReactNode
    panel: React.ReactNode
    panelTitle?: string
}) {
    const [collapsed, setCollapsed] = React.useState(false)
    const [mobileOpen, setMobileOpen] = React.useState(false)

    const navigate = (id: string) => {
        onNavigate(id)
        setMobileOpen(false) // close the drawer after picking a tool on mobile
    }

    return (
        <div className="flex h-dvh w-full overflow-hidden bg-background text-foreground">
            {/* Mobile scrim */}
            {mobileOpen && (
                <div
                    className="fixed inset-0 z-40 bg-black/50 md:hidden"
                    onClick={() => setMobileOpen(false)}
                    aria-hidden
                />
            )}

            {/* Sidebar — static rail on md+, fixed drawer on mobile */}
            <aside
                className={cn(
                    "z-50 flex shrink-0 flex-col border-r border-border/60 bg-sidebar transition-all duration-200",
                    "fixed inset-y-0 left-0 w-56 md:static md:translate-x-0",
                    mobileOpen ? "translate-x-0" : "-translate-x-full",
                    collapsed ? "md:w-16" : "md:w-56"
                )}
            >
                <div className="flex h-14 shrink-0 items-center gap-2 border-b border-border/60 px-3">
                    <BrandMark />
                    <div className={cn("leading-tight", collapsed && "md:hidden")}>
                        <div className="text-sm font-semibold">Effects Studio</div>
                        <div className="text-[10px] text-muted-foreground">
                            pattern &amp; shader lab
                        </div>
                    </div>
                    {/* Mobile close */}
                    <button
                        onClick={() => setMobileOpen(false)}
                        className="ml-auto inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground md:hidden"
                        aria-label="Close menu"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>

                <nav className="flex-1 space-y-1 p-2">
                    {nav.map((item) => {
                        const Icon = item.icon
                        const isActive = item.id === active
                        const btn = (
                            <button
                                key={item.id}
                                onClick={() => navigate(item.id)}
                                className={cn(
                                    "flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-sm transition-colors",
                                    "cursor-pointer",
                                    collapsed && "md:justify-center md:px-0",
                                    isActive
                                        ? "bg-sidebar-accent text-sidebar-accent-foreground"
                                        : "text-muted-foreground hover:bg-sidebar-accent/50 hover:text-foreground"
                                )}
                            >
                                <Icon className="h-4 w-4 shrink-0" />
                                <span className={cn("flex-1 truncate", collapsed && "md:hidden")}>
                                    {item.label}
                                </span>
                            </button>
                        )
                        return collapsed ? (
                            <Tooltip key={item.id}>
                                <TooltipTrigger asChild>{btn}</TooltipTrigger>
                                <TooltipContent side="right" className="hidden md:block">
                                    {item.label}
                                </TooltipContent>
                            </Tooltip>
                        ) : (
                            btn
                        )
                    })}
                </nav>

                <div
                    className={cn(
                        "flex items-center gap-2 border-t border-border/60 px-3 py-2.5",
                        collapsed ? "md:justify-center" : "justify-between"
                    )}
                >
                    <span
                        className={cn(
                            "font-mono text-[10px] text-muted-foreground/70",
                            collapsed && "md:hidden"
                        )}
                    >
                        v0.1 · local
                    </span>
                    <a
                        href="#"
                        className="text-muted-foreground/70 transition-colors hover:text-foreground"
                        aria-label="Repository"
                    >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                            <path d="M12 .5A11.5 11.5 0 0 0 .5 12a11.5 11.5 0 0 0 7.86 10.92c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.53-1.34-1.29-1.7-1.29-1.7-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.2 1.77 1.2 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.72-1.55-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11 11 0 0 1 5.8 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.42-2.7 5.4-5.26 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12 11.5 11.5 0 0 0 12 .5Z" />
                        </svg>
                    </a>
                </div>
            </aside>

            {/* Main column */}
            <div className="flex min-w-0 flex-1 flex-col">
                {/* Top bar */}
                <header className="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-border/60 px-3 sm:px-5">
                    <div className="flex min-w-0 items-center gap-2">
                        {/* Mobile: open drawer */}
                        <button
                            onClick={() => setMobileOpen(true)}
                            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground md:hidden"
                            aria-label="Open menu"
                        >
                            <Menu className="h-4 w-4" />
                        </button>
                        {/* Desktop: collapse the rail */}
                        <button
                            onClick={() => setCollapsed((c) => !c)}
                            className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground md:inline-flex"
                            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                        >
                            {collapsed ? (
                                <PanelLeftOpen className="h-4 w-4" />
                            ) : (
                                <PanelLeftClose className="h-4 w-4" />
                            )}
                        </button>
                        <div className="min-w-0 leading-tight">
                            <h1 className="truncate text-sm font-semibold">{title}</h1>
                            {subtitle && (
                                <p className="truncate text-xs text-muted-foreground">{subtitle}</p>
                            )}
                        </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">{actions}</div>
                </header>

                {/* Content: canvas + controls.
                    Mobile (col): canvas gets a fixed height, panel takes the rest.
                    Desktop (row): canvas fills width, panel is a fixed-width column.
                    min-h-0 at every level lets the inner ScrollArea actually scroll. */}
                <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
                    <div className="h-[42vh] min-w-0 shrink-0 p-4 lg:h-auto lg:flex-1 lg:shrink">
                        {canvas}
                    </div>

                    <div className="flex min-h-0 w-full flex-1 flex-col border-t border-border/60 lg:w-[340px] lg:flex-none lg:border-l lg:border-t-0">
                        <div className="flex h-10 shrink-0 items-center border-b border-border/60 px-4">
                            <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                                {panelTitle}
                            </span>
                        </div>
                        <ScrollArea className="min-h-0 flex-1">
                            <div className="pb-8">{panel}</div>
                        </ScrollArea>
                    </div>
                </div>
            </div>
        </div>
    )
}

// Small brand mark drawn from the generator's own ring shape.
function BrandMark() {
    return (
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-foreground text-background">
            <svg width="16" height="16" viewBox="0 0 100 100" aria-hidden>
                <path
                    fillRule="evenodd"
                    fill="currentColor"
                    d="M50 8a42 42 0 1 0 0.1 0Z M50 34a16 16 0 1 1 -0.1 0Z"
                />
            </svg>
        </div>
    )
}
