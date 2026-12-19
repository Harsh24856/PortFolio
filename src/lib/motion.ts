"use client"

import type Lenis from "lenis"

/* The motions layered on the scroll:
   - section headings lean with scroll speed and settle when it stops;
   - section headers drift up and dim as their section scrolls away;
   - [data-marquee] bands run sideways, faster and backwards with the scroll;
   - [data-chars] text rises letter by letter as it comes into view;
   - buttons pull toward a fine pointer resting on them.
   Both are off for reduced motion and for the reader's motion pause. */
export async function startMotion(lenis: Lenis | null): Promise<() => void> {
  const off = () =>
    matchMedia("(prefers-reduced-motion: reduce)").matches ||
    document.documentElement.classList.contains("motion-paused")
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return () => {}
  const [{ gsap }, { ScrollTrigger }] = await Promise.all([import("gsap"), import("gsap/ScrollTrigger")])
  gsap.registerPlugin(ScrollTrigger)
  const cleanups: (() => void)[] = []
  const tweens: gsap.core.Animation[] = []

  /* headers leave slower than the page and dim, so sections overlap in depth */
  document.querySelectorAll<HTMLElement>(".sec [data-reveal]:has(> .display), .sec header[data-reveal]").forEach((el) => {
    /* a header that carries links (Contact's) must stay legible and usable */
    if (el.closest("#hero") || el.querySelector("a, button, form")) return
    tweens.push(
      gsap.to(el, {
        yPercent: -35,
        opacity: 0.12,
        ease: "none",
        scrollTrigger: { trigger: el, start: "top 22%", end: "bottom -20%", scrub: true },
      }),
    )
  })

  /* letters rise into place, scrubbed with the scroll */
  document.querySelectorAll<HTMLElement>("[data-chars]").forEach((el) => {
    const text = el.textContent ?? ""
    el.textContent = ""
    const chars = [...text].map((c) => {
      const sp = document.createElement("span")
      sp.textContent = c === " " ? "\u00a0" : c
      sp.style.display = "inline-block"
      el.appendChild(sp)
      return sp
    })
    tweens.push(
      gsap.from(chars, {
        yPercent: 110,
        rotate: 8,
        opacity: 0,
        ease: "power3.out",
        stagger: 0.04,
        scrollTrigger: { trigger: el, start: "top bottom", end: "bottom 85%", scrub: 0.8 },
      }),
    )
    cleanups.push(() => (el.textContent = text))
  })

  /* marquee rows: a looping drift whose speed and direction follow the scroll */
  const rows = Array.from(document.querySelectorAll<HTMLElement>("[data-marquee] > *"))
  if (rows.length) {
    const loops = rows.map((row, i) =>
      gsap.to(row, { xPercent: i % 2 ? 0 : -50, startAt: { xPercent: i % 2 ? -50 : 0 }, ease: "none", duration: 28, repeat: -1 }),
    )
    let boost = 1
    const tick = () => {
      boost += (1 - boost) * 0.06
      loops.forEach((l) => l.timeScale(off() ? 0 : boost))
    }
    gsap.ticker.add(tick)
    if (lenis) {
      const onV = ({ velocity }: { velocity: number }) => (boost = gsap.utils.clamp(-8, 8, 1 + velocity * 0.35))
      lenis.on("scroll", onV)
      cleanups.push(() => lenis.off("scroll", onV))
    }
    cleanups.push(() => {
      gsap.ticker.remove(tick)
      loops.forEach((l) => l.kill())
    })
  }
  cleanups.push(() => tweens.forEach((t) => (t.scrollTrigger?.kill(), t.kill())))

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
