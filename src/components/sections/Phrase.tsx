"use client"

import { useEffect, useRef } from "react"
import s from "./Phrase.module.css"

const LINES = [["I", "build"], ["the", "*interface,*"], ["the", "API,"], ["the", "database"], ["and", "the", "models", "on", "*top.*"]]

/* A pinned passage between the hero and About: one sentence assembling
   word by word out of depth as you scroll, with the board turning behind.
   It is one real heading; the words are only spans inside it. */
export function Phrase() {
  const track = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = track.current
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    let kill: (() => void) | undefined
    let gone = false
    ;(async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([import("gsap"), import("gsap/ScrollTrigger")])
      if (gone) return
      gsap.registerPlugin(ScrollTrigger)
      const words = el.querySelectorAll<HTMLElement>("[data-w]")
      const tl = gsap.timeline({
        scrollTrigger: { trigger: el, start: "top top", end: "bottom bottom", scrub: 0.6 },
      })
      tl.fromTo(
        words,
        { opacity: 0, scale: 2.6, z: 0, filter: "blur(14px)", yPercent: 30 },
        { opacity: 1, scale: 1, filter: "blur(0px)", yPercent: 0, ease: "power3.out", stagger: 0.12, duration: 0.6 },
      ).to(el.querySelector("[data-phrase]"), { opacity: 0.0, scale: 0.94, duration: 0.5 }, "+=0.4")
      kill = () => {
        tl.scrollTrigger?.kill()
        tl.kill()
      }
    })()
    return () => {
      gone = true
      kill?.()
    }
  }, [])

  return (
    <div ref={track} className={s.track}>
      <div className={s.stage}>
        <h2 id="phrase-h" className={`display ${s.phrase}`} data-phrase>
          {LINES.map((line, i) => (
            <span key={i} className={s.line}>
              {line.map((w, j) => (
                <span key={j} className={`${s.word} ${w.startsWith("*") ? "serif" : ""}`} data-w>
                  {w.replaceAll("*", "")}
                </span>
              ))}
            </span>
          ))}
        </h2>
      </div>
    </div>
  )
}
