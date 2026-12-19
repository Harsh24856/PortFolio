"use client"

import dynamic from "next/dynamic"
import { useEffect, useRef, useState } from "react"
import type { Aim } from "./ParticleForm"

const ParticleForm = dynamic(() => import("./ParticleForm"), { ssr: false })

/* Hosts the point cloud in the footer: a key that bends where the pointer
   is. The pointer is read over the whole box, so the name laid over the
   cloud's foot does not get in the way. Mounted only while the footer is
   on screen, and not at all without WebGL or with reduced motion. */
export function FooterForm() {
  const box = useRef<HTMLDivElement>(null)
  const aim = useRef<Aim>({ x: 0, y: 0, in: false })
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
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      const x = (e.clientX - r.left) / r.width
      const y = (e.clientY - r.top) / r.height
      aim.current = { x: x * 2 - 1, y: 1 - y * 2, in: x >= 0 && x <= 1 && y >= 0 && y <= 1 }
    }
    const leave = () => (aim.current = { ...aim.current, in: false })
    /* a finger bends the key only while it is down */
    const up = (e: PointerEvent) => e.pointerType !== "mouse" && leave()
    foot.addEventListener("pointermove", move)
    foot.addEventListener("pointerdown", move)
    foot.addEventListener("pointerleave", leave)
    foot.addEventListener("pointerup", up)
    foot.addEventListener("pointercancel", leave)
    return () => {
      io.disconnect()
      foot.removeEventListener("pointermove", move)
      foot.removeEventListener("pointerdown", move)
      foot.removeEventListener("pointerleave", leave)
      foot.removeEventListener("pointerup", up)
      foot.removeEventListener("pointercancel", leave)
    }
  }, [])

  return (
    <div ref={box} className="footer-form" aria-hidden="true">
      {live && <ParticleForm aim={() => aim.current} />}
    </div>
  )
}
