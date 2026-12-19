"use client"

import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import { chapters, profile } from "@/content/profile"
import { useChapter } from "@/lib/chapter"
import { LiveMark } from "./LiveMark"
import { MotionToggle } from "./MotionToggle"
import s from "./Nav.module.css"

/* The top bar: the name on the left, the chapters inline in the middle,
   the one call to action on the right. Below desktop width the chapters
   fold into a Menu button that opens a full sheet. */
export function Nav({ home = true }: { home?: boolean }) {
  const { id } = useChapter()
  const [open, setOpen] = useState(false)
  const [stuck, setStuck] = useState(false)
  /* past the hero the call to action drops into a dock at the bottom */
  const [docked, setDocked] = useState(false)
  const burger = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const onScroll = () => {
      setStuck(window.scrollY > 40)
      /* not once Contact itself is on screen: the form is the call to action */
      const c = document.getElementById("contact")?.getBoundingClientRect().top ?? Infinity
      setDocked(home && window.scrollY > window.innerHeight * 0.9 && c > window.innerHeight * 0.6)
    }
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [home])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false)
        burger.current?.focus()
      }
    }
    /* the sheet only exists below desktop width, where the links fold away */
    const onResize = () => window.innerWidth >= 1024 && setOpen(false)
    document.documentElement.classList.add("nav-open")
    window.addEventListener("keydown", onKey)
    window.addEventListener("resize", onResize)
    return () => {
      document.documentElement.classList.remove("nav-open")
      window.removeEventListener("keydown", onKey)
      window.removeEventListener("resize", onResize)
    }
  }, [open])

  const href = (anchor: string) => (home ? `#${anchor}` : `/#${anchor}`)

  return (
    <header
      className={s.nav}
      data-stuck={stuck || undefined}
      data-open={open || undefined}
      data-docked={docked || undefined}
    >
      <Link className={s.brand} href={home ? "#top" : "/"} data-cursor aria-label={`${profile.name}, back to top`}>
        <LiveMark size={28} />
        <b>{profile.name}</b>
        <span className="tag">SWE / AI</span>
      </Link>

      <nav className={s.links} aria-label="Main">
        {chapters.map((c) => (
          <a
            key={c.id}
            className={s.link}
            href={href(c.id)}
            aria-current={home && id === c.id ? "true" : undefined}
            data-cursor
          >
            {c.label}
          </a>
        ))}
      </nav>

      <div className={s.right}>
        <button
          ref={burger}
          className={s.menuBtn}
          type="button"
          aria-expanded={open}
          aria-controls="site-menu"
          onClick={() => setOpen((v) => !v)}
          data-cursor
        >
          <span className={s.menuTx}>{open ? "Close" : "Menu"}</span>
          <span className={s.bars} aria-hidden="true">
            <i />
            <i />
          </span>
        </button>
        <a className={`btn btn--solid ${s.cta}`} href={href("contact")} data-cursor>
          Get in touch
        </a>
      </div>

      <nav id="site-menu" className={s.sheet} aria-label="Menu" hidden={!open}>
        <ol className={s.list}>
          <li>
            <a href={home ? "#top" : "/"} onClick={() => setOpen(false)} data-cursor>
              <span className={`${s.idx} num`}>00</span>
              <span className={s.lbl}>Index</span>
            </a>
          </li>
          {chapters.map((c, i) => (
            <li key={c.id}>
              <a
                href={href(c.id)}
                aria-current={home && id === c.id ? "true" : undefined}
                onClick={() => setOpen(false)}
                data-cursor
              >
                <span className={`${s.idx} num`}>{String(i + 1).padStart(2, "0")}</span>
                <span className={s.lbl}>{c.label}</span>
                <span className={s.note}>{c.note}</span>
              </a>
            </li>
          ))}
        </ol>
        <div className={s.sheetFoot}>
          <a href={`mailto:${profile.email}`} data-cursor>
            {profile.email}
          </a>
          <MotionToggle placement="menu" />
        </div>
      </nav>
    </header>
  )
}
