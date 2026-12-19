"use client"

import Link from "next/link"
import { useEffect, useRef } from "react"
import { ArchitectureDiagram } from "@/components/ui/ArchitectureDiagram"
import type { WorkItem } from "./WorkStage"
import s from "./ProjectPanel.module.css"

/* The project, opened in place beside its poster. A modal dialog: focus
   moves in, Escape or the close button (or a click on the empty stage)
   closes it, and focus returns where it was. The page holds still while
   it is open. */
export function ProjectPanel({ item, onClose }: { item: WorkItem; onClose: () => void }) {
  const closeBtn = useRef<HTMLButtonElement>(null)
  const p = item.project

  useEffect(() => {
    const back = document.activeElement as HTMLElement | null
    closeBtn.current?.focus({ preventScroll: true })
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose()
    window.addEventListener("keydown", key)
    return () => {
      window.removeEventListener("keydown", key)
      back?.focus?.({ preventScroll: true })
    }
  }, [onClose])

  return (
    <div className={s.panel} role="dialog" aria-modal="true" aria-labelledby="pp-h" data-lenis-prevent>
      <button ref={closeBtn} type="button" className={s.close} onClick={onClose} data-cursor>
        Close
      </button>
      <p className="tag">{item.status ?? `${item.kind} · ${item.year}`}</p>
      <h3 id="pp-h" className={s.name}>
        {item.name}
      </h3>
      <p className={s.summary}>{item.summary}</p>
      <ul className={s.stack} aria-label="Stack">
        {item.stack.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>

      {p ? (
        <>
          <h4 className={s.h}>The problem</h4>
          <p className={s.body}>{p.problem}</p>
          <h4 className={s.h}>What I built</h4>
          <ul className={s.list}>
            {p.built.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
          <h4 className={s.h}>Architecture</h4>
          <div className={s.arch}>
            <ArchitectureDiagram project={p} idPrefix={`pp-${p.slug}`} />
          </div>
          <h4 className={s.h}>Outcome</h4>
          <p className={s.body}>{p.outcome}</p>
          <div className={s.links}>
            <Link href={`/work/${p.slug}`} className="btn btn--solid" data-cursor>
              Full case study
            </Link>
            {p.links.map((l) => (
              <a key={l.href} href={l.href} className="btn" target="_blank" rel="noopener noreferrer" data-cursor>
                {l.label}
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            ))}
          </div>
        </>
      ) : (
        <p className={s.body}>
          In the lab: this one is planned, not built yet. It gets a full case study once it ships.
        </p>
      )}
    </div>
  )
}
