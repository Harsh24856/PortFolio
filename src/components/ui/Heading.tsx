import type { CSSProperties, ReactNode } from "react"

/* *words* in a line are set in the serif italic accent */
const accent = (line: string): ReactNode[] =>
  line.split(/\*([^*]+)\*/).map((part, i) => (i % 2 ? <em key={i}>{part}</em> : part))

/* A section heading set as masked lines, so it can rise into place line by
   line. The lines are authored, not computed: where a heading breaks is a
   typographic decision. */
export function Heading({
  id,
  lines,
  level = 2,
  className = "",
}: {
  id?: string
  lines: string[]
  level?: 1 | 2
  className?: string
}) {
  const Tag = level === 1 ? "h1" : "h2"
  return (
    <Tag id={id} className={`display ${level === 1 ? "h1" : "h2"} on-scene ${className}`}>
      {lines.map((line, i) => (
        <span className="mask-line" key={i}>
          <span style={{ "--i": i } as CSSProperties}>{accent(line)}</span>
        </span>
      ))}
    </Tag>
  )
}
