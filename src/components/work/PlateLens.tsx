"use client"

import { useEffect, useRef, type ReactNode } from "react"

const SIZE = 200

/* A liquid-glass lens that follows the pointer over the case-study poster.
   The glass clones the figure it refracts, so it is created on entry and
   destroyed on exit. Fine pointers only, and never with reduced motion. */
export function PlateLens({ className, children }: { className: string; children: ReactNode }) {
  const fig = useRef<HTMLElement>(null)

  useEffect(() => {
    const el = fig.current
    if (!el || !matchMedia("(pointer: fine)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    type Glass = import("liquid-glass-js").LiquidGlass
    let glass: Glass | null = null
    let gone = false
    let last = { x: 0, y: 0 }
    const place = () => glass?.moveTo(last.x - SIZE / 2, last.y - SIZE / 2)
    let loading = false
    const enter = async (e: PointerEvent) => {
      last = { x: e.clientX, y: e.clientY }
      if (glass || loading) return
      loading = true
      const { LiquidGlass } = await import("liquid-glass-js")
      loading = false
      if (gone || glass || !el.matches(":hover")) return
      glass = new LiquidGlass({
        background: el,
        draggable: false,
        width: SIZE,
        height: SIZE,
        radius: SIZE / 2,
        scale: 46,
        depth: 40,
        convexity: 1,
        chroma: 0.4,
        blur: 0,
        glow: 0.35,
        edge: 0.7,
        zIndex: 80,
      })
      place()
    }
    /* a pointer can arrive without an enter event (after a scroll, say) */
    const move = (e: PointerEvent) => {
      if (!glass) return void enter(e)
      last = { x: e.clientX, y: e.clientY }
      place()
    }
    const leave = () => {
      glass?.destroy()
      glass = null
    }
    /* the clone is placed in screen space, so it is rebuilt after a scroll */
    const scrolled = () => glass?.refresh()
    el.addEventListener("pointerenter", enter)
    el.addEventListener("pointermove", move)
    el.addEventListener("pointerleave", leave)
    window.addEventListener("scroll", scrolled, { passive: true })
    return () => {
      gone = true
      el.removeEventListener("pointerenter", enter)
      el.removeEventListener("pointermove", move)
      el.removeEventListener("pointerleave", leave)
      window.removeEventListener("scroll", scrolled)
      leave()
    }
  }, [])

  return (
    <figure ref={fig} className={className}>
      {children}
    </figure>
  )
}
