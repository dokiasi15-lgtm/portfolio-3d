import { Suspense, useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { palette, stops, type Stop } from './portfolio-data'

function CameraFlight({ selected }: { selected: Stop | undefined }) {
  const { camera, size, invalidate } = useThree()
  const focus = useRef(new THREE.Vector3())
  const cameraGoal = useRef(new THREE.Vector3(15, 17, 20))
  const reducedMotion = useRef(typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const mobile = size.width < 760
    focus.current.set(selected?.position[0] ?? 0, selected ? 1.1 : 0, selected?.position[2] ?? 0)
    if (mobile && !selected) cameraGoal.current.set(0, 38, 20)
    else cameraGoal.current.set(selected ? selected.position[0] + (mobile ? 4.7 : 6.3) : 15, selected ? (mobile ? 6.3 : 7.2) : 17, selected ? selected.position[2] + (mobile ? 6.3 : 8.8) : 20)
    const perspective = camera as THREE.PerspectiveCamera
    perspective.fov = selected ? (mobile ? 44 : 37) : (mobile ? 70 : 37)
    perspective.updateProjectionMatrix()
  }, [selected, size.width, camera])
  useFrame((_, delta) => {
    const ease = reducedMotion.current ? 1 : 1 - Math.exp(-2.8 * delta)
    camera.position.lerp(cameraGoal.current, ease)
    ;(camera as THREE.PerspectiveCamera).lookAt(focus.current)
    if (camera.position.distanceTo(cameraGoal.current) > .01) invalidate()
  })
  return null
}

function Tree({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return <group position={position} scale={scale}>
    <mesh position={[0, .36, 0]} castShadow><cylinderGeometry args={[.08, .12, .72, 7]} /><meshStandardMaterial color="#755e4d" /></mesh>
    <mesh position={[0, 1.03, 0]} castShadow><icosahedronGeometry args={[.67, 1]} /><meshStandardMaterial color={palette.sage} roughness={1} /></mesh>
    <mesh position={[-.27, .84, .14]} scale={.66} castShadow><icosahedronGeometry args={[.55, 1]} /><meshStandardMaterial color="#89927b" roughness={1} /></mesh>
  </group>
}

function Building({ stop, selected, onSelect }: { stop: Stop; selected: boolean; onSelect: (stop: Stop) => void }) {
  const { invalidate } = useThree()
  const main = stop.id === 'nova' ? '#dbd2c0' : stop.id === 'water' ? '#e1e8e4' : stop.id === 'vuluka' ? '#c8b9a8' : stop.id === 'hospital' ? '#ddd9cf' : '#e4dfd3'
  const glow = selected ? palette.clay : palette.brass
  const ring = useRef<THREE.Mesh>(null)
  const ringProgress = useRef(0)
  useEffect(() => { ringProgress.current = 0 }, [selected])
  useFrame((_, delta) => {
    if (!ring.current) return
    ringProgress.current = Math.min(1, ringProgress.current + delta * 0.8)
    const progress = ringProgress.current
    ring.current.scale.setScalar(.85 + progress * .8)
    ;(ring.current.material as THREE.MeshBasicMaterial).opacity = selected ? Math.max(0, .48 * (1 - progress)) : 0
    if (selected && progress < 1) invalidate()
  })
  return <group position={stop.position} onClick={(e) => { e.stopPropagation(); onSelect(stop) }} onPointerOver={() => { document.body.style.cursor = 'pointer' }} onPointerOut={() => { document.body.style.cursor = 'auto' }}>
    <mesh position={[0, .08, 0]} receiveShadow><boxGeometry args={[4.5, .16, 3.5]} /><meshStandardMaterial color={selected ? '#d9cbb7' : '#d8d3c8'} /></mesh>
    <mesh position={[0, stop.height / 2 + .18, 0]} castShadow receiveShadow><boxGeometry args={[stop.id === 'nova' ? 2.8 : 3.35, stop.height, stop.id === 'limete' ? 2.3 : 2.45]} /><meshStandardMaterial color={main} roughness={.84} /></mesh>
    <mesh position={[0, stop.height + .22, 0]} castShadow><boxGeometry args={[stop.id === 'nova' ? 3.05 : 3.55, .16, stop.id === 'limete' ? 2.5 : 2.62]} /><meshStandardMaterial color={selected ? '#c58b6d' : '#b1a99b'} /></mesh>
    {[-1, 0, 1].map((i) => <mesh key={i} position={[i * .87, .52 + stop.height * .42, 1.237]}><boxGeometry args={[.55, .22, .035]} /><meshStandardMaterial color={stop.id === 'water' ? palette.water : '#99aaa7'} metalness={.1} roughness={.35} /></mesh>)}
    {stop.id === 'hospital' && <>
      <mesh position={[-1.52, .68, -.08]} castShadow><boxGeometry args={[1.15, 1.1, 2.75]} /><meshStandardMaterial color="#d8d3c9" /></mesh>
      <mesh position={[-1.52, 1.28, 1.31]}><boxGeometry args={[.54, .2, .04]} /><meshStandardMaterial color="#a0b2b0" /></mesh>
      <mesh position={[0, .17, 0]}><boxGeometry args={[1.65, .12, 1.15]} /><meshStandardMaterial color="#89917d" /></mesh>
    </>}
    {stop.id === 'nova' && <mesh position={[0, stop.height + .53, 0]} castShadow><boxGeometry args={[1.25, .45, 1.25]} /><meshStandardMaterial color="#bd9972" /></mesh>}
    {stop.id === 'nova' && [-1.25, 1.25].map((x) => <mesh key={x} position={[x, stop.height / 2 + .18, 1.3]}><boxGeometry args={[.08, stop.height - .2, .12]} /><meshStandardMaterial color="#a9654d" /></mesh>)}
    {stop.id === 'limete' && <>
      <mesh position={[0, 1.75, -.15]} castShadow><boxGeometry args={[3.8, .13, 2.9]} /><meshStandardMaterial color="#ba9a71" /></mesh>
      {[-1.55, -.55, .55, 1.55].map((x) => <mesh key={x} position={[x, .85, .95]}><boxGeometry args={[.09, 1.7, .09]} /><meshStandardMaterial color="#9f927e" /></mesh>)}
    </>}
    {stop.id === 'water' && <>
      <mesh position={[0, .2, -1.28]}><boxGeometry args={[4.5, .06, .48]} /><meshStandardMaterial color={palette.water} roughness={.28} metalness={.1} /></mesh>
      <mesh position={[0, .33, 0]}><boxGeometry args={[.1, .3, 2.3]} /><meshStandardMaterial color={palette.brass} /></mesh>
      <mesh position={[0, .17, 1.25]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.55, .62, 1]}><cylinderGeometry args={[1, 1, .1, 32]} /><meshStandardMaterial color={palette.water} roughness={.25} metalness={.08} /></mesh>
    </>}
    {stop.id === 'vuluka' && <>
      <mesh position={[0, stop.height + .75, 0]} castShadow><coneGeometry args={[.34, 1.15, 5]} /><meshStandardMaterial color={palette.clay} /></mesh>
      {[-1.15, -.57, 0, .57, 1.15].map((x, i) => <mesh key={x} position={[x, .45 + (i % 2) * .2, -1.15]} castShadow><boxGeometry args={[.13, .85 + (i % 2) * .4, .11]} /><meshStandardMaterial color="#b8a999" /></mesh>)}
    </>}
    {stop.id === 'about' && <mesh position={[0, stop.height + .45, 0]} castShadow><coneGeometry args={[1.25, .65, 4]} /><meshStandardMaterial color="#a78c6f" /></mesh>}
    {stop.id === 'contact' && <mesh position={[0, stop.height + .25, 0]} castShadow><cylinderGeometry args={[.78, .92, .28, 12]} /><meshStandardMaterial color={palette.clay} /></mesh>}
    <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]} position={[0, .18, 0]}><torusGeometry args={[1.6, .025, 6, 56]} /><meshBasicMaterial color={palette.clay} transparent opacity={0} depthWrite={false} /></mesh>
    <mesh position={[0, stop.height + .31, 0]}><sphereGeometry args={[selected ? .16 : .1, 12, 12]} /><meshStandardMaterial color={glow} emissive={glow} emissiveIntensity={selected ? .5 : .18} /></mesh>
  </group>
}

function City({ selected, onSelect }: { selected: Stop | undefined; onSelect: (stop: Stop) => void }) {
  const trees: [number, number, number][] = useMemo(() => [[-10,0,-6],[-5,0,-9],[1,0,-9],[5,0,-9],[10,0,-3],[10,0,3],[5,0,9],[-3,0,9],[-10,0,1],[-10,0,8],[0,0,1],[-3,0,1],[5,0,3]], [])
  return <>
    <color attach="background" args={[palette.ground]} /><fog attach="fog" args={[palette.ground, 27, 48]} />
    <ambientLight intensity={1.35} /><directionalLight position={[-8, 15, 9]} intensity={2.3} castShadow shadow-mapSize={[1024, 1024]} /><hemisphereLight args={['#fff8ec', '#929487', .9]} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -.09, 0]} receiveShadow><planeGeometry args={[80, 80]} /><meshStandardMaterial color={palette.ground} roughness={1} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -.025, 0]}><planeGeometry args={[27, 23]} /><meshStandardMaterial color="#d9d3c5" roughness={1} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -.005, 0]}><planeGeometry args={[2.15, 24]} /><meshStandardMaterial color="#eeeae1" /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}><planeGeometry args={[28, 1.6]} /><meshStandardMaterial color="#eeeae1" /></mesh>
    <mesh position={[0, .02, -1]}><boxGeometry args={[3.7, .08, 3.7]} /><meshStandardMaterial color="#c6bcae" /></mesh>
    {trees.map((p, i) => <Tree key={i} position={p} scale={i % 3 === 0 ? .9 : .68} />)}
    {stops.map((stop) => <Building key={stop.id} stop={stop} selected={selected?.id === stop.id} onSelect={onSelect} />)}
    <CameraFlight selected={selected} />
  </>
}

export default function CityCanvas({ selected, onSelect }: { selected: Stop | undefined; onSelect: (stop: Stop) => void }) {
  return <Canvas shadows dpr={[1, 1.5]} frameloop="demand" camera={{ position: [15, 17, 20], fov: 37 }} gl={{ antialias: true, powerPreference: 'high-performance' }}>
    <Suspense fallback={null}><City selected={selected} onSelect={onSelect} /></Suspense>
  </Canvas>
}
