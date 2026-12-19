"use client"

import type Lenis from "lenis"

/* Two small motions layered on the scroll:
   - section headings lean with scroll speed and settle when it stops;
   - buttons pull toward a fine pointer resting on them.
   Both are off for reduced motion and for the reader's motion pause. */
export async function startMotion(lenis: Lenis | null): Promise<() => void> {
  const off = () =>
    matchMedia("(prefers-reduced-motion: reduce)").matches ||
    document.documentElement.classList.contains("motion-paused")
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return () => {}
  const { gsap } = await import("gsap")
  const cleanups: (() => void)[] = []

  if (lenis) {
    const root = document.documentElement
    const skew = gsap.quickTo(root, "--skew", { duration: 0.6, ease: "power3.out" })
    const onScroll = ({ velocity }: { velocity: number }) => skew(off() ? 0 : gsap.utils.clamp(-4, 4, velocity * 0.12))
    lenis.on("scroll", onScroll)
    cleanups.push(() => lenis.off("scroll", onScroll))
  }

  if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
    document.querySelectorAll<HTMLElement>(".btn").forEach((el) => {
      const x = gsap.quickTo(el, "x", { duration: 0.5, ease: "power3.out" })
      const y = gsap.quickTo(el, "y", { duration: 0.5, ease: "power3.out" })
      const move = (e: PointerEvent) => {
        if (off()) return
        const r = el.getBoundingClientRect()
        x((e.clientX - (r.left + r.width / 2)) * 0.22)
        y((e.clientY - (r.top + r.height / 2)) * 0.3)
      }
      const leave = () => {
        x(0)
        y(0)
      }
      el.addEventListener("pointermove", move)
      el.addEventListener("pointerleave", leave)
      cleanups.push(() => {
        el.removeEventListener("pointermove", move)
        el.removeEventListener("pointerleave", leave)
      })
    })
  }

  return () => cleanups.forEach((c) => c())
}
