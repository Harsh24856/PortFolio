"use client"

import dynamic from "next/dynamic"
import { useState, useSyncExternalStore } from "react"
import { Mark } from "./Mark"

const LiquidMark = dynamic(() => import("@/components/ui/LiquidMark"), { ssr: false })

const still = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches ||
  document.documentElement.classList.contains("motion-paused") ||
  document.documentElement.classList.contains("no-webgl")

/* The flat mark, which turns to liquid chrome while a pointer rests on it
   (or always, with `live`). The shader is only mounted while it shows, so
   an idle nav holds no WebGL context. */
const noop = () => () => {}

export function LiveMark({ size, live = false }: { size: number; live?: boolean }) {
  const [hover, setHover] = useState(false)
  /* false through SSR and hydration, so the server and first client render agree */
  const client = useSyncExternalStore(noop, () => true, () => false)
  const on = (live || hover) && client && !still()
  return (
    <span
      style={{ position: "relative", display: "inline-block", width: size, height: size, flex: "none" }}
      onPointerEnter={() => setHover(true)}
      onPointerLeave={() => setHover(false)}
    >
      <Mark size={size} />
      {on && <LiquidMark size={size} speed={live ? 0.6 : 1.2} />}
    </span>
  )
}
