"use client"

import type Lenis from "lenis"

/* One smooth scroll for the page: Lenis, stepped by the GSAP ticker so
   ScrollTrigger, the engine and every scroll listener see the same frame.
   The page still scrolls natively (Lenis moves window.scrollY), so anything
   reading getBoundingClientRect or listening to "scroll" keeps working.
   Reduced motion gets native scroll and no Lenis at all. */

let lenis: Lenis | null = null

export const getLenis = () => lenis

/** Scroll to a y offset: eased through Lenis when it runs, instant otherwise. */
export function scrollToY(y: number) {
  if (lenis) lenis.scrollTo(y, { duration: 1.2 })
  else window.scrollTo({ top: y, behavior: "auto" })
}

export async function startScroll(): Promise<{ stop: () => void; lenis: Lenis | null }> {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return { stop: () => {}, lenis: null }
  const [{ default: LenisCtor }, { gsap }, { ScrollTrigger }] = await Promise.all([
    import("lenis"),
    import("gsap"),
    import("gsap/ScrollTrigger"),
  ])
  gsap.registerPlugin(ScrollTrigger)

  const l = new LenisCtor({ lerp: 0.1, anchors: { offset: 0 }, autoRaf: false })
  lenis = l
  l.on("scroll", ScrollTrigger.update)
  const tick = (t: number) => l.raf(t * 1000)
  gsap.ticker.add(tick)

  /* the preloader, the open menu and an open project lock the page with overflow: hidden,
     which a programmatic scroll ignores, so Lenis stops with them */
  const root = document.documentElement
  const sync = () => {
    if (["is-loading", "nav-open", "work-open"].some((c) => root.classList.contains(c))) l.stop()
    else l.start()
  }
  const mo = new MutationObserver(sync)
  mo.observe(root, { attributes: true, attributeFilter: ["class"] })
  sync()

  const stop = () => {
    mo.disconnect()
    gsap.ticker.remove(tick)
    l.destroy()
    if (lenis === l) lenis = null
  }
  return { stop, lenis: l }
}
