import { Suspense, useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { palette, stops, type Stop } from './portfolio-data'

function CityModel() {
  const gltf = useLoader(GLTFLoader, `${import.meta.env.BASE_URL}models/michelange-city.glb`)
  const model = useMemo(() => {
    const clone = gltf.scene.clone(true)
    clone.updateMatrixWorld(true)
    const bounds = new THREE.Box3().setFromObject(clone)
    const size = bounds.getSize(new THREE.Vector3())
    const center = bounds.getCenter(new THREE.Vector3())
    const scale = 34 / Math.max(size.x, size.z)
    clone.scale.setScalar(scale)
    clone.position.set(-center.x * scale, -bounds.min.y * scale, -center.z * scale)
    clone.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.castShadow = true
        object.receiveShadow = true
      }
    })
    return clone
  }, [gltf.scene])
  return <primitive object={model} />
}

function makeRibbon(points: [number, number][], width: number, y: number) {
  const positions: number[] = []
  const indices: number[] = []
  for (let i = 0; i < points.length; i += 1) {
    const before = points[Math.max(i - 1, 0)]
    const after = points[Math.min(i + 1, points.length - 1)]
    const dx = after[0] - before[0]
    const dz = after[1] - before[1]
    const length = Math.hypot(dx, dz) || 1
    const nx = -dz / length * width * 0.5
    const nz = dx / length * width * 0.5
    positions.push(points[i][0] + nx, y, points[i][1] + nz, points[i][0] - nx, y, points[i][1] - nz)
    if (i < points.length - 1) {
      const j = i * 2
      indices.push(j, j + 1, j + 2, j + 1, j + 3, j + 2)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

const hub: [number, number] = [-10.27, -0.78]
function RouteNetwork() {
  const routes = useMemo(() => stops.filter((stop) => stop.id !== 'tiktok').map((stop) => {
    const end: [number, number] = [stop.position[0], stop.position[2]]
    const bend: [number, number] = [(hub[0] + end[0]) * 0.5, (hub[1] + end[1]) * 0.5]
    const points: [number, number][] = [hub, bend, end]
    return {
      id: stop.id,
      curb: makeRibbon(points, 0.48, -0.08),
      road: makeRibbon(points, 0.33, -0.055),
      walk: makeRibbon(points, 0.2, -0.025),
    }
  }), [])
  return <group>
    {routes.map((route, index) => <group key={route.id}>
      <mesh geometry={route.curb}><meshStandardMaterial color={index % 2 ? '#d8c8a7' : '#c4b28f'} roughness={0.92} /></mesh>
      <mesh geometry={route.road}><meshStandardMaterial color={palette.asphalt} roughness={0.86} /></mesh>
      <mesh geometry={route.walk}><meshStandardMaterial color={palette.path} roughness={0.95} /></mesh>
    </group>)}
  </group>
}

function Terrain() {
  const geometry = useMemo(() => {
    const shape = new THREE.PlaneGeometry(150, 150, 96, 96)
    const positions = shape.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < positions.count; i += 1) {
      const x = positions.getX(i)
      const z = positions.getY(i)
      const softRoll = Math.sin(x * 0.11) * Math.cos(z * 0.09) * 0.025
        + Math.sin((x + z) * 0.045) * 0.035
      positions.setZ(i, softRoll)
    }
    positions.needsUpdate = true
    shape.computeVertexNormals()
    return shape
  }, [])
  return <mesh geometry={geometry} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.24, 0]} receiveShadow>
    <meshStandardMaterial color={palette.ground} roughness={1} />
  </mesh>
}

function Marker({ stop, active, onSelect }: { stop: Stop; active: boolean; onSelect: (stop: Stop) => void }) {
  const tint = new THREE.Color(stop.accent)
  return <group position={[stop.position[0], 0.06, stop.position[2]]}>
    <mesh rotation={[-Math.PI / 2, 0, 0]} onClick={(event) => { event.stopPropagation(); onSelect(stop) }}>
      <circleGeometry args={[active ? 0.85 : 0.62, 40]} />
      <meshBasicMaterial color={tint} transparent opacity={active ? 0.25 : 0.12} depthWrite={false} />
    </mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} onClick={(event) => { event.stopPropagation(); onSelect(stop) }}>
      <ringGeometry args={[active ? 0.75 : 0.54, active ? 0.83 : 0.6, 40]} />
      <meshBasicMaterial color={tint} transparent opacity={active ? 0.95 : 0.7} />
    </mesh>
    <mesh position={[0, active ? 1.6 : 1.15, 0]} onClick={(event) => { event.stopPropagation(); onSelect(stop) }}>
      <sphereGeometry args={[active ? 0.16 : 0.11, 14, 10]} />
      <meshStandardMaterial color={tint} emissive={tint} emissiveIntensity={active ? 0.5 : 0.22} roughness={0.35} />
    </mesh>
    <mesh position={[0, (active ? 1.6 : 1.15) / 2, 0]} onClick={(event) => { event.stopPropagation(); onSelect(stop) }}>
      <cylinderGeometry args={[0.025, 0.025, active ? 1.6 : 1.15, 8]} />
      <meshStandardMaterial color={tint} transparent opacity={0.74} />
    </mesh>
    <mesh position={[0, 0.7, 0]} onClick={(event) => { event.stopPropagation(); onSelect(stop) }}>
      <cylinderGeometry args={[0.55, 0.55, 1.5, 12]} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} />
    </mesh>
  </group>
}

function SpecialLandmarks() {
  return <group>
    <group position={[-0.4, 0, -4.1]} rotation={[0, -0.22, 0]}>
      <mesh position={[0, 0.36, 0]}><boxGeometry args={[2.4, 0.18, 1.7]} /><meshStandardMaterial color="#d1bf9e" roughness={0.86} /></mesh>
      <mesh position={[0, 0.48, 0]}><boxGeometry args={[2.14, 0.08, 1.43]} /><meshStandardMaterial color="#526650" roughness={0.96} /></mesh>
      <mesh position={[0, 0.54, 0]}><boxGeometry args={[1.75, 0.025, 0.11]} /><meshStandardMaterial color="#e1c994" roughness={0.8} /></mesh>
      <mesh position={[-0.24, 0.56, 0]}><boxGeometry args={[0.1, 0.025, 1.12]} /><meshStandardMaterial color="#e1c994" roughness={0.8} /></mesh>
      <mesh position={[0.18, 0.59, -0.25]}><coneGeometry args={[0.16, 0.32, 4]} /><meshStandardMaterial color="#d4865c" roughness={0.7} /></mesh>
      <mesh position={[0, 0.8, -0.66]}><cylinderGeometry args={[0.045, 0.045, 0.38, 8]} /><meshStandardMaterial color="#d7c7a5" /></mesh>
      <mesh position={[0, 1.02, -0.66]}><sphereGeometry args={[0.09, 10, 8]} /><meshStandardMaterial color="#e8ca8d" emissive="#8d6446" emissiveIntensity={0.18} /></mesh>
    </group>
    <group position={[-4.8, 0, 4.5]}>
      <mesh position={[0, 0.1, 0]}><cylinderGeometry args={[1.2, 1.35, 0.2, 32]} /><meshStandardMaterial color="#c7b79b" roughness={0.94} /></mesh>
      <mesh position={[0, 0.9, 0]}><cylinderGeometry args={[0.14, 0.28, 1.45, 5]} /><meshStandardMaterial color="#ad7658" roughness={0.8} /></mesh>
      <mesh position={[0, 1.85, 0]}><octahedronGeometry args={[0.23, 0]} /><meshStandardMaterial color="#e1c58e" emissive="#8d6446" emissiveIntensity={0.16} /></mesh>
    </group>
    <group position={[-1.1, 0, 3.1]}>
      <mesh position={[0, 1.1, 0]}><torusGeometry args={[1.2, 0.08, 8, 40, Math.PI]} /><meshStandardMaterial color="#b9a57f" metalness={0.18} roughness={0.64} /></mesh>
      <mesh position={[-1.2, 0.56, 0]}><boxGeometry args={[0.14, 1.12, 0.16]} /><meshStandardMaterial color="#b9a57f" /></mesh>
      <mesh position={[1.2, 0.56, 0]}><boxGeometry args={[0.14, 1.12, 0.16]} /><meshStandardMaterial color="#b9a57f" /></mesh>
    </group>
    <group position={[1.3, 0, 5.2]}>
      <mesh position={[0, 1, 0]}><boxGeometry args={[1.8, 1.8, 0.14]} /><meshStandardMaterial color="#d2b88b" roughness={0.8} /></mesh>
      <mesh position={[0, 1, 0.1]}><boxGeometry args={[1.38, 1.38, 0.05]} /><meshStandardMaterial color="#728579" roughness={0.95} /></mesh>
      <mesh position={[0, 2.05, 0]}><sphereGeometry args={[0.12, 12, 8]} /><meshStandardMaterial color="#eee2c9" emissive="#aa8858" emissiveIntensity={0.2} /></mesh>
    </group>
  </group>
}

function ViewControls({ selected }: { selected: Stop | undefined }) {
  const { camera, gl, invalidate, size } = useThree()
  const controls = useRef<OrbitControls | null>(null)
  const desiredPosition = useRef(new THREE.Vector3())
  const desiredTarget = useRef(new THREE.Vector3())
  useEffect(() => {
    const orbit = new OrbitControls(camera, gl.domElement)
    orbit.enableDamping = true
    orbit.dampingFactor = 0.075
    orbit.minDistance = 4
    orbit.maxDistance = 62
    orbit.minPolarAngle = 0.06
    orbit.maxPolarAngle = Math.PI * 0.47
    orbit.target.set(0, 0, 0)
    const onChange = () => invalidate()
    orbit.addEventListener('change', onChange)
    controls.current = orbit
    return () => {
      orbit.removeEventListener('change', onChange)
      orbit.dispose()
      controls.current = null
    }
  }, [camera, gl, invalidate])
  useEffect(() => {
    const mobile = size.width < 760
    const perspective = camera as THREE.PerspectiveCamera
    perspective.up.set(0, 0, -1)
    perspective.fov = mobile ? 55 : 44
    perspective.near = 0.1
    perspective.far = 180
    if (selected) {
      desiredTarget.current.set(selected.position[0], 0.7, selected.position[2])
      desiredPosition.current.set(
        selected.position[0] + (mobile ? 1.1 : 2.2),
        mobile ? 5.2 : 6.2,
        selected.position[2] + (mobile ? 8.4 : 7.4),
      )
    } else {
      desiredTarget.current.set(-8, 0, 0)
      desiredPosition.current.set(-8, mobile ? 39 : 34, 0.08)
    }
    perspective.updateProjectionMatrix()
    invalidate()
  }, [camera, selected, size.width, invalidate])
  useFrame(() => {
    const orbit = controls.current
    if (!orbit) return
    camera.position.lerp(desiredPosition.current, 0.075)
    orbit.target.lerp(desiredTarget.current, 0.075)
    orbit.update()
    if (camera.position.distanceTo(desiredPosition.current) > 0.04 || orbit.target.distanceTo(desiredTarget.current) > 0.04) invalidate()
  })
  return null
}

function City({ selected, onSelect }: { selected: Stop | undefined; onSelect: (stop: Stop) => void }) {
  return <>
    <color attach="background" args={['#b7d3db']} />
    <fog attach="fog" args={['#d0ded3', 42, 96]} />
    <ambientLight intensity={0.82} />
    <hemisphereLight args={['#eaf4f3', '#586852', 1.45]} />
    <directionalLight position={[-18, 31, 14]} intensity={3.2} color="#fff0d9" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-42} shadow-camera-right={42} shadow-camera-top={42} shadow-camera-bottom={-42} shadow-bias={-0.0002} />
    <Terrain />
    <RouteNetwork />
    <CityModel />
    <SpecialLandmarks />
    {stops.map((stop) => <Marker key={stop.id} stop={stop} active={selected?.id === stop.id} onSelect={onSelect} />)}
    <ViewControls selected={selected} />
  </>
}

export default function CityCanvas({ selected, onSelect }: { selected: Stop | undefined; onSelect: (stop: Stop) => void }) {
  return <Canvas shadows dpr={[1, 1.4]} frameloop="demand" camera={{ position: [-8, 38, 0.08], fov: 52, near: 0.1, far: 180 }} gl={{ antialias: true, powerPreference: 'high-performance' }}>
    <Suspense fallback={null}><City selected={selected} onSelect={onSelect} /></Suspense>
  </Canvas>
}
