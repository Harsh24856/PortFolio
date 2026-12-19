"use client"

import { ShaderGradient, ShaderGradientCanvas } from "@shadergradient/react"
import { presets } from "@shadergradient/react"
import { LiquidMetal } from "@paper-design/shaders-react"
import { art } from "@/content/art"
import s from "./KeyArt.module.css"

/* One project's poster: a moving shader gradient, a faint survey grid with
   crosshairs, the emblem in liquid chrome, the name set large and a mono
   label at the foot. Rendered live
   on case-study pages and baked to an image for the cards. */
export default function KeyArt({
  slug,
  name,
  index,
  label,
  still = false,
}: {
  slug: string
  /** the project name, set large at the top of the poster */
  name?: string
  /** a short index such as "01", set in mono beside the name */
  index?: string
  label?: string
  /** freeze both shaders on one frame (for baking) */
  still?: boolean
}) {
  const a = art[slug]
  if (!a) return null
  const base = presets[a.preset].props
  return (
    <div className={s.art} aria-hidden="true">
      <ShaderGradientCanvas className={s.layer} pointerEvents="none" pixelDensity={1.5} preserveDrawingBuffer={still}>
        <ShaderGradient
          {...(base as object)}
          control="props"
          lightType="3d"
          grain="on"
          animate={still ? "off" : "on"}
          uTime={2}
          color1={a.colors[0]}
          color2={a.colors[1]}
          color3={a.colors[2]}
          {...a.tweak}
        />
      </ShaderGradientCanvas>
      <div className={s.grid} />
      <div className={s.emblem}>
        <LiquidMetal
          style={{ width: "100%", height: "100%" }}
          image={`/art/emblems/${slug}.svg`}
          colorBack="#00000000"
          colorTint="#dfe8ff"
          speed={still ? 0 : 0.5}
          frame={still ? 4200 : 0}
          scale={0.92}
          repetition={2.2}
          distortion={0.1}
          contour={0.45}
          softness={0.1}
          shiftRed={0.25}
          shiftBlue={0.35}
          angle={70}
        />
      </div>
      {name && (
        <div className={s.title}>
          {index && <span>{index}</span>}
          <p>{name}</p>
        </div>
      )}
      {label && <p className={s.label}>{label}</p>}
    </div>
  )
}
