# Portfolio refine plan

Keep the current site: the keyboard scene, the chapters (00–05), the datasheet book and the case studies. The Work section is the one part rebuilt: the cloth cards become a 3D poster ring (revised 2026-12-19, see Phase 4b). Lift it with seven libraries, a new palette, made-for-us project art and a particle footer. No rebuild.

## Direction

| Change | From | To |
|---|---|---|
| Base black | `#000000` flat | Matte blue-black: page `#05070d`, panels `#0a0e18`, fine film grain over everything |
| Blue | `#7aa7ff` signal | Same role (light, never paint), a little brighter: `#8fb4ff` / deep `#3b66ff` |
| White | `#f4f5f7` flat | Luminous white `#f5f8ff`: soft blue-white bloom on display text, and a specular sweep across headings as they enter, as if lit from a lamp |
| Project images | Screenshots in `public/shots` | Our own portrait poster per project (shader gradient + liquid-metal emblem + the name set in type), baked to `public/art/<slug>.jpg` |
| Work section | Cloth cards | A scroll-driven 3D poster ring: scattered posters gather into a spinning ring, face you one at a time, then unroll into a tilted wall |
| Footer | Links only | A blue-white particle object (head scan first) that changes shape when you hover the footer links |

The reference for the footer and the palette is the "orvane" hero the owner shared: deep blue-black, a point-cloud head, mono stat labels with small square bullets, a grid of crosshairs.

## Where each library goes

| Library | Job | Where |
|---|---|---|
| Lenis | Smooth scroll, one ticker with GSAP | Whole page (off under reduced motion) |
| GSAP | ScrollTrigger reveals and pins, SplitText headings, Flip, Observer for scroll velocity | All sections |
| three (existing `src/engine`) | Keyboard scene stays as is; only colours change | Hero → Contact |
| React Three Fiber | Poster ring; particle morph object | Work; Footer |
| ShaderGradient | Project key art and case-study heroes | Work, `/work/[slug]` |
| Paper `LiquidMetal` | The `Mark` logo as liquid chrome; project emblems | Preloader, nav, key art |
| liquid-glass-js | A refracting lens that follows the pointer | Case-study poster |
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
- liquid-glass-js refracts an `<img>` correctly. Its glass is `position: fixed` and is moved by `moveTo`, so it suits a lens that follows the pointer better than a plate pinned to a scrolling card. Decision: it becomes a lens over the flat poster on case-study pages.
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

### Phase 4a — Poster key art (1 day)
- Art direction: one portrait poster (4:5) per project, all in the palette (blue-black, signal blue, luminous white) with one accent hue each, and the emblem in liquid chrome: UAV Engine = rotor, Bassh = ticket, DocSpace = document, MatriCare = heart line; the four lab projects get theirs too.
- Each poster sets the project name large in Archivo wide at the top, an index and kind in mono at the foot, on the survey grid with crosshairs.
- `src/components/art/KeyArt.tsx` (ShaderGradient + `LiquidMetal` + type), `src/content/art.ts` (per-project settings), dev-only `/art-lab?slug=` at 1200×1500.
- `scripts/bake-art.mjs` (`npm run bake:art`): Playwright drives Chrome against the dev server and writes `public/art/<slug>.jpg`. `projects.ts` points `image` at those; `public/shots` goes, except `harsh.jpg`.
- **Done when:** eight posters are baked and the datasheet book and case pages use them.

### Phase 4b — The poster ring (2 days)
Reference: the owner shared premotio.com. We take the idea of its scroll sequence, not its code or assets: posters drift scattered in 3D, gather into a ring, then lay out as a tilted wall.

- `src/components/work/PosterRing.tsx` (R3F), inside a pinned Work section about 450vh tall. Scroll progress (ScrollTrigger on Lenis) drives one timeline:
  1. **Scatter (0–0.2):** 24 posters (the 8 posters, three times over) float at random depths and angles, drifting slowly.
  2. **Gather (0.2–0.4):** each poster flies to its slot on a vertical ring and turns to face out; the ring tilts a few degrees toward the camera.
  3. **Spin (0.4–0.8):** scrolling turns the ring. The poster facing the camera brightens and the DOM caption beside it shows its name, kind, year and "Open case study". Hovering a poster lifts it toward you; clicking a shipped project opens its case study.
  4. **Wall (0.8–1):** the ring unrolls into a rotated grid of posters drifting sideways, and the section's heading rises over it on the way out.
- Material: one textured plane per poster with a shader that splits the red and blue channels in proportion to scroll speed (the motion smear in the reference), and a soft blue rim light.
- Accessibility: the canvas is `aria-hidden`; a real list of project links sits in the DOM (visible to keyboard focus, and as the layout without WebGL). Reduced motion and the low tier get a static grid of the baked posters.
- Budget: the keyboard engine stops drawing while the ring section is pinned (new bus event `scene:hold`), so only one WebGL scene runs.
- Retired: `ClothCard.tsx` and `src/engine/cloth.ts`.
- **Done when:** the four stages run at 60 fps on a mid laptop, scrolling back reverses cleanly, every shipped project opens from the ring and from the link list, and the fallback grid works with WebGL off.

### Phase 4c — Draw-a-zero entry and a cinematic scroll (1½ days)
Reference: the owner shared why.zero.university. As with the ring, we take the ideas, not code or assets.

- **Draw a zero to enter.** When the scene has loaded, the preloader becomes a gate: a faint ring with "Draw a zero" in mono. Tracing a circle with the pointer (or a finger) fills the ring along the path you draw; a full loop, closed within a forgiving tolerance, sets off a burst of blue-white light from the centre, the liquid mark flares, and the overlay lifts into the existing intro (the board types H-A-R-S-H). The zero is also chapter 00, so the gate reads as booting the board.
  - Always escapable: a visible "Enter" button (focusable, Enter key works), skipped for reduced motion, for `?shot`, on return visits in the same session, and when the scene fails to load. No JavaScript means no gate.
  - `src/components/chrome/ZeroGate.tsx`: pointer path to angle sweep (sum of signed angle steps around the ring centre; done at ±2π with the radius staying inside a band), an SVG ring whose stroke fills with the sweep, GSAP for the burst.
- **Scroll ruler.** A thin tick ruler fixed at the top centre that slides with scroll and reads out where you are, from `00 INDEX` to `05 CONTACT`, the way the reference counts down its years.
- **Phrase sequence.** Between the hero and About, a short pinned passage where one sentence assembles word by word out of depth as you scroll ("I build / the interface, / the API, / the database / and the models on top."), large and lit, with the keyboard turning behind. Words are real text (one heading), animated with GSAP ScrollTrigger scrub.
- **Bottom dock.** Past the hero, the top bar's "Get in touch" moves into a glass pill docked at the bottom centre with the menu button beside it, and a small toast above it on first appearance ("Freelancing since 2024 · Start a project").
- **Done when:** the gate can be passed by drawing, by mouse click on Enter and by keyboard alone; the ruler and dock never cover content on a 390 px screen; the phrase scrubs both ways without jumps.

### Phase 5 — Contact signal mesh (½ day)
- Vanta `NET` (or the phase 0 fallback) behind the contact form: signal-blue points, few lines, mouse pull.
- It pulses once when a message sends (hooks onto the existing Enter-wave event on the bus).
- **Done when:** it mounts only near Contact and is disposed after leaving.

### Phase 6 — Footer particle object (2 days)
- `src/components/footer/ParticleForm.tsx` (R3F): about 40k points, additive blue-white, the same grid and crosshairs as the reference, and mono labels with square bullets for real facts from `profile.ts` (no made-up numbers).
- Shapes are sampled with `MeshSurfaceSampler` into one position buffer per shape; a vertex shader blends between two buffers with `uMorph`, tweened by GSAP, with noise on the way so points scatter and regroup.
- Hover map as built: resting = the zero (a ring, echoing the entry gate); "Sections" = keycap; "Elsewhere" = globe; "Reach" = envelope; the name block = the H of the mark; hovering the cloud itself steps through them. No head scan: three ships no head model, and the shapes are all procedural, so nothing needs a licence or a download.
- Head model: Lee Perry-Smith head scan (CC BY 3.0) with a credit line in the footer, as in the reference.
- The engine pauses while the footer object runs (bus event `scene:pause`).
- **Done when:** each hover morph takes under 900 ms at 60 fps on a mid laptop, touch devices cycle shapes on tap, and reduced motion shows a still frame.

### Phase 7 — In the lab, and the case-study lens (½ day)
- The four AI projects below ride in the ring as posters marked "In the lab", with their status in the caption. No metrics or outcomes until they are built, and no case-study page until each ships.
- The DOM link list gets an "In the lab" group with a one-line summary for each.
- Case-study pages: the live `KeyArt` heads the page, with a liquid-glass lens that follows the pointer over the baked poster beside the facts.

### Phase 8 — Performance, access and polish (1 day)
- Compare against the phase 0 baseline: LCP, CLS, JS size, frame time. Each WebGL effect is a dynamic import.
- Tiers (`?tier=`): low tier gets no Vanta, a still footer and baked art only.
- Keyboard and screen reader pass: focus order, `aria-hidden` on canvases, the pause control covering every new loop (WCAG 2.2.2).
- Playwright screenshots of every chapter at 390, 768 and 1440 widths.
- **Done when:** scores are no worse than the baseline and every chapter has a screenshot.

Rough total: about 11½ working days.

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
2. ~~Keep the cloth hang on the cards?~~ Decided 2026-12-19: replaced by the poster ring.
3. Show the "In the lab" row now, or only after the first AI project ships?

## Phase 8 results (2026-12-19)

- `next build` passes; every route prerenders.
- Home page initial JS: 669 KB raw, 209 KB gzipped (11 chunks). All chunks together: 2.2 MB raw, 623 KB gzipped, against the 1.4 MB / 406 KB baseline; the growth is in lazy chunks (R3F, Vanta, liquid glass, Paper shaders) that load only near their sections.
- Reduced motion: no entry gate, Work shows the poster grid, no page errors.
- 390 px phone: no sideways overflow; the ring scales up on portrait screens and runs past the edges as it turns; the caption sits above the wrapped project index; the footer cloud fits.
- Left out on purpose: the live animated poster on case studies (the baked poster is the same picture, without two more WebGL contexts), and the head scan in the footer (no licensed model ships with three; the shapes are procedural).
