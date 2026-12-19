"use client"

import { Canvas, useFrame } from "@react-three/fiber"
import { useMemo, useRef } from "react"
import * as THREE from "three"
import { MeshSurfaceSampler } from "three/examples/jsm/math/MeshSurfaceSampler.js"
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js"

const COUNT = 24000

/* A keyboard key drawn in points: a rounded cap that tapers toward a
   smaller top with a shallow dish, like the keys on the board above. */
function keycap(): Float32Array {
  const g = new RoundedBoxGeometry(2.6, 1.6, 2.6, 6, 0.32)
  const p = g.attributes.position as THREE.BufferAttribute
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i)
    const y = p.getY(i)
    const z = p.getZ(i)
    const k = 1 - ((y + 0.8) / 1.6) * 0.28
    const dish = y > 0.65 ? 0.2 * (1 - (x * x + z * z) / 1.8) : 0
    p.setXYZ(i, x * k, y - dish, z * k)
  }
  const sampler = new MeshSurfaceSampler(new THREE.Mesh(g.toNonIndexed())).build()
  const out = new Float32Array(COUNT * 3)
  const v = new THREE.Vector3()
  for (let i = 0; i < COUNT; i++) {
    sampler.sample(v)
    out.set([v.x, v.y, v.z], i * 3)
  }
  return out
}

/* The pointer bends the key where it is. Around it, points are pushed
   outward and toward you, and a ripple runs out from it, all in view
   space so the dent follows the cursor whichever side is turned to you. */
const vert = /* glsl */ `
  attribute float aSeed;
  uniform float uTime;
  uniform float uSize;
  uniform vec2 uMouse;
  uniform float uHover;
  uniform float uScale;
  varying float vGlow;
  void main() {
    vec3 p = position;
    p += 0.02 * vec3(sin(uTime * 1.3 + aSeed * 40.0), cos(uTime * 1.1 + aSeed * 31.0), sin(uTime * 0.9 + aSeed * 23.0));
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vec2 dm = mv.xy - uMouse;
    /* the dent is sized to the key, which shrinks on narrow screens */
    float d = length(dm) / uScale;
    float f = exp(-d * d * 3.2) * uHover;
    vec2 dir = dm / max(d, 0.001);
    mv.xy += dir * f * (0.45 + 0.3 * aSeed) * uScale;
    mv.z += f * 0.8 * uScale;
    mv.xyz += 0.09 * uScale * uHover * sin(d * 6.0 - uTime * 5.0 + aSeed) * exp(-d * 0.9) * vec3(dir, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * (0.6 + aSeed * 0.8) / -mv.z;
    vGlow = smoothstep(-8.0, -4.6, mv.z) + f * 0.8;
  }
`
const frag = /* glsl */ `
  varying float vGlow;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    vec3 c = mix(vec3(0.33, 0.48, 1.0), vec3(0.96, 0.97, 1.0), min(vGlow, 1.0));
    gl_FragColor = vec4(c, (1.0 - d * 2.0) * (0.22 + 0.5 * min(vGlow, 1.2)));
  }
`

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
      uMouse: { value: new THREE.Vector2() },
      uHover: { value: 0 },
      uScale: { value: 1 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
  return { geo: g, mat: m, to: keycap() }
}

/** the pointer over the cloud's box, -1 to 1 each way, and whether it is in */
export type Aim = { x: number; y: number; in: boolean }

function Cloud({ aim }: { aim: () => Aim }) {
  const group = useRef<THREE.Group>(null)
  const pts = useRef<THREE.Points>(null)
  const cloud = useMemo(() => makeCloud(), [])
  const settled = useRef(false)

  useFrame(({ clock, viewport }, dt) => {
    const pointer = aim()
    const pt = pts.current
    const g = group.current
    if (!pt || !g) return
    /* fill the stage, but stay inside a narrow (portrait) one */
    g.scale.setScalar(Math.min(1, viewport.width / 4.4))

    /* the points swarm in from scattered and settle on the key */
    if (!settled.current) {
      const a = (pt.geometry.attributes.position as THREE.BufferAttribute).array as Float32Array
      const seed = (pt.geometry.attributes.aSeed as THREE.BufferAttribute).array as Float32Array
      const to = cloud.to
      const k = Math.min(1, dt * 3.2)
      let far = 0
      for (let i = 0; i < COUNT; i++) {
        const r = k * (0.45 + seed[i] * 0.9)
        for (let j = i * 3; j < i * 3 + 3; j++) {
          const step = (to[j] - a[j]) * r
          a[j] += step
          far = Math.max(far, Math.abs(step))
        }
      }
      pt.geometry.attributes.position.needsUpdate = true
      if (far < 1e-4) settled.current = true
    }

    const u = (pt.material as THREE.ShaderMaterial).uniforms
    u.uTime.value = clock.elapsedTime
    u.uScale.value = g.scale.x
    /* the dent follows the cursor with a little lag, and eases in and out */
    const mx = (pointer.x * viewport.width) / 2
    const my = (pointer.y * viewport.height) / 2
    const m = u.uMouse.value as THREE.Vector2
    m.x += (mx - m.x) * Math.min(1, dt * 10)
    m.y += (my - m.y) * Math.min(1, dt * 10)
    u.uHover.value += ((pointer.in ? 1 : 0) - u.uHover.value) * Math.min(1, dt * 4)

    /* it turns slowly on its own, slower while you hold it */
    g.rotation.y += dt * 0.22 * (1 - 0.7 * u.uHover.value)
    g.rotation.x += (0.45 + pointer.y * -0.25 - g.rotation.x) * Math.min(1, dt * 2)
  })

  return (
    <group ref={group}>
      <points ref={pts} geometry={cloud.geo} material={cloud.mat} />
    </group>
  )
}

/* The footer's point cloud: one keyboard key that bends under the cursor. */
export default function ParticleForm({ aim }: { aim: () => Aim }) {
  return (
    <Canvas camera={{ position: [0, 0, 6.2], fov: 40 }} dpr={[1, 1.75]} gl={{ alpha: true, antialias: false }}>
      <Cloud aim={aim} />
    </Canvas>
  )
}
