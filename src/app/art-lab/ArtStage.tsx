"use client"

import dynamic from "next/dynamic"

const KeyArt = dynamic(() => import("@/components/art/KeyArt"), { ssr: false })

export function ArtStage({ slug, name, index, label }: { slug: string; name: string; index: string; label: string }) {
  return (
    <div id="stage" style={{ position: "fixed", left: 0, top: 0, width: 1200, height: 1500, zIndex: 1000 }}>
      <KeyArt slug={slug} name={name} index={index} label={label} still />
    </div>
  )
}
