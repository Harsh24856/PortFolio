"use client"

import dynamic from "next/dynamic"
import Image from "next/image"
import Link from "next/link"
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { emit } from "@/lib/bus"
import type { Project } from "@/content/projects"
import { ProjectPanel } from "./ProjectPanel"
import s from "./Work.module.css"

const PosterRing = dynamic(() => import("./PosterRing"), { ssr: false })

export type WorkItem = {
  slug: string
  name: string
  kind: string
  year?: string
  status?: string
  image: string
  summary: string
  stack: string[]
  /** shipped projects carry the whole case study */
  project?: Project
}

const COPIES = 3

/* The pinned Work stage. The ring is built once the page has settled, well
   before the reader gets here, and only draws while the section is near.
   Opening a poster (in the ring or from the index) keeps you here: the
   poster flies to the front and the project opens beside it. Without WebGL
   or with reduced motion the stage is a grid of posters linking to the case
   studies. */
export function WorkStage({ items, head }: { items: WorkItem[]; head: ReactNode }) {
  const track = useRef<HTMLDivElement>(null)
  const [built, setBuilt] = useState(false)
  const [near, setNear] = useState(false)
  const [front, setFront] = useState(-1)
  const [still, setStill] = useState(true)
  const [open, setOpen] = useState(-1)
  const openRef = useRef(-1)

  const posters = useMemo(
    () => Array.from({ length: items.length * COPIES }, (_, i) => items[i % items.length]),
    [items],
  )

  useEffect(() => {
    const decide = () => {
      const root = document.documentElement
      setStill(
        matchMedia("(prefers-reduced-motion: reduce)").matches || root.classList.contains("no-webgl"),
      )
    }
    decide()
    const mo = new MutationObserver(decide)
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] })
    return () => mo.disconnect()
  }, [])

  /* build the ring early: once the intro is over and the page is idle */
  useEffect(() => {
    if (still) return
    const root = document.documentElement
    let idle = 0
    const mo = new MutationObserver(() => go())
    const go = () => {
      if (root.classList.contains("is-loading")) return
      mo.disconnect()
      idle = window.setTimeout(() => setBuilt(true), 1200)
    }
    mo.observe(root, { attributes: true, attributeFilter: ["class"] })
    go()
    return () => {
      mo.disconnect()
      clearTimeout(idle)
    }
  }, [still])

  useEffect(() => {
    const el = track.current
    if (!el || still) return
    const io = new IntersectionObserver(
      ([e]) => {
        setNear(e.isIntersecting)
        if (e.isIntersecting) setBuilt(true)
      },
      { rootMargin: "60% 0px" },
    )
    io.observe(el)
    /* hold the keyboard scene while the stage fills the screen */
    let held = false
    const check = () => {
      const r = el.getBoundingClientRect()
      const h = r.top <= 1 && r.bottom >= window.innerHeight - 1
      if (h !== held) {
        held = h
        emit("scene:hold", { held: h })
      }
    }
    window.addEventListener("scroll", check, { passive: true })
    check()
    return () => {
      io.disconnect()
      window.removeEventListener("scroll", check)
      if (held) emit("scene:hold", { held: false })
    }
  }, [still])

  const progress = useCallback(() => {
    const el = track.current
    if (!el) return 0
    const r = el.getBoundingClientRect()
    return Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - window.innerHeight)))
  }, [])

  const opened = useCallback(() => openRef.current, [])
  const show = useCallback((i: number) => {
    openRef.current = i
    setOpen(i)
    document.documentElement.classList.toggle("work-open", i >= 0)
  }, [])
  const close = useCallback(() => show(-1), [show])
  useEffect(() => () => document.documentElement.classList.remove("work-open"), [])
  /* a finger dragging outside the open panel must not scroll the page */
  useEffect(() => {
    if (open < 0) return
    const hold = (e: TouchEvent) => {
      if (!(e.target as Element).closest("[role=dialog]")) e.preventDefault()
    }
    document.addEventListener("touchmove", hold, { passive: false })
    return () => document.removeEventListener("touchmove", hold)
  }, [open])

  /* from the index: open the copy of that project facing you, else the first */
  const openSlug = (slug: string) => {
    if (front >= 0 && posters[front].slug === slug) return show(front)
    show(items.findIndex((it) => it.slug === slug))
  }

  const f = front >= 0 && open < 0 ? posters[front] : null

  return (
    <div ref={track} className={s.track} data-still={still ? "" : undefined} data-open={open >= 0 ? "" : undefined}>
      <div className={s.stage}>
        {!still && built && (
          <PosterRing
            active={near}
            posters={posters.map((p) => ({ slug: p.slug, image: p.image }))}
            progress={progress}
            opened={opened}
            onFront={setFront}
            onOpen={show}
            onClose={close}
          />
        )}
        <div className={s.head}>{head}</div>
        <div className={s.caption} aria-hidden="true" data-on={f ? "" : undefined}>
          {f && (
            <>
              <p className="tag">{f.status ?? `${f.kind} · ${f.year}`}</p>
              <p className={s.capName}>{f.name}</p>
              <p className={s.capKind}>Open the poster to read more</p>
            </>
          )}
        </div>
        <nav className={s.index} aria-label="Projects">
          <ul>
            {items.map((it, i) => (
              <li key={it.slug}>
                <button
                  type="button"
                  onClick={() => openSlug(it.slug)}
                  data-cursor
                  data-on={f?.slug === it.slug ? "" : undefined}
                >
                  <span className="num">{String(i + 1).padStart(2, "0")}</span>
                  {it.name}
                </button>
              </li>
            ))}
          </ul>
        </nav>
        {open >= 0 && <ProjectPanel item={posters[open]} onClose={close} />}
      </div>
      <ul className={s.grid}>
        {items.map((it) => (
          <li key={it.slug}>
            {it.project ? (
              <Link href={`/work/${it.slug}`} className={s.tile}>
                <Image src={it.image} alt="" width={600} height={750} sizes="(max-width: 860px) 46vw, 22vw" />
                <span>{it.name}</span>
              </Link>
            ) : (
              <div className={s.tile}>
                <Image src={it.image} alt="" width={600} height={750} sizes="(max-width: 860px) 46vw, 22vw" />
                <span>
                  {it.name} · {it.status}
                </span>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
