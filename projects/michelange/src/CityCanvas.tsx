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
const GLOBE_RADIUS = 14.5
const GLOBE_CENTER_X = -9.5
const GLOBE_CENTER_Z = 0
const GLOBE_CENTER_Y = ORIGINAL_GROUND_TOP - GLOBE_RADIUS

function globeSurfacePoint(x: number, z: number, altitude = 0) {
  const dx = x - GLOBE_CENTER_X
  const dz = z - GLOBE_CENTER_Z
  const distance = Math.hypot(dx, dz)
  const angle = Math.min(distance / GLOBE_RADIUS, Math.PI * 0.48)
  const radial = GLOBE_RADIUS + altitude
  if (distance < 1e-5) return new THREE.Vector3(GLOBE_CENTER_X, GLOBE_CENTER_Y + radial, GLOBE_CENTER_Z)
  const along = Math.sin(angle) * radial / distance
  return new THREE.Vector3(
    GLOBE_CENTER_X + dx * along,
    GLOBE_CENTER_Y + Math.cos(angle) * radial,
    GLOBE_CENTER_Z + dz * along,
  )
}

function globeNormal(x: number, z: number) {
  const point = globeSurfacePoint(x, z).sub(new THREE.Vector3(GLOBE_CENTER_X, GLOBE_CENTER_Y, GLOBE_CENTER_Z))
  return point.normalize()
}

function orientToGlobe(group: THREE.Group, x: number, z: number) {
  group.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), globeNormal(x, z))
}

function CityModel({ onSelect, night }: { onSelect: (stop: Stop) => void; night: boolean }) {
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
    clone.updateMatrixWorld(true)
    const materialCopies = new Map<THREE.Material, THREE.Material>()
    clone.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        if (object.name === 'Mesh_81') {
          object.visible = false
          return
        }
        const geometry = object.geometry.clone()
        const positions = geometry.getAttribute('position')
        const inverseWorld = object.matrixWorld.clone().invert()
        const worldPoint = new THREE.Vector3()
        const localPoint = new THREE.Vector3()
        for (let index = 0; index < positions.count; index += 1) {
          worldPoint.fromBufferAttribute(positions, index).applyMatrix4(object.matrixWorld)
          const curved = globeSurfacePoint(worldPoint.x, worldPoint.z, worldPoint.y - ORIGINAL_GROUND_TOP)
          localPoint.copy(curved).applyMatrix4(inverseWorld)
          positions.setXYZ(index, localPoint.x, localPoint.y, localPoint.z)
        }
        positions.needsUpdate = true
        geometry.computeVertexNormals()
        geometry.computeBoundingBox()
        geometry.computeBoundingSphere()
        object.geometry = geometry
        const copyMaterial = (source: THREE.Material) => {
          let copy = materialCopies.get(source)
          if (!copy) {
            copy = source.clone()
            materialCopies.set(source, copy)
          }
          return copy
        }
        object.material = Array.isArray(object.material) ? object.material.map(copyMaterial) : copyMaterial(object.material)
        object.castShadow = true
        object.receiveShadow = true
      }
    })
    return clone
  }, [gltf.scene])

  useEffect(() => {
    model.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return
      const materials = Array.isArray(object.material) ? object.material : [object.material]
      materials.forEach((material) => {
        if (!(material instanceof THREE.MeshStandardMaterial)) return
        const name = material.name.toLowerCase()
        if (!/window|glass|screen|lens|glow|lamp/.test(name)) return
        material.emissive.set(night ? (name.includes('screen') ? '#a9d6ff' : '#ffd28b') : '#000000')
        material.emissiveIntensity = night ? (name.includes('glow') || name.includes('lamp') ? 1.8 : 0.72) : 0
      })
    })
  }, [model, night])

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
    const hit = event.object.getWorldPosition(new THREE.Vector3())
    const nearest = stops.reduce((best, candidate) => {
      const candidatePoint = globeSurfacePoint(candidate.position[0], candidate.position[2]).multiplyScalar(DISTRICT_SCALE)
      const bestPoint = globeSurfacePoint(best.position[0], best.position[2]).multiplyScalar(DISTRICT_SCALE)
      return hit.distanceToSquared(candidatePoint) < hit.distanceToSquared(bestPoint) ? candidate : best
    })
    event.stopPropagation()
    onSelect(nearest)
  }
  return <primitive object={model} onClick={handleModelClick} />
}

function makeRibbon(points: [number, number][], width: number, altitude: number) {
  const positions: number[] = []
  const uvs: number[] = []
  const indices: number[] = []
  let along = 0
  for (let i = 0; i < points.length; i += 1) {
    if (i > 0) along += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1])
    const before = points[Math.max(i - 1, 0)]
    const after = points[Math.min(i + 1, points.length - 1)]
    const dx = after[0] - before[0]
    const dz = after[1] - before[1]
    const length = Math.hypot(dx, dz) || 1
    const nx = -dz / length * width * 0.5
    const nz = dx / length * width * 0.5
    const left = globeSurfacePoint(points[i][0] + nx, points[i][1] + nz, altitude)
    const right = globeSurfacePoint(points[i][0] - nx, points[i][1] - nz, altitude)
    positions.push(left.x, left.y, left.z, right.x, right.y, right.z)
    uvs.push(along / 3, 0, along / 3, width / 3)
    if (i < points.length - 1) {
      const j = i * 2
      indices.push(j, j + 2, j + 1, j + 1, j + 2, j + 3)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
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
  const [soilColor, soilNormal, soilRoughness] = useLoader(THREE.TextureLoader, [
    `${import.meta.env.BASE_URL}models/assets/ground103/Ground103_1K-JPG_Color.jpg`,
    `${import.meta.env.BASE_URL}models/assets/ground103/Ground103_1K-JPG_NormalGL.jpg`,
    `${import.meta.env.BASE_URL}models/assets/ground103/Ground103_1K-JPG_Roughness.jpg`,
  ])
  soilColor.colorSpace = THREE.SRGBColorSpace
  for (const texture of [soilColor, soilNormal, soilRoughness]) {
    texture.wrapS = THREE.RepeatWrapping
    texture.wrapT = THREE.RepeatWrapping
  }
  const roads = useMemo(() => roadPaths.map((path, index) => {
    const points = smoothRoad(path)
    return {
      id: `street-${index}`,
      curb: makeRibbon(points, 1.2, 0.038),
      asphalt: makeRibbon(points, 0.72, 0.055),
      leftWalk: makeRibbon(offsetRoad(points, 0.46), 0.2, 0.07),
      rightWalk: makeRibbon(offsetRoad(points, -0.46), 0.2, 0.07),
      markings: null,
    }
  }), [])
  return <group>
    {roads.map((road) => <group key={road.id}>
      <mesh geometry={road.curb} receiveShadow><meshStandardMaterial color="#b9b39f" roughness={0.95} /></mesh>
      <mesh geometry={road.asphalt} receiveShadow><meshStandardMaterial map={soilColor} normalMap={soilNormal} roughnessMap={soilRoughness} normalScale={new THREE.Vector2(0.35, 0.35)} roughness={0.98} /></mesh>
      <mesh geometry={road.leftWalk} receiveShadow><meshStandardMaterial color="#c9c1ae" roughness={0.94} /></mesh>
      <mesh geometry={road.rightWalk} receiveShadow><meshStandardMaterial color="#c9c1ae" roughness={0.94} /></mesh>
      {road.markings && <mesh geometry={road.markings}><meshBasicMaterial color="#e9dfca" transparent opacity={0.76} /></mesh>}
    </group>)}
  </group>
}

function Marker({ stop, active, onSelect, night }: { stop: Stop; active: boolean; onSelect: (stop: Stop) => void; night: boolean }) {
  const tint = new THREE.Color(stop.accent)
  const position = globeSurfacePoint(stop.position[0], stop.position[2], 0.085)
  return <group position={position} ref={(group) => { if (group) orientToGlobe(group, stop.position[0], stop.position[2]) }}>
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
      <meshStandardMaterial color={tint} emissive={tint} emissiveIntensity={night ? (active ? 1.5 : 0.7) : (active ? 0.38 : 0.14)} roughness={0.38} />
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
  const map = globeSurfacePoint(-4.3, -4.8, 0.04)
  const memorial = globeSurfacePoint(-4.8, 4.5, 0.04)
  const horizon = globeSurfacePoint(-4.5, 2.5, 0.04)
  const contact = globeSurfacePoint(-2.2, 5.7, 0.04)
  return <group>
    <group position={map} rotation={[0, -0.22, 0]} ref={(group) => { if (group) orientToGlobe(group, -4.3, -4.8) }}>
      <mesh position={[0, 0.36, 0]}><boxGeometry args={[2.4, 0.18, 1.7]} /><meshStandardMaterial color="#c9bea7" roughness={0.9} /></mesh>
      <mesh position={[0, 0.48, 0]}><boxGeometry args={[2.14, 0.08, 1.43]} /><meshStandardMaterial color="#526650" roughness={0.96} /></mesh>
      <mesh position={[0, 0.54, 0]}><boxGeometry args={[1.75, 0.025, 0.11]} /><meshStandardMaterial color="#e1c994" roughness={0.8} /></mesh>
      <mesh position={[-0.24, 0.56, 0]}><boxGeometry args={[0.1, 0.025, 1.12]} /><meshStandardMaterial color="#e1c994" roughness={0.8} /></mesh>
      <mesh position={[0.18, 0.59, -0.25]}><coneGeometry args={[0.16, 0.32, 4]} /><meshStandardMaterial color="#d4865c" roughness={0.7} /></mesh>
      <mesh position={[0, 0.8, -0.66]}><cylinderGeometry args={[0.045, 0.045, 0.38, 8]} /><meshStandardMaterial color="#d7c7a5" /></mesh>
      <mesh position={[0, 1.02, -0.66]}><sphereGeometry args={[0.09, 10, 8]} /><meshStandardMaterial color="#e8ca8d" emissive="#8d6446" emissiveIntensity={0.18} /></mesh>
    </group>
    <group position={memorial} ref={(group) => { if (group) orientToGlobe(group, -4.8, 4.5) }}>
      <mesh position={[0, 0.1, 0]}><cylinderGeometry args={[1.2, 1.35, 0.2, 32]} /><meshStandardMaterial color="#c7b79b" roughness={0.94} /></mesh>
      <mesh position={[0, 0.9, 0]}><cylinderGeometry args={[0.14, 0.28, 1.45, 5]} /><meshStandardMaterial color="#ad7658" roughness={0.8} /></mesh>
      <mesh position={[0, 1.85, 0]}><octahedronGeometry args={[0.23, 0]} /><meshStandardMaterial color="#e1c58e" emissive="#8d6446" emissiveIntensity={0.16} /></mesh>
    </group>
    <group position={horizon} ref={(group) => { if (group) orientToGlobe(group, -4.5, 2.5) }}>
      <mesh position={[0, 1.1, 0]}><torusGeometry args={[1.2, 0.08, 8, 40, Math.PI]} /><meshStandardMaterial color="#a99a7b" metalness={0.12} roughness={0.7} /></mesh>
      <mesh position={[-1.2, 0.56, 0]}><boxGeometry args={[0.14, 1.12, 0.16]} /><meshStandardMaterial color="#a99a7b" /></mesh>
      <mesh position={[1.2, 0.56, 0]}><boxGeometry args={[0.14, 1.12, 0.16]} /><meshStandardMaterial color="#a99a7b" /></mesh>
    </group>
    <group position={contact} ref={(group) => { if (group) orientToGlobe(group, -2.2, 5.7) }}>
      <mesh position={[0, 1, 0]}><boxGeometry args={[1.8, 1.8, 0.14]} /><meshStandardMaterial color="#d2b88b" roughness={0.8} /></mesh>
      <mesh position={[0, 1, 0.1]}><boxGeometry args={[1.38, 1.38, 0.05]} /><meshStandardMaterial color="#728579" roughness={0.95} /></mesh>
      <mesh position={[0, 2.05, 0]}><sphereGeometry args={[0.12, 12, 8]} /><meshStandardMaterial color="#eee2c9" emissive="#aa8858" emissiveIntensity={0.2} /></mesh>
    </group>
  </group>
}

function CloudBelt() {
  const gltf = useLoader(GLTFLoader, `${import.meta.env.BASE_URL}models/assets/cumulus-cloud.glb`)
  const clouds = useMemo(() => {
    const ring = [-155, -112, -68, -24, 20, 64, 108, 152]
    return ring.map((degrees, index) => {
      const angle = THREE.MathUtils.degToRad(degrees)
      const polar = THREE.MathUtils.degToRad(index % 2 ? 76 : 83)
      const normal = new THREE.Vector3(Math.sin(polar) * Math.cos(angle), Math.cos(polar), Math.sin(polar) * Math.sin(angle))
      const position = new THREE.Vector3(GLOBE_CENTER_X, GLOBE_CENTER_Y, GLOBE_CENTER_Z).addScaledVector(normal, GLOBE_RADIUS + 2.3)
      const cloud = gltf.scene.clone(true)
      cloud.position.copy(position)
      cloud.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal)
      cloud.rotateY(angle + Math.PI * 0.18)
      const scale = [1.7, 2.05, 1.55, 1.9][index % 4]
      cloud.scale.setScalar(scale)
      return cloud
    })
  }, [gltf.scene])
  return <group>{clouds.map((cloud, index) => <primitive key={index} object={cloud} />)}</group>
}

function Globe() {
  const [soilColor, soilNormal, soilRoughness] = useLoader(THREE.TextureLoader, [
    `${import.meta.env.BASE_URL}models/assets/ground103/Ground103_1K-JPG_Color.jpg`,
    `${import.meta.env.BASE_URL}models/assets/ground103/Ground103_1K-JPG_NormalGL.jpg`,
    `${import.meta.env.BASE_URL}models/assets/ground103/Ground103_1K-JPG_Roughness.jpg`,
  ])
  soilColor.colorSpace = THREE.SRGBColorSpace
  for (const texture of [soilColor, soilNormal, soilRoughness]) {
    texture.wrapS = THREE.RepeatWrapping
    texture.wrapT = THREE.RepeatWrapping
    texture.repeat.set(7, 4)
  }
  return <mesh position={[GLOBE_CENTER_X, GLOBE_CENTER_Y, GLOBE_CENTER_Z]} receiveShadow castShadow>
    <sphereGeometry args={[GLOBE_RADIUS, 72, 56]} />
    <meshStandardMaterial map={soilColor} normalMap={soilNormal} roughnessMap={soilRoughness} normalScale={new THREE.Vector2(0.28, 0.28)} roughness={0.97} color="#a4a987" />
  </mesh>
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
    orbit.maxDistance = 150
    orbit.minPolarAngle = 0.06
    orbit.maxPolarAngle = Math.PI * 0.47
    orbit.target.set(GLOBE_CENTER_X * DISTRICT_SCALE, (GLOBE_CENTER_Y + GLOBE_RADIUS * 0.46) * DISTRICT_SCALE, 0)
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
    perspective.up.set(0, 1, 0)
    perspective.fov = mobile ? 55 : 44
    perspective.near = 0.1
    perspective.far = 180
    if (selected) {
      const surface = globeSurfacePoint(selected.position[0], selected.position[2], 0.55).multiplyScalar(DISTRICT_SCALE)
      const normal = globeNormal(selected.position[0], selected.position[2])
      desiredTarget.current.copy(surface)
      desiredPosition.current.copy(surface).addScaledVector(normal, mobile ? 8.2 : 10.2).add(new THREE.Vector3(3, 0, 5))
    } else {
      desiredTarget.current.set(GLOBE_CENTER_X * DISTRICT_SCALE, (GLOBE_CENTER_Y + GLOBE_RADIUS * 0.2) * DISTRICT_SCALE, 0)
      const distance = mobile ? 86 : 70
      desiredPosition.current.copy(desiredTarget.current).add(new THREE.Vector3(0, distance, distance * 0.24))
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

function City({ selected, onSelect, night }: { selected: Stop | undefined; onSelect: (stop: Stop) => void; night: boolean }) {
  return <>
    <color attach="background" args={[night ? '#08121e' : '#b7d3db']} />
    <fog attach="fog" args={[night ? '#172838' : '#d0ded3', 52, 120]} />
    <ambientLight intensity={night ? 0.34 : 0.82} color={night ? '#8198bd' : '#ffffff'} />
    <hemisphereLight args={[night ? '#5d7195' : '#eaf4f3', night ? '#18202e' : '#586852', night ? 0.62 : 1.45]} />
    <directionalLight position={[-18, 31, 14]} intensity={night ? 0.72 : 3.2} color={night ? '#8ca9db' : '#fff0d9'} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-42} shadow-camera-right={42} shadow-camera-top={42} shadow-camera-bottom={-42} shadow-bias={-0.0002} />
    <group scale={DISTRICT_SCALE}>
      <Globe />
      <CityModel onSelect={onSelect} night={night} />
      <RoadNetwork />
      <SpecialLandmarks />
      <CloudBelt />
      {stops.map((stop) => <Marker key={stop.id} stop={stop} active={selected?.id === stop.id} onSelect={onSelect} night={night} />)}
    </group>
    <ViewControls selected={selected} />
  </>
}

export default function CityCanvas({ selected, onSelect, night }: { selected: Stop | undefined; onSelect: (stop: Stop) => void; night: boolean }) {
  return <Canvas shadows dpr={[1, 1.35]} frameloop="demand" camera={{ position: [-14, 96, 14], fov: 52, near: 0.1, far: 220 }} gl={{ antialias: true, powerPreference: 'high-performance' }}>
    <Suspense fallback={null}><City selected={selected} onSelect={onSelect} night={night} /></Suspense>
  </Canvas>
}
