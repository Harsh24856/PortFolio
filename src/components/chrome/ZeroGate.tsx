"use client"

import dynamic from "next/dynamic"
import { useEffect, useRef, useState } from "react"
import type { PenAim } from "./GatePen"
import s from "./ZeroGate.module.css"

const GatePen = dynamic(() => import("./GatePen"), { ssr: false })

/* The way in: draw a zero. Press, hold and draw a loop anywhere with the
   white pen; your stroke is drawn as a line of light. Letting go before the
   loop closes wipes it. A loop counts once the pen has turned through
   nearly a full circle and come back near where it started. The Enter
   button is always there, for keyboards and for anyone who would rather
   not draw. */

const TAU = Math.PI * 2
const STEP = 6 /* px between points read, so jitter does not count as turning */

type Pt = { x: number; y: number }

function closed(pts: Pt[], turn: number) {
  if (Math.abs(turn) < TAU * 0.88 || pts.length < 12) return false
  const xs = pts.map((p) => p.x)
  const ys = pts.map((p) => p.y)
  const w = Math.max(...xs) - Math.min(...xs)
  const h = Math.max(...ys) - Math.min(...ys)
  const a = pts[0]
  const b = pts[pts.length - 1]
  return (
    Math.min(w, h) > 60 &&
    Math.min(w, h) / Math.max(w, h) > 0.35 &&
    Math.hypot(a.x - b.x, a.y - b.y) < 0.45 * Math.max(w, h)
  )
}

export function ZeroGate({ onEnter }: { onEnter: () => void }) {
  const enter = useRef<HTMLButtonElement>(null)
  const aim = useRef<PenAim>({ x: 0, y: 0, down: false, on: false })
  const [path, setPath] = useState("")
  const [done, setDone] = useState<Pt | null>(null)
  const st = useRef({ pts: [] as Pt[], turn: 0, head: NaN, down: false, done: false })

  useEffect(() => {
    enter.current?.focus({ preventScroll: true })
  }, [])

  const finish = (at?: Pt) => {
    const g = st.current
    if (g.done) return
    g.done = true
    setDone(at ?? { x: innerWidth / 2, y: innerHeight / 2 })
    /* let the burst play before the overlay lifts */
    setTimeout(onEnter, 650)
  }

  const movePen = (e: React.PointerEvent) => {
    const down = st.current.down
    aim.current = { x: e.clientX, y: e.clientY, down, on: e.pointerType === "mouse" || down }
  }

  const add = (e: React.PointerEvent) => {
    const g = st.current
    if (!g.down || g.done) return
    const p = { x: e.clientX, y: e.clientY }
    const last = g.pts[g.pts.length - 1]
    if (last) {
      const dx = p.x - last.x
      const dy = p.y - last.y
      if (Math.hypot(dx, dy) < STEP) return
      const h = Math.atan2(dy, dx)
      if (!Number.isNaN(g.head)) {
        let d = h - g.head
        if (d > Math.PI) d -= TAU
        if (d < -Math.PI) d += TAU
        g.turn += d
      }
      g.head = h
    }
    g.pts.push(p)
    setPath(g.pts.map((q, i) => `${i ? "L" : "M"}${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join(""))
    if (closed(g.pts, g.turn)) {
      const n = g.pts.length
      finish({ x: g.pts.reduce((v, q) => v + q.x, 0) / n, y: g.pts.reduce((v, q) => v + q.y, 0) / n })
    }
  }

  const lift = (e: React.PointerEvent) => {
    const g = st.current
    g.down = false
    /* a finger lifted takes the pen with it; a mouse keeps it */
    aim.current = { ...aim.current, down: false, on: e.pointerType === "mouse" }
    if (g.done) return
    /* let go too soon: the stroke is wiped and you start again */
    g.pts = []
    g.turn = 0
    g.head = NaN
    setPath("")
  }

  return (
    <div
      className={s.gate}
      data-done={done ? "" : undefined}
      data-drawing={path ? "" : undefined}
      onPointerMove={(e) => {
        movePen(e)
        add(e)
      }}
      onPointerDown={(e) => {
        if ((e.target as HTMLElement).closest("button")) return
        e.preventDefault()
        window.getSelection()?.removeAllRanges()
        try {
          e.currentTarget.setPointerCapture(e.pointerId)
        } catch {
          /* not capturable (already gone): drawing still works without it */
        }
        st.current.down = true
        movePen(e)
        add(e)
      }}
      onPointerUp={lift}
      onPointerCancel={lift}
      onPointerLeave={() => (aim.current = { ...aim.current, on: false })}
    >
      <svg className={s.stroke} aria-hidden="true">
        <path d={path} className={s.glow} />
        <path d={path} className={s.core} />
      </svg>
      <p className={s.label} aria-hidden="true">
        Hold and draw a zero
      </p>
      <div className={s.burst} style={done ? { left: done.x, top: done.y } : undefined} aria-hidden="true" />
      {!done && <GatePen aim={() => aim.current} />}
      <button ref={enter} type="button" className={s.enter} onClick={() => finish()} data-cursor>
        Enter
        <span className="sr-only"> the site, or hold and draw a zero</span>
      </button>
    </div>
  )
}
