"use client"

import { useEffect, useRef } from "react"
import s from "./ScrollRuler.module.css"

const LABELS = ["00 Index", "01 About", "02 Toolkit", "03 Work", "04 Datasheets", "05 Contact"]
const STEP = 120 /* px between chapter marks */
const MINOR = 6 /* ticks per chapter */

/* A tick ruler at the top centre that slides as you scroll and reads out
   which chapter you are in: the chapter count as a measured distance. */
export function ScrollRuler() {
  const strip = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = strip.current
    if (!el) return
    let raf = 0
    const measure = () => {
      raf = 0
      const secs = Array.from(document.querySelectorAll<HTMLElement>("[data-cam]"))
      const mid = window.innerHeight / 2
      let pos = 0
      for (let i = 0; i < secs.length; i++) {
        const r = secs[i].getBoundingClientRect()
        if (r.top <= mid) pos = i + Math.min(1, Math.max(0, (mid - r.top) / Math.max(1, r.height))) * 0.999
      }
      el.style.transform = `translate3d(${-pos * STEP}px,0,0)`
    }
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(measure)
    }
    measure()
    window.addEventListener("scroll", schedule, { passive: true })
    window.addEventListener("resize", schedule, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener("scroll", schedule)
      window.removeEventListener("resize", schedule)
    }
  }, [])

  return (
    <div className={s.ruler} aria-hidden="true">
      <div ref={strip} className={s.strip}>
        {LABELS.map((l, i) => (
          <div key={l} className={s.mark} style={{ left: i * STEP }}>
            {Array.from({ length: MINOR }, (_, k) => (
              <i key={k} style={{ left: (k * STEP) / MINOR }} data-major={k === 0 ? "" : undefined} />
            ))}
            <span>{l}</span>
          </div>
        ))}
      </div>
      <b className={s.needle} />
    </div>
  )
}
