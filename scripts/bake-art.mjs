/* Bakes each project's key art to public/art/<slug>.jpg.
   Needs the dev server on :4000 (npm run dev) and Google Chrome.
   Usage: npm run bake:art [slug ...] */
import { chromium } from "playwright-core"
import { mkdir } from "node:fs/promises"

const all = ["uav-engine", "dsa-daily", "bassh", "docspace", "matricare", "verdict", "saathi", "skyline", "echo"]
const slugs = process.argv.slice(2).length ? process.argv.slice(2) : all
const base = process.env.BASE ?? "http://localhost:4000"

await mkdir("public/art", { recursive: true })
const browser = await chromium.launch({ channel: "chrome", args: ["--use-angle=metal", "--enable-gpu"] })
const page = await browser.newPage({ viewport: { width: 1200, height: 1500 }, deviceScaleFactor: 1 })
for (const slug of slugs) {
  await page.goto(`${base}/art-lab?slug=${slug}`, { waitUntil: "networkidle" })
  await page.waitForSelector("#stage canvas")
  /* the dev-tools badge would otherwise be baked into the corner */
  await page.addStyleTag({ content: "nextjs-portal{display:none!important}" })
  await page.waitForTimeout(3500)
  const out = `public/art/${slug}.jpg`
  await page.locator("#stage").screenshot({ type: "jpeg", quality: 88, path: out })
  console.log("baked", out)
}
await browser.close()
