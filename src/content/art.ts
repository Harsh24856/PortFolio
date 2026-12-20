/* Key art for each project: a shader gradient in the site's blues with one
   accent hue of its own, and the project's emblem in liquid chrome. The
   same settings render live on case-study pages and are baked to
   public/art/<slug>.webp for the cards (npm run bake:art). */

export type ArtPreset = "halo" | "nightyNight" | "universe" | "pensive" | "mint" | "cottonCandy"

export type Art = {
  preset: ArtPreset
  colors: [string, string, string]
  /** extra ShaderGradient props laid over the preset */
  tweak?: Record<string, number | string>
}

export const art: Record<string, Art> = {
  "uav-engine": { preset: "universe", colors: ["#05070d", "#3b66ff", "#9cc0ff"] },
  "dsa-daily": { preset: "pensive", colors: ["#05070d", "#2f5bff", "#a8f0ff"], tweak: { rotationZ: 60 } },
  bassh: { preset: "halo", colors: ["#0a0e18", "#2a3fd0", "#c4b0ff"] },
  docspace: { preset: "nightyNight", colors: ["#0a0e18", "#2f5bff", "#e4ecff"] },
  matricare: { preset: "halo", colors: ["#1d2a6b", "#7aa7ff", "#ffc9da"], tweak: { rotationZ: -40 } },
  verdict: { preset: "mint", colors: ["#05070d", "#4c6bff", "#9ff2d8"] },
  saathi: { preset: "halo", colors: ["#0a0e18", "#3b66ff", "#ffcf8f"], tweak: { rotationZ: 130 } },
  skyline: { preset: "universe", colors: ["#05070d", "#3b8bff", "#c8e6ff"], tweak: { rotationZ: 120 } },
  echo: { preset: "cottonCandy", colors: ["#10143a", "#8f7bff", "#f5f8ff"] },
}
