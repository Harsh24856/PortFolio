"use client"

import { LiquidMetal } from "@paper-design/shaders-react"

/* The mark in liquid chrome: Paper's LiquidMetal shader filling the keycap
   silhouette (public/mark-solid.svg), tinted with the signal blue. It is
   always laid over the flat SVG mark, so the SVG shows while the image
   loads and wherever this is not mounted (reduced motion, no WebGL). */
export default function LiquidMark({ size, speed = 0.6 }: { size: number; speed?: number }) {
  return (
    <LiquidMetal
      aria-hidden="true"
      style={{ width: size, height: size, position: "absolute", inset: 0, pointerEvents: "none" }}
      image="/mark-solid.svg"
      colorBack="#00000000"
      colorTint="#8fb4ff"
      scale={1}
      speed={speed}
      distortion={0.08}
      repetition={2.4}
      shiftRed={0.25}
      shiftBlue={0.4}
      contour={0.5}
      softness={0.08}
      angle={70}
      maxPixelCount={size * size * 4}
    />
  )
}
