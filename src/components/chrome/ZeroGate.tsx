"use client"

import { useEffect, useRef, useState } from "react"
import s from "./ZeroGate.module.css"

/* The way in: draw a zero. The ring fills along the path you trace around
   its centre (the signed angle swept, so going back undoes it); a full turn
   lets you in. A mouse traces just by moving; touch and pen trace while
   pressed. The Enter button is always there, for keyboards and for anyone
   who would rather not draw. */

const R = 120
const TAU = Math.PI * 2

export const gateSeen = () => {
  try {
    return sessionStorage.getItem("zero") === "1"
  } catch {
    return false
  }
}

export function ZeroGate({ onEnter }: { onEnter: () => void }) {
  const box = useRef<HTMLDivElement>(null)
  const enter = useRef<HTMLButtonElement>(null)
  /* the signed angle swept so far, in radians */
  const [sum, setSum] = useState(0)
  const [done, setDone] = useState(false)
  const st = useRef({ last: NaN, sum: 0, down: false, done: false })

  useEffect(() => {
    enter.current?.focus({ preventScroll: true })
  }, [])

  const finish = () => {
    if (st.current.done) return
    st.current.done = true
    setSum((v) => (v < 0 ? -TAU : TAU))
    setDone(true)
    try {
      sessionStorage.setItem("zero", "1")
    } catch {
      /* not remembered */
    }
    /* let the burst play before the overlay lifts */
    setTimeout(onEnter, 650)
  }

  const track = (e: React.PointerEvent) => {
    const el = box.current
    const g = st.current
    if (!el || g.done) return
    if (e.pointerType !== "mouse" && !g.down) return
    const r = el.getBoundingClientRect()
    const dx = e.clientX - (r.left + r.width / 2)
    const dy = e.clientY - (r.top + r.height / 2)
    const dist = Math.hypot(dx, dy)
    /* the centre is too twitchy to read, and far away is not drawing */
    if (dist < R * 0.3 || dist > R * 2.6) {
      g.last = NaN
      return
    }
    const a = Math.atan2(dy, dx)
    if (!Number.isNaN(g.last)) {
      let d = a - g.last
      if (d > Math.PI) d -= TAU
      if (d < -Math.PI) d += TAU
      g.sum += d
    }
    g.last = a
    setSum(g.sum)
    if (Math.abs(g.sum) >= TAU) finish()
  }

  const dash = TAU * R
  const sweep = Math.min(1, Math.abs(sum) / TAU)
  return (
    <div
      ref={box}
      className={s.gate}
      data-done={done ? "" : undefined}
      onPointerMove={track}
      onPointerDown={(e) => {
        st.current.down = true
        st.current.last = NaN
        track(e)
      }}
      onPointerUp={() => (st.current.down = false)}
      onPointerCancel={() => (st.current.down = false)}
    >
      <svg className={s.ring} viewBox="-150 -150 300 300" aria-hidden="true">
        <circle r={R} className={s.track} />
        <circle
          r={R}
          className={s.fill}
          strokeDasharray={dash}
          strokeDashoffset={dash * (1 - sweep)}
          transform={`rotate(-90) scale(1 ${sum < 0 ? -1 : 1})`}
        />
        <circle r={4} className={s.head} transform={`rotate(${(sum * 180) / Math.PI - 90}) translate(${R} 0)`} />
      </svg>
      <p className={s.label} aria-hidden="true">
        Draw a zero
      </p>
      <div className={s.burst} aria-hidden="true" />
      <button ref={enter} type="button" className={s.enter} onClick={finish} data-cursor>
        Enter
        <span className="sr-only"> the site, or draw a zero around the ring</span>
      </button>
    </div>
  )
}
