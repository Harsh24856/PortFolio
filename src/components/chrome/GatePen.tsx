"use client"

import { Canvas, useFrame, useThree } from "@react-three/fiber"
import { useMemo, useRef } from "react"
import * as THREE from "three"
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js"

/* The pen you draw the zero with: a white fountain pen, built from turned
   profiles. It is modelled standing on its nib, tip at the origin and the
   body up +y, so placing the group at the pointer puts the nib on it. */

export type PenAim = { x: number; y: number; down: boolean; on: boolean }

const LEN = 5.6 /* nib tip to cap end, in model units */

/* a turned part: [radius, y] pairs, bottom to top */
const lathe = (pts: [number, number][], seg = 48) =>
  new THREE.LatheGeometry(
    pts.map(([r, y]) => new THREE.Vector2(r, y)),
    seg,
  )

function makePen() {
  const white = new THREE.MeshPhysicalMaterial({
    color: "#f4f6fa",
    roughness: 0.32,
    clearcoat: 1,
    clearcoatRoughness: 0.12,
  })
  const satin = new THREE.MeshPhysicalMaterial({ color: "#e6e9ef", roughness: 0.55, clearcoat: 0.4 })
  const steel = new THREE.MeshStandardMaterial({ color: "#d9dde4", metalness: 1, roughness: 0.18 })
  const ink = new THREE.MeshPhysicalMaterial({ color: "#0b1426", roughness: 0.1, clearcoat: 1 })
  const g = new THREE.Group()
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material) => {
    const m = new THREE.Mesh(geo, mat)
    g.add(m)
    return m
  }

  /* nib: a steel cone flattened into a blade, with a breather hole */
  const nib = new THREE.ConeGeometry(0.15, 0.62, 32, 1, true).rotateX(Math.PI).translate(0, 0.31, 0).scale(1, 1, 0.38)
  add(nib, steel)
  add(new THREE.CircleGeometry(0.025, 16).translate(0, 0.42, 0.06), ink)

  /* grip: tapers in from a flared lip by the nib, then out to the barrel */
  add(
    lathe([
      [0.1, 0.5],
      [0.17, 0.56],
      [0.175, 0.66],
      [0.135, 0.78],
      [0.15, 1.2],
      [0.2, 1.62],
      [0.205, 1.66],
    ]),
    satin,
  )
  /* the grey band where the grip meets the barrel */
  add(
    lathe([
      [0.205, 1.66],
      [0.215, 1.68],
      [0.215, 1.76],
      [0.21, 1.78],
    ]),
    steel,
  )
  /* barrel, faintly tapered, closing in a dome under the cap */
  add(
    lathe([
      [0.21, 1.78],
      [0.225, 2.6],
      [0.232, 3.6],
      [0.232, 3.66],
    ]),
    white,
  )
  /* the ink window: a dark slot set into the barrel's face */
  const win = new THREE.CapsuleGeometry(0.05, 0.28, 6, 16).scale(1, 1, 0.35).translate(0, 2.35, 0.218)
  add(win, ink)

  /* the cap, posted on the back, slightly wider, with a rounded end */
  add(
    lathe([
      [0.22, 3.4],
      [0.245, 3.48],
      [0.25, 4.9],
      [0.24, 5.3],
      [0.18, 5.5],
      [0.0, LEN],
    ]),
    white,
  )
  /* the wire clip: a long chrome loop down the cap's face */
  const clip = new THREE.CatmullRomCurve3(
    [
      [0, 5.38, 0.22],
      [0.07, 5.3, 0.34],
      [0.08, 4.2, 0.36],
      [0.06, 3.8, 0.3],
      [0, 3.7, 0.28],
      [-0.06, 3.8, 0.3],
      [-0.08, 4.2, 0.36],
      [-0.07, 5.3, 0.34],
      [0, 5.38, 0.22],
    ].map(([x, y, z]) => new THREE.Vector3(x, y, z)),
  )
  add(new THREE.TubeGeometry(clip, 160, 0.022, 10, false), steel)
  return g
}

function Pen({ aim }: { aim: () => PenAim }) {
  const root = useRef<THREE.Group>(null)
  const { size, viewport } = useThree()
  const pen = useMemo(() => makePen(), [])
  const st = useRef({ x: 0, y: 0, vx: 0, show: 0, press: 0, ready: false })

  useFrame((_, dt) => {
    const g = root.current
    if (!g) return
    const a = aim()
    const s = st.current
    /* pixels to world units on the z = 0 plane */
    const tx = (a.x / size.width - 0.5) * viewport.width
    const ty = (0.5 - a.y / size.height) * viewport.height
    if (!s.ready) {
      s.x = tx
      s.y = ty
      s.ready = a.on
    }
    const k = Math.min(1, dt * 22)
    const px = s.x
    s.x += (tx - s.x) * k
    s.y += (ty - s.y) * k
    s.vx += ((s.x - px) / Math.max(dt, 1 / 240) - s.vx) * Math.min(1, dt * 8)
    s.show += ((a.on ? 1 : 0) - s.show) * Math.min(1, dt * 8)
    s.press += ((a.down ? 1 : 0) - s.press) * Math.min(1, dt * 10)

    g.position.set(s.x, s.y, 0)
    /* held like a pen: leaning back to the upper right, the top tipped
       toward you; it leans into the stroke and stands up a little when
       pressed */
    g.rotation.set(0.5 - s.press * 0.12, -0.35, -0.62 - THREE.MathUtils.clamp(s.vx * 0.012, -0.3, 0.3) + s.press * 0.08)
    /* hand-sized, but on a narrow screen kept to the width */
    const scale = (Math.min(viewport.height * 0.72, viewport.width * 1.05) / LEN) * (0.85 + 0.15 * s.show)
    g.scale.setScalar(scale)
    g.visible = s.show > 0.02
  })

  return (
    <group ref={root}>
      <primitive object={pen} />
    </group>
  )
}

export default function GatePen({ aim }: { aim: () => PenAim }) {
  return (
    <Canvas
      aria-hidden="true"
      dpr={[1, 1.75]}
      camera={{ position: [0, 0, 12], fov: 32 }}
      gl={{ antialias: true, alpha: true }}
      style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 3 }}
      onCreated={({ gl, scene }) => {
        /* a studio room for the white lacquer and the chrome to reflect */
        const pm = new THREE.PMREMGenerator(gl)
        scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture
        pm.dispose()
      }}
    >
      <ambientLight intensity={0.35} />
      <directionalLight position={[-4, 6, 8]} intensity={2.2} />
      <directionalLight position={[5, -2, -4]} intensity={1.2} color="#8fb4ff" />
      <Pen aim={aim} />
    </Canvas>
  )
}
