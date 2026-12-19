"use client"

import dynamic from "next/dynamic"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { emit } from "@/lib/bus"
import s from "./Work.module.css"

const PosterRing = dynamic(() => import("./PosterRing"), { ssr: false })

export type WorkItem = {
  slug: string
  name: string
  kind: string
  year?: string
  status?: string
  image: string
  href?: string
}

const COPIES = 3

/* The pinned Work stage. The ring is only mounted while the section is
   within a screen of the viewport; while the stage holds, the keyboard
   scene behind stops drawing. Without WebGL or with reduced motion the
   stage collapses to a grid of the posters, which are links. */
export function WorkStage({ items, head }: { items: WorkItem[]; head: ReactNode }) {
  const track = useRef<HTMLDivElement>(null)
  const router = useRouter()
  const [near, setNear] = useState(false)
  const [front, setFront] = useState(-1)
  const [still, setStill] = useState(true)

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

  useEffect(() => {
    const el = track.current
    if (!el || still) return
    const io = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: "100% 0px" })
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

  const onOpen = useCallback(
    (i: number) => {
      const it = posters[i]
      if (it?.href) router.push(it.href)
    },
    [posters, router],
  )

  const f = front >= 0 ? posters[front] : null

  return (
    <div ref={track} className={s.track} data-still={still ? "" : undefined}>
      <div className={s.stage}>
        {!still && near && (
          <PosterRing
            posters={posters.map((p) => ({ slug: p.slug, image: p.image, href: p.href }))}
            progress={progress}
            onFront={setFront}
            onOpen={onOpen}
          />
        )}
        <div className={s.head}>{head}</div>
        <div className={s.caption} aria-hidden="true" data-on={f ? "" : undefined}>
          {f && (
            <>
              <p className="tag">{f.status ?? `${f.kind} · ${f.year}`}</p>
              <p className={s.capName}>{f.name}</p>
              <p className={s.capKind}>{f.status ? f.kind : f.href ? "Open case study →" : ""}</p>
            </>
          )}
        </div>
        <nav className={s.index} aria-label="Projects">
          <ul>
            {items.map((it, i) => (
              <li key={it.slug}>
                {it.href ? (
                  <Link href={it.href} data-cursor data-on={f?.slug === it.slug ? "" : undefined}>
                    <span className="num">{String(i + 1).padStart(2, "0")}</span>
                    {it.name}
                  </Link>
                ) : (
                  <span data-on={f?.slug === it.slug ? "" : undefined}>
                    <span className="num">{String(i + 1).padStart(2, "0")}</span>
                    {it.name}
                    <em>{it.status}</em>
                  </span>
                )}
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <ul className={s.grid}>
        {items.map((it) => (
          <li key={it.slug}>
            {it.href ? (
              <Link href={it.href} className={s.tile}>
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
