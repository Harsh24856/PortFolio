"use client"

import { Canvas, useFrame } from "@react-three/fiber"
import { useMemo, useRef } from "react"
import * as THREE from "three"
import { MeshSurfaceSampler } from "three/examples/jsm/math/MeshSurfaceSampler.js"
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js"
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js"

export type Shape = "zero" | "keycap" | "globe" | "envelope" | "mark"

const COUNT = 24000

/* merging needs matching attributes; the sampler only needs positions */
const bare = (g: THREE.BufferGeometry) => {
  const n = g.index ? g.toNonIndexed() : g
  return new THREE.BufferGeometry().setAttribute("position", n.getAttribute("position"))
}
const merge = (gs: THREE.BufferGeometry[]) => mergeGeometries(gs.map(bare))

/* a thin rod from a to b, in the xy plane */
const bar = (a: number[], b: number[]) => {
  const from = new THREE.Vector3(a[0], a[1], 0)
  const to = new THREE.Vector3(b[0], b[1], 0)
  const g = new THREE.CylinderGeometry(0.07, 0.07, from.distanceTo(to), 10, 1)
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize()))
  return g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0)
}

/* Each shape is a mesh whose surface is sampled into COUNT points, so any
   two shapes can be morphed point for point. */
function shapeGeometry(shape: Shape): THREE.BufferGeometry {
  switch (shape) {
    case "zero":
      return new THREE.TorusGeometry(1.5, 0.42, 48, 160).scale(0.82, 1.08, 1)
    case "keycap": {
      const g = new RoundedBoxGeometry(2.3, 1.5, 2.3, 6, 0.3)
      /* a keycap tapers toward a smaller, dished top */
      const p = g.attributes.position as THREE.BufferAttribute
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i)
        const y = p.getY(i)
        const z = p.getZ(i)
        const k = 1 - ((y + 0.75) / 1.5) * 0.3
        const dish = y > 0.6 ? 0.18 * (1 - (x * x + z * z) / 1.4) : 0
        p.setXYZ(i, x * k, y - dish, z * k)
      }
      return g.rotateY(0.7).rotateX(0.42)
    }
    case "globe": {
      const s = new THREE.SphereGeometry(1.7, 64, 48)
      const ring = new THREE.TorusGeometry(2.4, 0.03, 8, 200)
        .rotateX(1.3)
        .rotateY(0.3)
      return merge([s, ring])
    }
    case "envelope": {
      /* drawn as its edges and the fold of the flap */
      const [w, h] = [1.8, 1.15]
      const c = [
        [-w, h],
        [w, h],
        [w, -h],
        [-w, -h],
      ]
      const edges = [0, 1, 2, 3].map((i) => bar(c[i], c[(i + 1) % 4]))
      const flap = [bar(c[0], [0, -0.1]), bar([0, -0.1], c[1]), bar(c[3], [-0.5, -0.05]), bar(c[2], [0.5, -0.05])]
      return merge([...edges, ...flap]).rotateY(-0.35).rotateX(0.15)
    }
    case "mark": {
      /* the H of the mark, as three bars */
      const a = new THREE.BoxGeometry(0.55, 3, 0.55).translate(-0.95, 0, 0)
      const b = new THREE.BoxGeometry(0.55, 3, 0.55).translate(0.95, 0, 0)
      const c = new THREE.BoxGeometry(1.4, 0.5, 0.5)
      return merge([a, b, c]).rotateY(-0.4)
    }
  }
}

function sample(shape: Shape): Float32Array {
  const geo = shapeGeometry(shape)
  const mesh = new THREE.Mesh(geo.index ? geo.toNonIndexed() : geo)
  const sampler = new MeshSurfaceSampler(mesh).build()
  const out = new Float32Array(COUNT * 3)
  const v = new THREE.Vector3()
  for (let i = 0; i < COUNT; i++) {
    sampler.sample(v)
    out.set([v.x, v.y, v.z], i * 3)
  }
  return out
}

const vert = /* glsl */ `
  attribute float aSeed;
  uniform float uTime;
  uniform float uSize;
  varying float vGlow;
  void main() {
    vec3 p = position;
    p += 0.025 * vec3(sin(uTime * 1.3 + aSeed * 40.0), cos(uTime * 1.1 + aSeed * 31.0), sin(uTime * 0.9 + aSeed * 23.0));
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * (0.6 + aSeed * 0.8) / -mv.z;
    vGlow = smoothstep(-9.0, -5.0, mv.z);
  }
`
const frag = /* glsl */ `
  varying float vGlow;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    vec3 c = mix(vec3(0.33, 0.48, 1.0), vec3(0.96, 0.97, 1.0), vGlow);
    gl_FragColor = vec4(c, (1.0 - d * 2.0) * (0.22 + 0.5 * vGlow));
  }
`

/* sampled shapes, shared across mounts: the same shape always samples to
   a usable cloud, so one cache is enough */
const targets = new Map<Shape, Float32Array>()

function makeCloud() {
  const g = new THREE.BufferGeometry()
  const start = new Float32Array(COUNT * 3)
  for (let i = 0; i < start.length; i++) start[i] = (Math.random() - 0.5) * 12
  g.setAttribute("position", new THREE.BufferAttribute(start, 3))
  const seed = new Float32Array(COUNT)
  for (let i = 0; i < COUNT; i++) seed[i] = Math.random()
  g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1))
  const m = new THREE.ShaderMaterial({
    vertexShader: vert,
    fragmentShader: frag,
    uniforms: {
      uTime: { value: 0 },
      uSize: { value: 17 * Math.min(2, window.devicePixelRatio) },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
  return { geo: g, mat: m }
}

function Cloud({ shape }: { shape: () => Shape }) {
  const group = useRef<THREE.Group>(null)
  const pts = useRef<THREE.Points>(null)
  const { geo, mat } = useMemo(() => makeCloud(), [])

  useFrame(({ clock, pointer, viewport }, dt) => {
    /* fill the stage, but stay inside a narrow (portrait) one */
    group.current?.scale.setScalar(Math.min(1, viewport.width / 4.4))
    const want = shape()
    let to = targets.get(want)
    if (!to) {
      to = sample(want)
      targets.set(want, to)
    }
    const pt = pts.current
    if (!pt) return
    const pos = pt.geometry.attributes.position as THREE.BufferAttribute
    const a = pos.array as Float32Array
    const seed = (pt.geometry.attributes.aSeed as THREE.BufferAttribute)
      .array as Float32Array
    const k = Math.min(1, dt * 3.2)
    for (let i = 0; i < COUNT; i++) {
      /* each point moves at its own pace, so a morph reads as a swarm */
      const r = k * (0.45 + seed[i] * 0.9)
      const j = i * 3
      a[j] += (to[j] - a[j]) * r
      a[j + 1] += (to[j + 1] - a[j + 1]) * r
      a[j + 2] += (to[j + 2] - a[j + 2]) * r
    }
    pos.needsUpdate = true
    ;(pt.material as THREE.ShaderMaterial).uniforms.uTime.value =
      clock.elapsedTime
    const g = group.current
    if (g) {
      g.rotation.y += dt * (0.18 + pointer.x * 0.3)
      g.rotation.x += (pointer.y * -0.3 - g.rotation.x) * Math.min(1, dt * 2)
    }
  })

  return (
    <group ref={group}>
      <points ref={pts} geometry={geo} material={mat} />
    </group>
  )
}

/* The footer's point cloud. It morphs to whatever shape() returns. */
export default function ParticleForm({ shape }: { shape: () => Shape }) {
  return (
    <Canvas
      camera={{ position: [0, 0, 6.2], fov: 40 }}
      dpr={[1, 1.75]}
      gl={{ alpha: true, antialias: false }}
    >
      <Cloud shape={shape} />
    </Canvas>
  )
}
