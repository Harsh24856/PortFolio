# Portfolio refine plan

Keep the current site: the keyboard scene, the chapters (00–05), the cloth cards, the datasheet book and the case studies. Lift it with seven libraries, a new palette, made-for-us project art and a particle footer. No rebuild.

## Direction

| Change | From | To |
|---|---|---|
| Base black | `#000000` flat | Matte blue-black: page `#05070d`, panels `#0a0e18`, fine film grain over everything |
| Blue | `#7aa7ff` signal | Same role (light, never paint), a little brighter: `#8fb4ff` / deep `#3b66ff` |
| White | `#f4f5f7` flat | Luminous white `#f5f8ff`: soft blue-white bloom on display text, and a specular sweep across headings as they enter, as if lit from a lamp |
| Project images | Screenshots in `public/shots` | Our own key art per project (shader gradient + liquid-metal emblem), baked to `public/art/<slug>.webp` |
| Footer | Links only | A blue-white particle object (head scan first) that changes shape when you hover the footer links |

The reference for the footer and the palette is the "orvane" hero the owner shared: deep blue-black, a point-cloud head, mono stat labels with small square bullets, a grid of crosshairs.

## Where each library goes

| Library | Job | Where |
|---|---|---|
| Lenis | Smooth scroll, one ticker with GSAP | Whole page (off under reduced motion) |
| GSAP | ScrollTrigger reveals and pins, SplitText headings, Flip, Observer for scroll velocity | All sections |
| three (existing `src/engine`) | Keyboard scene stays as is; only colours change | Hero → Contact |
| React Three Fiber | Particle morph object | Footer |
| ShaderGradient | Project key art and case-study heroes | Work, `/work/[slug]` |
| Paper `LiquidMetal` | The `Mark` logo as liquid chrome; project emblems | Preloader, nav, key art |
| liquid-glass-js | Real refraction plates | Project card plates, case-study header cards |
| Vanta `NET` | Signal mesh behind the form | Contact |

### Hard limits

- **liquid-glass-js clones the element behind it, and a cloned `<canvas>` is blank.** It works only over DOM content (images, text, CSS). So it goes over the baked project art and case-study pages, never over the WebGL scene. The nav keeps `backdrop-filter`.
- **Every WebGL library opens its own context** (engine, R3F, ShaderGradient, Paper, Vanta). At most two are live at once: the engine plus one section effect. Each section effect mounts within one viewport of entry, pauses off screen and disposes on unmount. The engine pauses while the footer object runs.
- **Vanta was built against older three.** Check `NET` against three 0.186 in phase 0 before building on it. Fallback: the same net drawn in a small R3F `Points` + `LineSegments` component.
- Reduced motion gets a still frame for every effect, the baked webp for project art and native scroll.

## Phases

Each phase ends with `npm run build` passing, a look in the browser at desktop and mobile widths, and a commit.

### Phase 0 — Spikes and baseline (½ day)
- Record a baseline: Lighthouse (mobile), `?perf` frame times, bundle size.
- Spike: Vanta `NET` with three 0.186 in a throwaway page.
- Spike: liquid-glass-js over an `<img>` inside a card, in Chrome, Safari and Firefox.
- Spike: Paper `LiquidMetal` with `image` set to the `Mark` SVG.
- **Done when:** each spike works or has a named fallback, written in this file.

**Results (2026-12-19):**
- Baseline: all JS chunks 1.4 MB raw, 406 KB gzipped.
- Vanta `NET` runs on three 0.186 when passed `THREE` explicitly. No fallback needed.
- liquid-glass-js refracts an `<img>` correctly. Its glass is `position: fixed` and is moved by `moveTo`, so it suits a lens that follows the pointer better than a plate pinned to a scrolling card. Decision: it becomes a lens over flat art (case-study hero, In the lab cards). The cloth cards keep their cloth, since their image is hidden once the fabric carries it and a clone would be blank.
- Paper `LiquidMetal` renders an SVG passed as `image`.

### Phase 1 — Foundation: palette, light, scroll (1 day)
- `globals.css`: new tokens (`--void`, `--pane`, `--white`, `--signal`), grain overlay (SVG `feTurbulence`, one fixed layer, `pointer-events: none`).
- Luminous white: a `.lum` utility (layered `text-shadow` bloom) for display text; a specular sweep on headings (`background-clip: text` gradient moved by ScrollTrigger).
- Engine colours: clear colour in `src/engine/index.ts`, fill in `backdrop.ts`, tone in `post.ts` all match the new black.
- `src/lib/scroll.ts`: one Lenis instance driven by `gsap.ticker`, `lenis.on("scroll", ScrollTrigger.update)`; anchors and the chapter rail go through `lenis.scrollTo`. `usePinProgress` keeps working (it reads `getBoundingClientRect`).
- **Done when:** no flat `#000` is left, pins and the chapter rail still line up, and reduced motion still gets native scroll.

### Phase 2 — Motion layer (1 day)
- SplitText on every `Heading`: lines mask up and characters catch the light once.
- The `data-reveal` system moves onto ScrollTrigger (batch), keeping the same attributes.
- Observer: headings and the Work cards skew slightly with scroll velocity and settle.
- Magnetic buttons (nav "Get in touch", contact send), and the reticle cursor snaps to `data-cursor` targets.
- **Done when:** no layout shift from SplitText (check CLS), and screen readers still read whole headings (`aria-label` on the split element).

### Phase 3 — Liquid logo (½ day)
- `Mark` becomes `LiquidMark`: Paper `LiquidMetal` with the mark as `image`, blue-white tint, slow flow, faster on hover.
- The preloader shows it large, then GSAP Flip hands it to the nav.
- The static SVG stays as the fallback (no WebGL, reduced motion, before hydration).
- **Done when:** the preloader-to-nav hand-off is clean at 60 fps and the fallback matches in size.

### Phase 4 — Project art and the Work section (2 days)
- Art direction: one key art per project, all in the palette (blue-black, signal blue, luminous white), each with its own motif:
  - UAV Engine: terrain contour lines + a flight path; emblem = rotor.
  - Bassh: a crowd of light points pulsing like a venue; emblem = ticket.
  - DocSpace: a clean grid of panels resolving into focus; emblem = document.
  - MatriCare: a soft heartbeat wave over a warm-cool gradient; emblem = heart line.
- `src/art/`: a `KeyArt` component (ShaderGradient plane + `LiquidMetal` emblem + mono label) and a page `/art-lab?slug=` that renders one at 1600×1000.
- `scripts/bake-art.mjs`: Playwright opens each `/art-lab` page and saves `public/art/<slug>.webp`. `projects.ts` points `image` at those; `public/shots` is removed.
- Cloth cards keep their cloth, now carrying the art. A liquid-glass plate holds the name, year and stack over the lower third of each card.
- Case-study hero: the live `KeyArt` (ShaderGradient moving), baked webp as poster and fallback.
- **Done when:** four baked images exist, the cards and case studies use them, and the glass plate refracts in all three browsers.

### Phase 5 — Contact signal mesh (½ day)
- Vanta `NET` (or the phase 0 fallback) behind the contact form: signal-blue points, few lines, mouse pull.
- It pulses once when a message sends (hooks onto the existing Enter-wave event on the bus).
- **Done when:** it mounts only near Contact and is disposed after leaving.

### Phase 6 — Footer particle object (2 days)
- `src/components/footer/ParticleForm.tsx` (R3F): about 40k points, additive blue-white, the same grid and crosshairs as the reference, and mono labels with square bullets for real facts from `profile.ts` (no made-up numbers).
- Shapes are sampled with `MeshSurfaceSampler` into one position buffer per shape; a vertex shader blends between two buffers with `uMorph`, tweened by GSAP, with noise on the way so points scatter and regroup.
- Hover map: resting = head scan; "Sections" = keycap; "Elsewhere" = globe; "Reach" = envelope; "Back to top" = the `Mark`. The pointer pushes points away gently.
- Head model: Lee Perry-Smith head scan (CC BY 3.0) with a credit line in the footer, as in the reference.
- The engine pauses while the footer object runs (bus event `scene:pause`).
- **Done when:** each hover morph takes under 900 ms at 60 fps on a mid laptop, touch devices cycle shapes on tap, and reduced motion shows a still frame.

### Phase 7 — "In the lab" AI projects (½ day, content later)
- A second row under Work for the four AI projects below, marked "In the lab" with their status. No metrics or outcomes until they are built.
- Each gets key art from the phase 4 pipeline. Case-study pages open only once a project ships.

### Phase 8 — Performance, access and polish (1 day)
- Compare against the phase 0 baseline: LCP, CLS, JS size, frame time. Each WebGL effect is a dynamic import.
- Tiers (`?tier=`): low tier gets no Vanta, a still footer and baked art only.
- Keyboard and screen reader pass: focus order, `aria-hidden` on canvases, the pause control covering every new loop (WCAG 2.2.2).
- Playwright screenshots of every chapter at 390, 768 and 1440 widths.
- **Done when:** scores are no worse than the baseline and every chapter has a screenshot.

Rough total: about 9 working days.

## Four AI projects to build next

Each one extends work already on the site, so the portfolio reads as one story rather than a list.

### 1. Verdict — an evaluation lab for LLM apps
- **Problem:** teams change a prompt or a model and can't tell whether quality went up or down.
- **Build:** datasets of test cases, runs against several models, LLM-as-judge graders calibrated against a small set of human labels, a diff view between runs, and a GitHub Action that fails a PR when scores drop.
- **Stack:** Next.js, Python (FastAPI) workers, Postgres, the Claude API with batch and prompt caching, Recharts.
- **Shows:** that you measure AI quality instead of eyeballing it — the most asked-for skill in AI engineering hiring.
- **Demo moment:** change one word in a prompt and watch the regression light up red in the PR check.

### 2. Saathi — a voice assistant for community health workers
- **Problem:** ASHA workers need quick, trustworthy answers in Hindi or Punjabi, often on poor connections. Extends MatriCare.
- **Build:** speech in → speech-to-text → retrieval over official maternal-health guidelines → answer with cited sources → speech out. Guardrails send danger signs straight to "refer now". Works on a cheap Android phone.
- **Stack:** Whisper (or IndicConformer) STT, hybrid search (BM25 + embeddings + reranker), Claude for answers, Indic TTS, PWA with offline cache.
- **Shows:** RAG done carefully (citations, refusals, evals for safety), voice agents, and building for real users in India.
- **Demo moment:** ask in Punjabi, get a spoken answer with the guideline page highlighted.

### 3. Skyline — a vision-language model for drone imagery
- **Problem:** drone footage is hours long; operators need "show me every blocked road" in plain words. Extends UAV Engine.
- **Build:** fine-tune a small open vision-language model with LoRA on aerial datasets (VisDrone, DOTA), add grounding boxes, and plug it into the UAV Engine digital twin so a typed question marks the map.
- **Stack:** PyTorch, Hugging Face PEFT/LoRA, a small VLM (e.g. Qwen2-VL 2B), vLLM serving, the existing UAV Engine front end.
- **Shows:** fine-tuning, evaluation (mAP, caption quality) and serving — real ML, not only API calls.
- **Demo moment:** type "vehicles near the river" and the twin's map lights those spots.

### 4. Echo — an AI guide that lives in this portfolio
- **Problem:** visitors skim. Let them ask "what has Harsh built with RAG?" and get an answer with links.
- **Build:** the ⌘K palette becomes a chat. Retrieval over the portfolio content, case studies and résumé runs in the browser with WebGPU embeddings; answers stream from a small server route, cite the section, and scroll the page there (Lenis) while the keyboard scene types the reply.
- **Stack:** transformers.js (WebGPU), a Next.js route handler with the Claude API and prompt caching, the existing bus to drive the scene.
- **Shows:** product sense, streaming UX, cost control and an AI feature joined to the site's motion design.
- **Demo moment:** ask a question and the page glides to the answer while the keys type it.

## Open decisions

1. Footer shapes: head scan first, or the `Mark` first?
2. Keep the cloth hang on the cards, or flat cards with only the glass plate?
3. Show the "In the lab" row now, or only after the first AI project ships?
