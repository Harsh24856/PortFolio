"use client"

import { Canvas, useFrame, useLoader, useThree, type ThreeEvent } from "@react-three/fiber"
import { Suspense, useMemo, useRef } from "react"
import * as THREE from "three"

/* The Work section's poster ring, driven by how far the reader has scrolled
   through the pinned stage (0 to 1):
     0.00–0.14  posters drift, scattered through the space
     0.14–0.40  they fly in and take their places on a ring
     0.40–0.80  scrolling turns the ring; the poster facing you is lit
     0.80–0.96  the ring unrolls into a tilted wall that drifts sideways
   Every pose is a pure function of progress and time, so scrolling back
   plays it all in reverse. A poster that is opened leaves its place and
   flies to the front, rippling like a handkerchief on the way, and the
   rest of the ring dims behind it. */

export type Poster = { slug: string; image: string; href?: string }

const W = 1.1
const H = W * 1.25
const RING_R = 4.3
const COLS = 8

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
/* a fixed pseudo-random sequence, so the scatter is the same every visit */
const rand = (i: number, k: number) => {
  const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453
  return x - Math.floor(x)
}

/* the cloth: a travelling ripple whose strength peaks mid-flight, more at
   the free edge than at the edge being "held" */
const vert = /* glsl */ `
uniform float uWave;
uniform float uTime;
varying vec2 vUv;
void main() {
  vUv = uv;
  vec3 p = position;
  float free = 0.25 + uv.x * 0.75;
  float k = uv.x * 6.0 + (1.0 - uv.y) * 3.5;
  p.z += sin(k - uTime * 9.0) * 0.16 * uWave * free;
  p.y += sin(uv.x * 4.0 - uTime * 7.0) * 0.035 * uWave * free;
  p.x -= (1.0 - cos(uv.y * 3.1416)) * 0.05 * uWave;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`

/* the poster, with its red and blue split sideways in proportion to scroll
   speed (the smear of fast motion), rounded corners and a thin lit rim */
const frag = /* glsl */ `
uniform sampler2D map;
uniform float uShift;
uniform float uLight;
uniform float uLift;
varying vec2 vUv;
float box(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
void main() {
  vec2 p = (vUv - 0.5) * vec2(1.0, 1.25);
  float d = box(p, vec2(0.5, 0.625), 0.035);
  if (d > 0.0) discard;
  vec2 o = vec2(uShift, 0.0);
  vec3 c = vec3(texture2D(map, vUv + o).r, texture2D(map, vUv).g, texture2D(map, vUv - o).b);
  c *= uLight;
  float rim = smoothstep(-0.012, 0.0, d);
  c += vec3(0.56, 0.7, 1.0) * rim * (0.25 + 0.6 * uLift);
  gl_FragColor = vec4(c, 1.0);
}`

type Pose = { p: THREE.Vector3; q: THREE.Quaternion }

type Props = {
  posters: Poster[]
  progress: () => number
  /** the poster opened, or -1 */
  opened: () => number
  onFront: (i: number) => void
  onOpen: (i: number) => void
  onClose: () => void
}

const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2)

function Posters({ posters, progress, opened, onFront, onOpen }: Omit<Props, "onClose">) {
  const textures = useLoader(
    THREE.TextureLoader,
    posters.map((p) => p.image),
  )
  textures.forEach((t) => {
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 4
  })
  const n = posters.length
  const meshes = useRef<(THREE.Mesh | null)[]>([])
  const hover = useRef(-1)
  const state = useRef({ last: 0, vel: 0, front: -1, lift: new Float32Array(n), open: 0, openIdx: -1 })
  const { viewport } = useThree()

  const mats = useMemo(
    () =>
      textures.map(
        (map) =>
          new THREE.ShaderMaterial({
            vertexShader: vert,
            fragmentShader: frag,
            side: THREE.DoubleSide,
            uniforms: {
              map: { value: map },
              uShift: { value: 0 },
              uLight: { value: 1 },
              uLift: { value: 0 },
              uWave: { value: 0 },
              uTime: { value: 0 },
            },
          }),
      ),
    [textures],
  )

  /* fixed poses: where each poster drifts, and where it sits on the wall */
  const scatter = useMemo(
    () =>
      Array.from({ length: n }, (_, i) => ({
        p: new THREE.Vector3((rand(i, 1) - 0.5) * 13, (rand(i, 2) - 0.5) * 7, -2 - rand(i, 3) * 9),
        r: new THREE.Euler((rand(i, 4) - 0.5) * 1.4, (rand(i, 5) - 0.5) * 2.2, (rand(i, 6) - 0.5) * 1.2),
        delay: rand(i, 7) * 0.45,
      })),
    [n],
  )

  const tmp = useMemo(
    () => ({
      a: { p: new THREE.Vector3(), q: new THREE.Quaternion() } as Pose,
      b: { p: new THREE.Vector3(), q: new THREE.Quaternion() } as Pose,
      c: { p: new THREE.Vector3(), q: new THREE.Quaternion() } as Pose,
      e: new THREE.Euler(),
      tilt: new THREE.Quaternion().setFromEuler(new THREE.Euler(0.3, 0, 0.06)),
      front: new THREE.Quaternion(),
      flutter: new THREE.Quaternion(),
      at: new THREE.Vector3(),
      wall: new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.55, 0.2, -0.32)),
      v: new THREE.Vector3(),
    }),
    [],
  )

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime
    const p = progress()
    const s = state.current
    /* scroll speed, smoothed: drives the colour split */
    const raw = (p - s.last) / Math.max(dt, 1 / 240)
    s.last = p
    s.vel += (raw - s.vel) * Math.min(1, dt * 6)

    const gather = smooth(0.14, 0.4, p)
    const unroll = smooth(0.8, 0.96, p)
    const spin = -p * Math.PI * 2.4 - t * 0.04
    /* on a portrait screen the ring may run past the edges: it turns, so the
       front stays in view and the posters stay readable */
    const scale = Math.min(1, viewport.width / 7)
    /* on a portrait screen the front of the tilted ring sits low, behind the
       project index: raise the whole ring */
    const raise = viewport.width < viewport.height ? viewport.height * 0.09 : 0

    /* the opened poster: where it lands, in front of the camera (z 11) */
    const want = opened()
    if (want >= 0) s.openIdx = want
    s.open += ((want >= 0 ? 1 : 0) - s.open) * Math.min(1, dt * 1.7)
    if (want < 0 && s.open < 0.002) s.openIdx = -1
    const o = ease(Math.min(1, s.open * 1.02))
    const depth = 5 /* camera to landing plane */
    const visH = 2 * depth * Math.tan((18 * Math.PI) / 180)
    const aspect = viewport.width / viewport.height
    const narrow = aspect < 0.9
    tmp.at.set(narrow ? 0 : -visH * aspect * 0.22, narrow ? visH * 0.2 : 0, 11 - depth)
    const landScale = ((narrow ? 0.34 : 0.62) * visH) / H
    tmp.flutter.setFromEuler(tmp.e.set(0, Math.sin(o * Math.PI) * -0.9, Math.sin(o * Math.PI) * 0.35))
    tmp.front.identity().multiply(tmp.flutter)

    let best = -1
    let bestZ = -Infinity

    for (let i = 0; i < n; i++) {
      const m = meshes.current[i]
      if (!m) continue
      const sc = scatter[i]
      const { a, b, c, e } = tmp

      /* scattered, bobbing slowly */
      a.p.copy(sc.p).add(tmp.v.set(Math.sin(t * 0.3 + i) * 0.25, Math.cos(t * 0.25 + i * 1.7) * 0.2, 0))
      e.set(sc.r.x + Math.sin(t * 0.2 + i) * 0.1, sc.r.y + t * 0.05, sc.r.z)
      a.q.setFromEuler(e)

      /* on the ring, facing out */
      const ang = (i / n) * Math.PI * 2 + spin
      b.p.set(Math.sin(ang) * RING_R, 0, Math.cos(ang) * RING_R).applyQuaternion(tmp.tilt)
      b.q.setFromEuler(e.set(0, ang, 0)).premultiply(tmp.tilt)

      /* on the wall: a tilted grid drifting sideways, wrapping round */
      const col = i % COLS
      const row = Math.floor(i / COLS)
      const span = COLS * (W + 0.18)
      let x = col * (W + 0.18) + t * 0.25 + p * 6
      x = (((x % span) + span) % span) - span / 2
      c.p.set(x, (row - 1) * (H + 0.18), 0).applyQuaternion(tmp.wall)
      c.q.copy(tmp.wall)

      /* each poster leaves the scatter on its own beat */
      const g = smooth(sc.delay, sc.delay + 0.55, gather * 1.45)
      m.position.lerpVectors(a.p, b.p, g)
      m.quaternion.slerpQuaternions(a.q, b.q, g)
      if (unroll > 0) {
        m.position.lerp(c.p, unroll)
        m.quaternion.slerp(c.q, unroll)
      }
      m.position.y += raise

      /* the hovered poster lifts toward you */
      const target = hover.current === i && s.openIdx < 0 ? 1 : 0
      s.lift[i] += (target - s.lift[i]) * Math.min(1, dt * 8)
      m.translateZ(s.lift[i] * 0.5)
      m.scale.setScalar(scale * (1 + s.lift[i] * 0.06))

      const isOpen = i === s.openIdx
      const mat = m.material as THREE.ShaderMaterial
      if (isOpen) {
        m.position.lerp(tmp.at, o)
        m.quaternion.slerp(tmp.front, o)
        m.scale.setScalar(THREE.MathUtils.lerp(m.scale.x, landScale, o))
        m.renderOrder = 10
      } else m.renderOrder = 0
      mat.depthTest = !(isOpen && o > 0.02)
      mat.uniforms.uWave.value = isOpen ? Math.sin(Math.min(1, s.open) * Math.PI) * 1.2 + 0.08 * o : 0
      mat.uniforms.uTime.value = t

      const onRing = g * (1 - unroll)
      const facing = onRing * Math.max(0, Math.cos(ang))
      if (onRing > 0.5 && b.p.z > bestZ) {
        bestZ = b.p.z
        best = i
      }
      const u = (m.material as THREE.ShaderMaterial).uniforms
      u.uShift.value = Math.min(0.03, Math.abs(s.vel) * 0.012)
      const dim = s.openIdx >= 0 && !isOpen ? 1 - 0.7 * o : 1
      u.uLight.value = isOpen ? THREE.MathUtils.lerp(0.9, 1.08, o) : (0.55 + 0.3 * (1 - onRing) + 0.45 * facing + 0.25 * s.lift[i]) * dim
      u.uLift.value = isOpen ? 0.6 * o + s.lift[i] : (s.lift[i] + facing * 0.4) * dim
    }

    const front = p > 0.36 && p < 0.84 ? best : -1
    if (front !== s.front) {
      s.front = front
      onFront(front)
    }
  })

  const over = (i: number) => (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    hover.current = i
    document.body.style.cursor = "pointer"
  }
  const out = (i: number) => () => {
    if (hover.current === i) hover.current = -1
    document.body.style.cursor = ""
  }

  return (
    <>
      {posters.map((poster, i) => (
        <mesh
          key={i}
          ref={(m) => {
            meshes.current[i] = m
          }}
          material={mats[i]}
          onPointerOver={over(i)}
          onPointerOut={out(i)}
          onClick={(e) => {
            e.stopPropagation()
            if (opened() < 0) onOpen(i)
          }}
        >
          <planeGeometry args={[W, H, 24, 30]} />
        </mesh>
      ))}
    </>
  )
}

/* `active` false keeps the ring mounted and its textures on the GPU, but
   draws only on demand: the stage is built before the reader reaches it */
export default function PosterRing({ active, onClose, ...props }: Props & { active: boolean }) {
  return (
    <Canvas
      aria-hidden="true"
      frameloop={active ? "always" : "demand"}
      onPointerMissed={() => props.opened() >= 0 && onClose()}
      dpr={[1, 1.75]}
      camera={{ position: [0, 0, 11], fov: 36 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      style={{ position: "absolute", inset: 0 }}
    >
      <Suspense fallback={null}>
        <Posters {...props} />
      </Suspense>
    </Canvas>
  )
}
