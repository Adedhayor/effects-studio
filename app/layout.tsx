import * as React from "react"
import "./globals.css"
import { GeistSans } from "geist/font/sans"
import { GeistMono } from "geist/font/mono"
import { Agentation } from "agentation"
import { cn } from "@/lib/utils"
import { TooltipProvider } from "@/components/ui/tooltip"
import { Toaster } from "@/components/ui/sonner"

export const metadata = {
    title: "Effects Studio — pattern & shader lab",
    description: "Internal dashboard for generating SVG patterns and Paper shaders",
}

export default function RootLayout({
    children,
}: {
    children: React.ReactNode
}) {
    return (
        <html
            lang="en"
            className={cn("dark", GeistSans.variable, GeistMono.variable)}
            style={{ colorScheme: "dark" }}
            suppressHydrationWarning
        >
            <body className="font-sans antialiased">
                <TooltipProvider delayDuration={200}>{children}</TooltipProvider>
                <Toaster />
                {process.env.NODE_ENV === "development" && <Agentation />}
            </body>
        </html>
    )
}
