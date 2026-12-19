/* In the lab: AI projects planned and in progress. They are shown as plans,
   with no outcomes or numbers, until each one ships and moves into
   projects.ts with a case study. */

export type LabProject = {
  slug: string
  name: string
  kind: string
  status: "Planned" | "In progress"
  summary: string
  stack: string[]
}

export const lab: LabProject[] = [
  {
    slug: "verdict",
    name: "Verdict",
    kind: "LLM evaluation",
    status: "Planned",
    summary:
      "An evaluation lab for LLM apps: test sets, model-graded scoring checked against human labels, and a pull-request check that fails when quality drops.",
    stack: ["Next.js", "FastAPI", "Postgres", "Claude API"],
  },
  {
    slug: "saathi",
    name: "Saathi",
    kind: "Voice health assistant",
    status: "Planned",
    summary:
      "A Hindi and Punjabi voice assistant for community health workers, answering from official maternal-health guidelines with the source cited.",
    stack: ["Whisper", "Hybrid search", "Claude API", "PWA"],
  },
  {
    slug: "skyline",
    name: "Skyline",
    kind: "Vision-language model",
    status: "Planned",
    summary:
      "A small vision-language model fine-tuned on drone imagery, so a typed question marks matching places on the UAV Engine map.",
    stack: ["PyTorch", "LoRA", "Qwen2-VL", "vLLM"],
  },
  {
    slug: "echo",
    name: "Echo",
    kind: "Portfolio guide",
    status: "Planned",
    summary:
      "A guide built into this site: ask what I have built, get an answer that cites the section and scrolls you to it while the keyboard types the reply.",
    stack: ["transformers.js", "WebGPU", "Claude API", "Next.js"],
  },
]
