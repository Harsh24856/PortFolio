import { notFound } from "next/navigation"
import { projects } from "@/content/projects"
import { lab } from "@/content/lab"
import { ArtStage } from "./ArtStage"

export const metadata = { robots: { index: false } }

/* Renders one project's key art at 1200x1500 (4:5) for scripts/bake-art.mjs to
   capture. Development only. */
export default async function ArtLab({ searchParams }: { searchParams: Promise<{ slug?: string }> }) {
  if (process.env.NODE_ENV === "production") notFound()
  const { slug = "uav-engine" } = await searchParams
  const p = projects.find((x) => x.slug === slug)
  const l = lab.find((x) => x.slug === slug)
  if (!p && !l) notFound()
  const label = p ? `${p.kind} · ${p.year}` : `${l!.kind} · In the lab`
  const all = [...projects.map((x) => x.slug), ...lab.map((x) => x.slug)]
  const index = String(all.indexOf(slug) + 1).padStart(2, "0")
  return <ArtStage slug={slug} name={(p ?? l)!.name} index={index} label={label} />
}
