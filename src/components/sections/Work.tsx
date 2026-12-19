import { projects } from "@/content/projects"
import { lab } from "@/content/lab"
import { Heading } from "@/components/ui/Heading"
import { WorkStage, type WorkItem } from "@/components/work/WorkStage"
import s from "@/components/work/Work.module.css"

export function Work() {
  const items: WorkItem[] = [
    ...projects.map((p) => ({
      slug: p.slug,
      name: p.name,
      kind: p.kind,
      year: p.year,
      image: p.image,
      summary: p.summary,
      stack: p.stack,
      project: p,
    })),
    ...lab.map((l) => ({
      slug: l.slug,
      name: l.name,
      kind: l.kind,
      status: `In the lab · ${l.status}`,
      image: `/art/${l.slug}.jpg`,
      summary: l.summary,
      stack: l.stack,
    })),
  ]
  return (
    <section id="work" className={s.work} data-cam="3" data-cam-hold aria-labelledby="work-h">
      <WorkStage
        items={items}
        head={
          <header data-reveal>
            <p className="eyebrow on-scene" data-reveal-fade>
              <span>03</span> Work
            </p>
            <Heading id="work-h" lines={["Selected *work.*"]} />
            <p className="body on-scene" data-reveal-fade>
              Four products built end to end, and four AI projects in the lab. Scroll to turn the ring; click a poster to
              open it here.
            </p>
          </header>
        }
      />
    </section>
  )
}
