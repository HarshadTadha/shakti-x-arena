import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ContactShadows, Float, Sparkles } from '@react-three/drei'
import { Suspense, useRef, type MutableRefObject } from 'react'
import * as THREE from 'three'
import { Crystal, Pedals, RacingWheel, Studio, useMaterials } from './parts'

export interface SceneProps {
  lowPower?: boolean
  active?: boolean
  /** 0..1 scroll progress for scroll-driven scenes */
  progress?: MutableRefObject<number>
}

function Frame({ children, lowPower, active = true, camera }: { children: React.ReactNode; lowPower?: boolean; active?: boolean; camera: { position: [number, number, number]; fov: number } }) {
  return (
    <Canvas
      shadows={false}
      dpr={[1, lowPower ? 1.25 : 1.5]}
      frameloop={active ? 'always' : 'never'}
      camera={camera}
      gl={{ antialias: !lowPower, alpha: true, powerPreference: 'high-performance' }}
      style={{ background: 'transparent' }}
    >
      <Suspense fallback={null}>{children}</Suspense>
    </Canvas>
  )
}

/* ───────────── Hero: steering wheel that follows the mouse ───────────── */

function MouseWheel({ lowPower }: { lowPower: boolean }) {
  const mats = useMaterials()
  const g = useRef<THREE.Group>(null)
  useFrame((state, dt) => {
    if (!g.current) return
    const t = state.clock.elapsedTime
    const steer = -state.pointer.x * 0.9 + Math.sin(t * 0.45) * 0.25
    g.current.rotation.z = THREE.MathUtils.damp(g.current.rotation.z, steer, 3, dt)
    g.current.rotation.y = THREE.MathUtils.damp(g.current.rotation.y, state.pointer.x * 0.45, 3, dt)
    g.current.rotation.x = THREE.MathUtils.damp(g.current.rotation.x, -state.pointer.y * 0.3 + 0.08, 3, dt)
  })
  return (
    <group ref={g}>
      <RacingWheel mats={mats} lowPower={lowPower} />
    </group>
  )
}

export function HeroScene({ lowPower = false, active = true }: SceneProps) {
  return (
    <Frame lowPower={lowPower} active={active} camera={{ position: [0, 0.15, 5.6], fov: 38 }}>
      <Studio lowPower={lowPower} />
      <Float speed={1.3} rotationIntensity={0.12} floatIntensity={0.5}>
        <MouseWheel lowPower={lowPower} />
      </Float>
      <Sparkles count={lowPower ? 16 : 40} scale={[7, 5, 3]} size={2.2} speed={0.35} color="#7fe9ff" />
      <ContactShadows position={[0, -2.05, 0]} opacity={0.5} scale={8} blur={2.6} far={3} resolution={256} frames={1} color="#00b8ff" />
    </Frame>
  )
}

/* ───────────── Racing rig: wheel + pedals, driven by scroll ───────────── */

function Rig({ progress, lowPower }: { progress?: MutableRefObject<number>; lowPower: boolean }) {
  const mats = useMaterials()
  const wheel = useRef<THREE.Group>(null)
  const rig = useRef<THREE.Group>(null)
  const { camera } = useThree()
  const camTarget = useRef(new THREE.Vector3())

  useFrame((state, dt) => {
    const p = progress?.current ?? (Math.sin(state.clock.elapsedTime * 0.25) + 1) / 2
    // Steering animation: a left-right "S" bend as you scroll
    if (wheel.current) wheel.current.rotation.z = THREE.MathUtils.damp(wheel.current.rotation.z, Math.sin(p * Math.PI * 3) * 1.4, 4, dt)
    // Rig turns to show its profile then faces you again
    if (rig.current) rig.current.rotation.y = THREE.MathUtils.damp(rig.current.rotation.y, -0.6 + p * 1.2 + state.pointer.x * 0.15, 3, dt)
    // Camera: start close on wheel → pull back and down to reveal the pedals
    const pos = new THREE.Vector3(0, THREE.MathUtils.lerp(0.9, 0.2, p), THREE.MathUtils.lerp(6.4, 8.4, p))
    camera.position.lerp(pos, 1 - Math.exp(-dt * 3))
    camTarget.current.lerp(new THREE.Vector3(0, THREE.MathUtils.lerp(0.75, -0.3, p), 0), 1 - Math.exp(-dt * 3))
    camera.lookAt(camTarget.current)
  })

  return (
    <group ref={rig}>
      <group position={[0, 0.9, 0]} rotation={[-0.18, 0, 0]}>
        <group ref={wheel}>
          <RacingWheel mats={mats} lowPower={lowPower} />
        </group>
      </group>
      <group position={[0, -1.85, 1.2]} scale={1.15}>
        <Pedals mats={mats} />
      </group>
    </group>
  )
}

export function RigScene({ lowPower = false, active = true, progress }: SceneProps) {
  return (
    <Frame lowPower={lowPower} active={active} camera={{ position: [0, 0.9, 5.2], fov: 40 }}>
      <Studio lowPower={lowPower} />
      <Rig progress={progress} lowPower={lowPower} />
      <Sparkles count={lowPower ? 12 : 30} scale={[8, 6, 4]} size={2} speed={0.3} color="#7fe9ff" />
      <ContactShadows position={[0, -1.95, 0]} opacity={0.6} scale={10} blur={2.4} far={4} resolution={256} frames={1} color="#0094ff" />
    </Frame>
  )
}

/* ───────────── Page heroes: the brand crystal ───────────── */

function MouseTilt({ children }: { children: React.ReactNode }) {
  const g = useRef<THREE.Group>(null)
  useFrame((state, dt) => {
    if (!g.current) return
    g.current.rotation.x = THREE.MathUtils.damp(g.current.rotation.x, -state.pointer.y * 0.35, 3, dt)
    g.current.rotation.z = THREE.MathUtils.damp(g.current.rotation.z, -state.pointer.x * 0.25, 3, dt)
  })
  return <group ref={g}>{children}</group>
}

export function CrystalScene({ lowPower = false, active = true }: SceneProps) {
  return (
    <Frame lowPower={lowPower} active={active} camera={{ position: [0, 0, 5], fov: 40 }}>
      <Studio lowPower />
      <MouseTilt>
        <Float speed={1.6} floatIntensity={0.8} rotationIntensity={0.3}>
          <Crystal scale={1.15} />
        </Float>
        {[0, 1, 2, 3, 4].map((i) => {
          const a = (i / 5) * Math.PI * 2
          return (
            <Float key={i} speed={2 + i * 0.3} floatIntensity={1.5}>
              <group position={[Math.cos(a) * 2.1, Math.sin(a) * 1.3, -0.8 + (i % 2) * 0.6]}>
                <Crystal scale={0.16 + (i % 3) * 0.05} spin={i % 2 ? 1 : -1} />
              </group>
            </Float>
          )
        })}
      </MouseTilt>
      <Sparkles count={lowPower ? 30 : 80} scale={[6, 4, 3]} size={2.4} speed={0.4} color="#9ff0ff" />
    </Frame>
  )
}
