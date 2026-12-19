"use client"

import { useEffect, useRef } from "react"
import { on } from "@/lib/bus"

type Net = { setOptions: (o: Record<string, unknown>) => void; destroy: () => void }

/* Vanta's NET drifting behind the contact form: a mesh of signal lines.
   Sending a message flares it white for a moment. It only exists while
   Contact is near the viewport, and never without WebGL or with reduced
   motion. */
export function SignalNet() {
  const el = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const box = el.current
    const root = document.documentElement
    if (!box || matchMedia("(prefers-reduced-motion: reduce)").matches || root.classList.contains("no-webgl")) return
    let net: Net | null = null
    let gone = false
    let flare = 0
    const base = { color: 0x3b66ff, maxDistance: 20 }

    const mount = async () => {
      const [THREE, mod] = await Promise.all([
        import("three"),
        // @ts-expect-error vanta ships no types
        import("vanta/dist/vanta.net.min"),
      ])
      if (gone || net) return
      net = mod.default({
        el: box,
        THREE,
        mouseControls: true,
        touchControls: false,
        gyroControls: false,
        backgroundAlpha: 0,
        points: 9,
        spacing: 18,
        showDots: true,
        scale: 1,
        scaleMobile: 1,
        ...base,
      }) as Net
    }
    const unmount = () => {
      net?.destroy()
      net = null
    }

    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? void mount() : unmount()), {
      rootMargin: "50% 0px",
    })
    io.observe(box)
    const off = on("scene:pulse", () => {
      net?.setOptions({ color: 0xf5f8ff, maxDistance: 26 })
      clearTimeout(flare)
      flare = window.setTimeout(() => net?.setOptions(base), 900)
    })
    return () => {
      gone = true
      io.disconnect()
      off()
      clearTimeout(flare)
      unmount()
    }
  }, [])

  return <div ref={el} className="signal-net" aria-hidden="true" />
}
