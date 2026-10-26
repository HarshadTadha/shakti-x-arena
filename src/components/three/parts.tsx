import { Environment, Lightformer, RoundedBox, useTexture } from '@react-three/drei'
import { forwardRef, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { brand } from '../../config/media'

/**
 * Original 3D models built from primitives (no external model files, no third-party logos).
 * The racing wheel follows the classic G29-class layout — round leather rim, brushed metal
 * spokes, button pads, rev lights, paddle shifters and a three-pedal set — with the
 * SHAKTI X ARENA emblem on the hub.
 */

export function useMaterials() {
  return useMemo(() => {
    const leather = new THREE.MeshPhysicalMaterial({ color: '#121216', roughness: 0.78, metalness: 0, sheen: 1, sheenColor: new THREE.Color('#33374a'), sheenRoughness: 0.55 })
    const grip = new THREE.MeshPhysicalMaterial({ color: '#08080b', roughness: 0.92 })
    const stitch = new THREE.MeshStandardMaterial({ color: '#9aa6b8', roughness: 0.6 })
    const alu = new THREE.MeshPhysicalMaterial({ color: '#cfd5e2', roughness: 0.22, metalness: 1, clearcoat: 0.5, clearcoatRoughness: 0.2 })
    const darkAlu = new THREE.MeshPhysicalMaterial({ color: '#5d6578', roughness: 0.3, metalness: 1 })
    const plastic = new THREE.MeshPhysicalMaterial({ color: '#141419', roughness: 0.45, metalness: 0.15, clearcoat: 0.6, clearcoatRoughness: 0.25 })
    const matte = new THREE.MeshStandardMaterial({ color: '#0d0d12', roughness: 0.7, metalness: 0.1 })
    const rubber = new THREE.MeshStandardMaterial({ color: '#1b1d24', roughness: 0.95 })
    const cyan = new THREE.MeshStandardMaterial({ color: '#00E5FF', emissive: '#00E5FF', emissiveIntensity: 2.4, toneMapped: false })
    const blue = new THREE.MeshStandardMaterial({ color: '#2B6BFF', emissive: '#2B6BFF', emissiveIntensity: 2.2, toneMapped: false })
    const red = new THREE.MeshStandardMaterial({ color: '#ff3b3b', emissive: '#ff2a2a', emissiveIntensity: 2, toneMapped: false })
    return { leather, grip, stitch, alu, darkAlu, plastic, matte, rubber, cyan, blue, red }
  }, [])
}

type Mats = ReturnType<typeof useMaterials>

/** Hand-stitching around the rim, as one instanced mesh. */
function Stitching({ radius, count, mat }: { radius: number; count: number; mat: THREE.Material }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    const m = ref.current
    if (!m) return
    const o = new THREE.Object3D()
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2
      o.position.set(Math.cos(a) * radius, Math.sin(a) * radius, 0.128)
      o.rotation.set(0, 0, a + Math.PI / 4)
      o.updateMatrix()
      m.setMatrixAt(i, o.matrix)
    }
    m.instanceMatrix.needsUpdate = true
  }, [radius, count])
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]} material={mat}>
      <boxGeometry args={[0.035, 0.012, 0.012]} />
    </instancedMesh>
  )
}

function Emblem() {
  const tex = useTexture(brand.emblemSmall)
  tex.colorSpace = THREE.SRGBColorSpace
  return (
    <mesh position={[0, 0.02, 0.235]}>
      <planeGeometry args={[0.46, 0.475]} />
      <meshStandardMaterial map={tex} transparent toneMapped={false} emissive="#ffffff" emissiveMap={tex} emissiveIntensity={0.55} />
    </mesh>
  )
}

export const RacingWheel = forwardRef<THREE.Group, { mats: Mats; lowPower?: boolean; leds?: boolean }>(function RacingWheel(
  { mats, lowPower = false, leds = true },
  ref,
) {
  const ledRefs = useRef<THREE.Mesh[]>([])
  const seg = lowPower ? 56 : 112
  const ledCount = 10

  useFrame((state) => {
    if (!leds) return
    const t = state.clock.elapsedTime
    const lit = Math.floor(((Math.sin(t * 1.7) + 1) / 2) * (ledCount + 1))
    ledRefs.current.forEach((m, i) => {
      if (m) (m.material as THREE.MeshStandardMaterial).emissiveIntensity = i < lit ? 3 : 0.12
    })
  })

  const ledColors = useMemo(
    () => Array.from({ length: ledCount }, (_, i) => new THREE.Color(i < 4 ? '#00E5FF' : i < 7 ? '#2B6BFF' : i < 9 ? '#A855F7' : '#ff3b3b')),
    [],
  )

  return (
    <group ref={ref}>
      {/* Rim */}
      <mesh material={mats.leather} castShadow>
        <torusGeometry args={[1.45, 0.13, 36, seg]} />
      </mesh>
      {/* Thumb-rest grips at 9 & 3 o'clock */}
      {[-1, 1].map((s) => (
        <mesh key={s} material={mats.grip} rotation={[0, 0, s > 0 ? -Math.PI / 6 : Math.PI - Math.PI / 6]} castShadow>
          <torusGeometry args={[1.45, 0.142, 24, 40, Math.PI / 3]} />
        </mesh>
      ))}
      {!lowPower && <Stitching radius={1.45} count={180} mat={mats.stitch} />}
      {/* 12 o'clock marker */}
      <mesh material={mats.cyan} position={[0, 1.45, 0]}>
        <boxGeometry args={[0.07, 0.3, 0.29]} />
      </mesh>

      {/* Brushed-metal spokes */}
      <RoundedBox args={[1.12, 0.36, 0.07]} radius={0.03} position={[-0.86, -0.02, 0.05]} material={mats.alu} castShadow />
      <RoundedBox args={[1.12, 0.36, 0.07]} radius={0.03} position={[0.86, -0.02, 0.05]} material={mats.alu} castShadow />
      <RoundedBox args={[0.34, 1.05, 0.07]} radius={0.03} position={[0, -0.9, 0.05]} material={mats.alu} castShadow />

      {/* Button pads on the spokes */}
      <RoundedBox args={[0.62, 0.62, 0.1]} radius={0.06} position={[-0.72, 0.02, 0.12]} material={mats.plastic} />
      <RoundedBox args={[0.62, 0.62, 0.1]} radius={0.06} position={[0.72, 0.02, 0.12]} material={mats.plastic} />
      {/* Left: D-pad */}
      <group position={[-0.72, 0.1, 0.18]}>
        <RoundedBox args={[0.24, 0.075, 0.04]} radius={0.015} material={mats.matte} />
        <RoundedBox args={[0.075, 0.24, 0.04]} radius={0.015} material={mats.matte} />
        <mesh position={[0, 0, 0.025]} material={mats.darkAlu}>
          <cylinderGeometry args={[0.025, 0.025, 0.01, 16]} />
        </mesh>
      </group>
      {/* Right: four face buttons with light rings */}
      {[
        [0.72, 0.21],
        [0.72, -0.01],
        [0.61, 0.1],
        [0.83, 0.1],
      ].map(([x, y], i) => (
        <group key={i} position={[x, y, 0.18]} rotation={[Math.PI / 2, 0, 0]}>
          <mesh material={mats.matte}>
            <cylinderGeometry args={[0.046, 0.046, 0.04, 20]} />
          </mesh>
          <mesh position={[0, 0.021, 0]} material={i % 2 ? mats.blue : mats.cyan}>
            <torusGeometry args={[0.03, 0.006, 8, 24]} />
          </mesh>
        </group>
      ))}
      {/* Small function buttons + rotary dial */}
      {[-0.84, -0.6, 0.6, 0.84].map((x) => (
        <mesh key={x} position={[x, -0.2, 0.18]} rotation={[Math.PI / 2, 0, 0]} material={mats.matte}>
          <cylinderGeometry args={[0.03, 0.03, 0.03, 16]} />
        </mesh>
      ))}
      <group position={[0.32, -0.42, 0.13]} rotation={[Math.PI / 2, 0, 0]}>
        <mesh material={mats.darkAlu}>
          <cylinderGeometry args={[0.075, 0.075, 0.06, 28]} />
        </mesh>
        <mesh position={[0, 0.032, 0]} material={mats.red}>
          <torusGeometry args={[0.06, 0.008, 8, 28]} />
        </mesh>
      </group>
      <mesh position={[-0.32, -0.42, 0.15]} rotation={[Math.PI / 2, 0, 0]} material={mats.matte}>
        <cylinderGeometry args={[0.045, 0.045, 0.04, 20]} />
      </mesh>

      {/* Hub with the SHAKTI X ARENA emblem */}
      <mesh position={[0, 0.02, 0.12]} rotation={[Math.PI / 2, 0, 0]} material={mats.plastic} castShadow>
        <cylinderGeometry args={[0.36, 0.4, 0.22, 48]} />
      </mesh>
      <mesh position={[0, 0.02, 0.232]} material={mats.matte}>
        <circleGeometry args={[0.33, 48]} />
      </mesh>
      <Emblem />

      {/* Rev lights */}
      {leds &&
        ledColors.map((c, i) => {
          const a = Math.PI * (0.78 - (i / (ledCount - 1)) * 0.56)
          return (
            <mesh
              key={i}
              ref={(m) => {
                if (m) ledRefs.current[i] = m
              }}
              position={[Math.cos(a) * 0.56, 0.02 + Math.sin(a) * 0.56 - 0.06, 0.14]}
            >
              <sphereGeometry args={[0.026, 12, 12]} />
              <meshStandardMaterial color={c} emissive={c} emissiveIntensity={1} toneMapped={false} />
            </mesh>
          )
        })}

      {/* Paddle shifters */}
      {[-1, 1].map((s) => (
        <RoundedBox key={s} args={[0.62, 0.32, 0.035]} radius={0.015} position={[s * 0.88, 0.18, -0.12]} rotation={[0, 0, s * 0.2]} material={mats.alu} castShadow />
      ))}

      {/* Wheel base / motor housing */}
      <group position={[0, 0.02, -0.55]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} material={mats.darkAlu}>
          <cylinderGeometry args={[0.13, 0.13, 0.5, 32]} />
        </mesh>
        <RoundedBox args={[1.5, 1.05, 0.75]} radius={0.16} smoothness={4} position={[0, -0.25, -0.5]} material={mats.plastic} castShadow />
        <mesh position={[0, -0.25, -0.12]} material={mats.cyan}>
          <boxGeometry args={[1.0, 0.025, 0.01]} />
        </mesh>
      </group>
    </group>
  )
})

export const Pedals = forwardRef<THREE.Group, { mats: Mats }>(function Pedals({ mats }, ref) {
  const groups = useRef<THREE.Group[]>([])
  useFrame((state) => {
    const t = state.clock.elapsedTime
    // throttle & brake breathe a little, like someone is driving
    if (groups.current[2]) groups.current[2].rotation.x = -0.35 + Math.max(0, Math.sin(t * 1.3)) * 0.22
    if (groups.current[1]) groups.current[1].rotation.x = -0.35 + Math.max(0, Math.sin(t * 1.3 + Math.PI)) * 0.16
  })
  return (
    <group ref={ref}>
      <RoundedBox args={[1.9, 0.12, 1.25]} radius={0.05} position={[0, -0.02, 0]} material={mats.plastic} receiveShadow castShadow />
      <RoundedBox args={[1.9, 0.5, 0.12]} radius={0.04} position={[0, 0.2, -0.58]} material={mats.plastic} castShadow />
      <mesh position={[0, 0.2, -0.51]} material={mats.cyan}>
        <boxGeometry args={[1.4, 0.02, 0.01]} />
      </mesh>
      {[-0.55, 0, 0.55].map((x, i) => (
        <group
          key={x}
          position={[x, 0.32, -0.5]}
          rotation={[-0.35, 0, 0]}
          ref={(g) => {
            if (g) groups.current[i] = g
          }}
        >
          <mesh position={[0, 0.0, 0.4]} rotation={[Math.PI / 2, 0, 0]} material={mats.darkAlu} castShadow>
            <cylinderGeometry args={[0.035, 0.035, 0.8, 12]} />
          </mesh>
          <group position={[0, 0.05, 0.82]} rotation={[-1.1, 0, 0]}>
            <RoundedBox args={[i === 1 ? 0.36 : 0.3, 0.46, 0.04]} radius={0.02} material={mats.alu} castShadow />
            {[-0.14, -0.07, 0, 0.07, 0.14].map((y) => (
              <mesh key={y} position={[0, y, 0.022]} material={mats.rubber}>
                <boxGeometry args={[i === 1 ? 0.28 : 0.22, 0.022, 0.008]} />
              </mesh>
            ))}
          </group>
        </group>
      ))}
    </group>
  )
})

/** Faceted brand crystal — the gem at the heart of the logo. */
export function Crystal({ scale = 1, spin = 0.35 }: { scale?: number; spin?: number }) {
  const ref = useRef<THREE.Group>(null)
  const geo = useMemo(() => {
    const top = new THREE.ConeGeometry(0.9, 0.55, 8, 1)
    top.translate(0, 0.275, 0)
    const bottom = new THREE.ConeGeometry(0.9, 1.35, 8, 1)
    bottom.rotateX(Math.PI)
    bottom.translate(0, -0.675, 0)
    const g = new THREE.BufferGeometry()
    const merge = (a: THREE.BufferGeometry) => a.toNonIndexed()
    const t = merge(top)
    const b = merge(bottom)
    const pos = new Float32Array([...t.attributes.position.array, ...b.attributes.position.array])
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.computeVertexNormals()
    return g
  }, [])
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.y += dt * spin
  })
  return (
    <group ref={ref} scale={scale}>
      <mesh geometry={geo} castShadow>
        <meshStandardMaterial color="#5ccfff" roughness={0.12} metalness={0.55} emissive="#0a6cff" emissiveIntensity={0.45} flatShading />
      </mesh>
      <mesh geometry={geo} scale={1.002}>
        <meshBasicMaterial color="#9ff0ff" wireframe transparent opacity={0.18} />
      </mesh>
      <pointLight color="#4fd8ff" intensity={6} distance={4} />
    </group>
  )
}

/** Studio light rig as an in-scene environment (no HDR download). */
export function Studio({ lowPower = false }: { lowPower?: boolean }) {
  return (
    <>
      <ambientLight intensity={0.25} />
      <spotLight position={[4, 6, 5]} angle={0.45} penumbra={0.8} intensity={70} />
      <pointLight position={[-4, -1, 3]} intensity={20} color="#00E5FF" />
      <pointLight position={[4, -2, 2]} intensity={16} color="#2B6BFF" />
      <Environment resolution={lowPower ? 128 : 256}>
        <Lightformer form="rect" intensity={3} color="#ffffff" position={[0, 4, -2]} scale={[8, 1.5, 1]} />
        <Lightformer form="rect" intensity={2.6} color="#00E5FF" position={[-5, 0, 1]} rotation-y={Math.PI / 2} scale={[6, 2, 1]} />
        <Lightformer form="rect" intensity={2.2} color="#2B6BFF" position={[5, 0, 1]} rotation-y={-Math.PI / 2} scale={[6, 2, 1]} />
        <Lightformer form="ring" intensity={1.6} color="#ffffff" position={[0, 0, 5]} scale={3} />
      </Environment>
    </>
  )
}
