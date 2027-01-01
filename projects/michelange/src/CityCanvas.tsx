import { Suspense, useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { stops, type Stop } from './portfolio-data'

// The original Mesh_81 is the ground that the Blender models stand on.
// Keep it and the buildings in one scaled district so their proportions stay linked.
const DISTRICT_SCALE = 1.48
const ORIGINAL_GROUND_TOP = 3.532
const DISTRICT_GROUND_TOP = ORIGINAL_GROUND_TOP * DISTRICT_SCALE

function CityModel({ onSelect }: { onSelect: (stop: Stop) => void }) {
  const gltf = useLoader(GLTFLoader, `${import.meta.env.BASE_URL}models/michelange-city.glb`)
  const model = useMemo(() => {
    const clone = gltf.scene.clone(true)
    clone.updateMatrixWorld(true)
    const bounds = new THREE.Box3().setFromObject(clone)
    const size = bounds.getSize(new THREE.Vector3())
    const center = bounds.getCenter(new THREE.Vector3())
    const scale = 34 / Math.max(size.x, size.z)

    const ground = clone.getObjectByName('Mesh_81')
    if (ground instanceof THREE.Mesh) {
      const geometry = ground.geometry.clone()
      geometry.computeBoundingBox()
      const localCenter = geometry.boundingBox?.getCenter(new THREE.Vector3()) ?? new THREE.Vector3()
      geometry.translate(-localCenter.x, -localCenter.y, -localCenter.z)
      geometry.scale(1.18, 1, 1.18)
      geometry.translate(localCenter.x, localCenter.y, localCenter.z)
      ground.geometry = geometry
      const recolor = (material: THREE.Material) => {
        const copy = material.clone()
        if (copy instanceof THREE.MeshStandardMaterial) {
          copy.color.set('#758363')
          copy.roughness = 0.96
        }
        return copy
      }
      ground.material = Array.isArray(ground.material) ? ground.material.map(recolor) : recolor(ground.material)
    }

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

  const handleModelClick = (event: { object: THREE.Object3D; stopPropagation: () => void }) => {
    let node: THREE.Object3D | null = event.object
    while (node && node !== model) {
      const stop = stops.find((entry) => entry.landmark === node?.name)
      if (stop) {
        event.stopPropagation()
        onSelect(stop)
        return
      }
      node = node.parent
    }
  }
  return <primitive object={model} onClick={handleModelClick} />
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
      indices.push(j, j + 2, j + 1, j + 1, j + 2, j + 3)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

function smoothRoad(points: [number, number][]) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal')
  return curve.getPoints(Math.max(18, points.length * 9)).map((point) => [point.x, point.z] as [number, number])
}

function offsetRoad(points: [number, number][], amount: number) {
  return points.map((point, index) => {
    const before = points[Math.max(index - 1, 0)]
    const after = points[Math.min(index + 1, points.length - 1)]
    const dx = after[0] - before[0]
    const dz = after[1] - before[1]
    const length = Math.hypot(dx, dz) || 1
    return [point[0] - dz / length * amount, point[1] + dx / length * amount] as [number, number]
  })
}

function makeLaneDashes(points: [number, number][], y: number) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal')
  const positions: number[] = []
  const indices: number[] = []
  let vertex = 0
  for (let start = 0.025; start < 0.96; start += 0.075) {
    const a = curve.getPoint(start)
    const b = curve.getPoint(Math.min(start + 0.027, 1))
    const dx = b.x - a.x
    const dz = b.z - a.z
    const length = Math.hypot(dx, dz) || 1
    const nx = -dz / length * 0.018
    const nz = dx / length * 0.018
    positions.push(a.x + nx, y, a.z + nz, a.x - nx, y, a.z - nz, b.x + nx, y, b.z + nz, b.x - nx, y, b.z - nz)
    indices.push(vertex, vertex + 2, vertex + 1, vertex + 1, vertex + 2, vertex + 3)
    vertex += 4
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

const roadPaths: [number, number][][] = [
  [[-17, -6.4], [-15.4, -4.8], [-13.2, -3.5], [-11.3, -1.8], [-10.27, -0.78], [-8.7, 0.2], [-7.1, 1.5], [-5.4, 2.9], [-4.0, 4.2], [-2.2, 5.7]],
  [[-15.4, -4.8], [-15.7, -2.5], [-15.55, -0.39], [-15.65, 1.4], [-15.72, 3.22]],
  [[-13.2, -3.5], [-13.7, -2.2], [-13.9, -0.85], [-14.7, 0.3], [-15.55, -0.39]],
  [[-8.7, 0.2], [-8.55, 2.0], [-8.8, 3.6], [-9.57, 5.41]],
  [[-7.1, 1.5], [-5.6, 0.7], [-4.4, 0.05], [-3.1, -0.5]],
  [[-4.4, 0.05], [-4.35, -1.5], [-4.3, -3.2], [-4.3, -4.8]],
  [[-5.4, 2.9], [-5.1, 3.7], [-4.8, 4.5]],
  [[-5.4, 2.9], [-5.0, 2.75], [-4.5, 2.5]],
]

function RoadNetwork() {
  const roads = useMemo(() => roadPaths.map((path, index) => {
    const points = smoothRoad(path)
    return {
      id: `street-${index}`,
      curb: makeRibbon(points, 1.2, ORIGINAL_GROUND_TOP + 0.038),
      asphalt: makeRibbon(points, 0.72, ORIGINAL_GROUND_TOP + 0.055),
      leftWalk: makeRibbon(offsetRoad(points, 0.46), 0.2, ORIGINAL_GROUND_TOP + 0.07),
      rightWalk: makeRibbon(offsetRoad(points, -0.46), 0.2, ORIGINAL_GROUND_TOP + 0.07),
      markings: index === 0 ? makeLaneDashes(points, ORIGINAL_GROUND_TOP + 0.075) : null,
    }
  }), [])
  return <group>
    {roads.map((road) => <group key={road.id}>
      <mesh geometry={road.curb} receiveShadow><meshStandardMaterial color="#b9b39f" roughness={0.95} /></mesh>
      <mesh geometry={road.asphalt} receiveShadow><meshStandardMaterial color="#515750" roughness={0.88} /></mesh>
      <mesh geometry={road.leftWalk} receiveShadow><meshStandardMaterial color="#c9c1ae" roughness={0.94} /></mesh>
      <mesh geometry={road.rightWalk} receiveShadow><meshStandardMaterial color="#c9c1ae" roughness={0.94} /></mesh>
      {road.markings && <mesh geometry={road.markings}><meshBasicMaterial color="#e9dfca" transparent opacity={0.76} /></mesh>}
    </group>)}
  </group>
}

function Marker({ stop, active, onSelect }: { stop: Stop; active: boolean; onSelect: (stop: Stop) => void }) {
  const tint = new THREE.Color(stop.accent)
  return <group position={[stop.position[0], ORIGINAL_GROUND_TOP + 0.085, stop.position[2]]}>
    <mesh rotation={[-Math.PI / 2, 0, 0]} onClick={(event) => { event.stopPropagation(); onSelect(stop) }}>
      <circleGeometry args={[active ? 0.8 : 0.58, 40]} />
      <meshBasicMaterial color={tint} transparent opacity={active ? 0.24 : 0.1} depthWrite={false} />
    </mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} onClick={(event) => { event.stopPropagation(); onSelect(stop) }}>
      <ringGeometry args={[active ? 0.7 : 0.51, active ? 0.78 : 0.57, 40]} />
      <meshBasicMaterial color={tint} transparent opacity={active ? 0.95 : 0.66} />
    </mesh>
    <mesh position={[0, active ? 1.5 : 1.05, 0]} onClick={(event) => { event.stopPropagation(); onSelect(stop) }}>
      <sphereGeometry args={[active ? 0.15 : 0.1, 14, 10]} />
      <meshStandardMaterial color={tint} emissive={tint} emissiveIntensity={active ? 0.38 : 0.14} roughness={0.38} />
    </mesh>
    <mesh position={[0, (active ? 1.5 : 1.05) / 2, 0]} onClick={(event) => { event.stopPropagation(); onSelect(stop) }}>
      <cylinderGeometry args={[0.023, 0.023, active ? 1.5 : 1.05, 8]} />
      <meshStandardMaterial color={tint} transparent opacity={0.72} />
    </mesh>
    <mesh position={[0, 0.66, 0]} onClick={(event) => { event.stopPropagation(); onSelect(stop) }}>
      <cylinderGeometry args={[0.52, 0.52, 1.35, 12]} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} />
    </mesh>
  </group>
}

function SpecialLandmarks() {
  return <group>
    <group position={[-4.3, ORIGINAL_GROUND_TOP + 0.04, -4.8]} rotation={[0, -0.22, 0]}>
      <mesh position={[0, 0.36, 0]}><boxGeometry args={[2.4, 0.18, 1.7]} /><meshStandardMaterial color="#c9bea7" roughness={0.9} /></mesh>
      <mesh position={[0, 0.48, 0]}><boxGeometry args={[2.14, 0.08, 1.43]} /><meshStandardMaterial color="#526650" roughness={0.96} /></mesh>
      <mesh position={[0, 0.54, 0]}><boxGeometry args={[1.75, 0.025, 0.11]} /><meshStandardMaterial color="#e1c994" roughness={0.8} /></mesh>
      <mesh position={[-0.24, 0.56, 0]}><boxGeometry args={[0.1, 0.025, 1.12]} /><meshStandardMaterial color="#e1c994" roughness={0.8} /></mesh>
      <mesh position={[0.18, 0.59, -0.25]}><coneGeometry args={[0.16, 0.32, 4]} /><meshStandardMaterial color="#d4865c" roughness={0.7} /></mesh>
      <mesh position={[0, 0.8, -0.66]}><cylinderGeometry args={[0.045, 0.045, 0.38, 8]} /><meshStandardMaterial color="#d7c7a5" /></mesh>
      <mesh position={[0, 1.02, -0.66]}><sphereGeometry args={[0.09, 10, 8]} /><meshStandardMaterial color="#e8ca8d" emissive="#8d6446" emissiveIntensity={0.18} /></mesh>
    </group>
    <group position={[-4.8, ORIGINAL_GROUND_TOP + 0.04, 4.5]}>
      <mesh position={[0, 0.1, 0]}><cylinderGeometry args={[1.2, 1.35, 0.2, 32]} /><meshStandardMaterial color="#c7b79b" roughness={0.94} /></mesh>
      <mesh position={[0, 0.9, 0]}><cylinderGeometry args={[0.14, 0.28, 1.45, 5]} /><meshStandardMaterial color="#ad7658" roughness={0.8} /></mesh>
      <mesh position={[0, 1.85, 0]}><octahedronGeometry args={[0.23, 0]} /><meshStandardMaterial color="#e1c58e" emissive="#8d6446" emissiveIntensity={0.16} /></mesh>
    </group>
    <group position={[-4.5, ORIGINAL_GROUND_TOP + 0.04, 2.5]}>
      <mesh position={[0, 1.1, 0]}><torusGeometry args={[1.2, 0.08, 8, 40, Math.PI]} /><meshStandardMaterial color="#a99a7b" metalness={0.12} roughness={0.7} /></mesh>
      <mesh position={[-1.2, 0.56, 0]}><boxGeometry args={[0.14, 1.12, 0.16]} /><meshStandardMaterial color="#a99a7b" /></mesh>
      <mesh position={[1.2, 0.56, 0]}><boxGeometry args={[0.14, 1.12, 0.16]} /><meshStandardMaterial color="#a99a7b" /></mesh>
    </group>
    <group position={[-2.2, ORIGINAL_GROUND_TOP + 0.04, 5.7]}>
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
    orbit.minDistance = 5
    orbit.maxDistance = 65
    orbit.minPolarAngle = 0.06
    orbit.maxPolarAngle = Math.PI * 0.47
    orbit.target.set(-9.5 * DISTRICT_SCALE, DISTRICT_GROUND_TOP, 0)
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
      const x = selected.position[0] * DISTRICT_SCALE
      const z = selected.position[2] * DISTRICT_SCALE
      const y = ORIGINAL_GROUND_TOP * DISTRICT_SCALE
      desiredTarget.current.set(x, y + 0.7, z)
      desiredPosition.current.set(x + (mobile ? 1.1 : 2.2), y + (mobile ? 5.2 : 6.2), z + (mobile ? 8.4 : 7.4))
    } else {
      const centerX = -9.5 * DISTRICT_SCALE
      const y = ORIGINAL_GROUND_TOP * DISTRICT_SCALE
      desiredTarget.current.set(centerX, y, 0)
      desiredPosition.current.set(centerX, y + (mobile ? 38 : 28), 0.08)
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
    <group scale={DISTRICT_SCALE}>
      <CityModel onSelect={onSelect} />
      <RoadNetwork />
      <SpecialLandmarks />
      {stops.map((stop) => <Marker key={stop.id} stop={stop} active={selected?.id === stop.id} onSelect={onSelect} />)}
    </group>
    <ViewControls selected={selected} />
  </>
}

export default function CityCanvas({ selected, onSelect }: { selected: Stop | undefined; onSelect: (stop: Stop) => void }) {
  return <Canvas shadows dpr={[1, 1.4]} frameloop="demand" camera={{ position: [-14, 42, 0.08], fov: 52, near: 0.1, far: 180 }} gl={{ antialias: true, powerPreference: 'high-performance' }}>
    <Suspense fallback={null}><City selected={selected} onSelect={onSelect} /></Suspense>
  </Canvas>
}
