"use client"

import dynamic from "next/dynamic"
import { useEffect, useRef, useState } from "react"
import type { Shape } from "./ParticleForm"

const ParticleForm = dynamic(() => import("./ParticleForm"), { ssr: false })

const CYCLE: Shape[] = ["zero", "keycap", "globe", "envelope", "mark"]

/* Hosts the point cloud in the footer. Hovering anything in the footer
   that carries data-shape morphs the cloud to that shape; hovering the
   cloud itself steps to the next one. Mounted only while the footer is on
   screen, and not at all without WebGL or with reduced motion. */
export function FooterForm() {
  const box = useRef<HTMLDivElement>(null)
  const shape = useRef<Shape>("zero")
  const [live, setLive] = useState(false)

  /* the name under the cloud is sized to run exactly edge to edge */
  useEffect(() => {
    const mark = box.current?.closest("footer")?.querySelector<HTMLElement>("[data-chars]")
    if (!mark) return
    const fit = () => {
      mark.style.removeProperty("--fit")
      const r = document.createRange()
      r.selectNodeContents(mark)
      const w = r.getBoundingClientRect().width
      const px = parseFloat(getComputedStyle(mark).fontSize)
      if (w > 0) mark.style.setProperty("--fit", `${(px * window.innerWidth * 0.97) / w}px`)
    }
    fit()
    document.fonts.ready.then(fit)
    window.addEventListener("resize", fit)
    return () => window.removeEventListener("resize", fit)
  }, [])

  useEffect(() => {
    const el = box.current
    const foot = el?.closest("footer")
    const root = document.documentElement
    if (!el || !foot || matchMedia("(prefers-reduced-motion: reduce)").matches || root.classList.contains("no-webgl"))
      return
    const io = new IntersectionObserver(([e]) => setLive(e.isIntersecting), { rootMargin: "20% 0px" })
    io.observe(el)
    let rest: Shape = "zero"
    const over = (e: PointerEvent) => {
      const t = (e.target as HTMLElement).closest<HTMLElement>("[data-shape]")
      shape.current = (t?.dataset.shape as Shape) ?? rest
    }
    const next = () => {
      rest = CYCLE[(CYCLE.indexOf(rest) + 1) % CYCLE.length]
      shape.current = rest
    }
    foot.addEventListener("pointerover", over)
    el.addEventListener("pointerenter", next)
    return () => {
      io.disconnect()
      foot.removeEventListener("pointerover", over)
      el.removeEventListener("pointerenter", next)
    }
  }, [])

  return (
    <div ref={box} className="footer-form" aria-hidden="true">
      {live && <ParticleForm shape={() => shape.current} />}
    </div>
  )
}
