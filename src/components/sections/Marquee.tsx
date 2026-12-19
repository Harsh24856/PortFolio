import s from "./Marquee.module.css"

const A = ["Interfaces", "APIs", "Databases", "Models", "Mobile apps", "Agents"]
const B = ["Built end to end", "Shipped for founders", "Since 2024", "From Chandigarh"]

/* Two bands of large type between Toolkit and Work, running in opposite
   directions; the scroll speeds them up and turns them around (see
   lib/motion). Decorative: the same words are on the page as text. */
export function Marquee() {
  const row = (words: string[], serif: boolean) => (
    <div className={s.row}>
      {[0, 1].map((k) => (
        <span key={k} className={s.set}>
          {words.map((w, i) => (
            <span key={i} className={i % 2 === (serif ? 0 : 1) ? "serif" : undefined}>
              {w}
              <i className={s.dot} />
            </span>
          ))}
        </span>
      ))}
    </div>
  )
  return (
    <div className={s.band} data-marquee aria-hidden="true">
      {row(A, false)}
      {row(B, true)}
    </div>
  )
}
