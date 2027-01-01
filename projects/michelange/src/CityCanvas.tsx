import { Suspense, useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { stops, type Stop } from './portfolio-data'

const configureGLTFLoader = (loader: GLTFLoader) => loader.setMeshoptDecoder(MeshoptDecoder)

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

function CityModel({ onSelect, night, compact }: { onSelect: (stop: Stop) => void; night: boolean; compact: boolean }) {
  const gltf = useLoader(GLTFLoader, `${import.meta.env.BASE_URL}models/michelange-city.glb`, configureGLTFLoader)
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
    // Spread the portfolio's landmarks around the globe while preserving each Blender model.
    for (const stop of stops) {
      const landmark = clone.getObjectByName(stop.landmark)
      if (!landmark || landmark === clone || !landmark.parent) continue
      const landmarkCenter = new THREE.Box3().setFromObject(landmark).getCenter(new THREE.Vector3())
      const targetCenter = new THREE.Vector3(stop.position[0], landmarkCenter.y, stop.position[2])
      const localStart = landmark.parent.worldToLocal(landmarkCenter.clone())
      const localTarget = landmark.parent.worldToLocal(targetCenter)
      landmark.position.add(localTarget.sub(localStart))
      clone.updateMatrixWorld(true)
    }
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
        object.castShadow = !compact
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

function smoothRoad(points: [number, number][]) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal')
  return curve.getPoints(Math.max(18, points.length * 9)).map((point) => [point.x, point.z] as [number, number])
}

const roadPaths: [number, number][][] = [
  [[-9.5, 0], [-9.3, -2.3], [-9.4, -5], [-9.5, -7.5], [-9.5, -10]],
  [[-9.5, 0], [-7, -1.2], [-4.8, -3.4], [-3, -7]],
  [[-9.5, 0], [-12, -1.6], [-15, -2.5], [-18, -1.5], [-20, 0]],
  [[-9.5, 0], [-7.5, 1.8], [-5, 3], [-2, 3.5]],
  [[-9.5, 0], [-9.6, 2.8], [-9.5, 6], [-9.5, 10]],
  [[-9.5, 0], [-12.3, 1.8], [-14.5, 4], [-16, 6]],
  [[-9.5, 0], [-12.5, -2], [-14.5, -4.8], [-16, -6.5]],
  [[-9.5, 0], [-7, 3], [-5.2, 6], [-4, 9]],
  [[-9.5, 0], [-7.4, -3.8], [-5.8, -7.6], [-4.5, -11]],
  [[-9.5, 0], [-7.8, -1.6], [-6.5, -2.4], [-5.5, -3]],
]

function RoadNetwork({ compact }: { compact: boolean }) {
  const gltf = useLoader(GLTFLoader, `${import.meta.env.BASE_URL}models/assets/dirt-road.glb`, configureGLTFLoader)
  const tiles = useMemo(() => {
    const placements: { position: THREE.Vector3; rotation: THREE.Quaternion }[] = []
    roadPaths.forEach((path, pathIndex) => {
      const samples = smoothRoad(path)
      let lastPlaced: THREE.Vector3 | undefined
      const tileSpacing = compact ? 2.35 : 1.75
      samples.forEach((sample, index) => {
        const point = new THREE.Vector3(sample[0], 0, sample[1])
        if (pathIndex > 0 && point.distanceTo(new THREE.Vector3(-9.5, 0, 0)) < tileSpacing) return
        if (lastPlaced && point.distanceTo(lastPlaced) < tileSpacing) return
        const before = samples[Math.max(0, index - 1)]
        const after = samples[Math.min(samples.length - 1, index + 1)]
        const beforeSurface = globeSurfacePoint(before[0], before[1])
        const afterSurface = globeSurfacePoint(after[0], after[1])
        const normal = globeNormal(sample[0], sample[1])
        const tangent = afterSurface.sub(beforeSurface).projectOnPlane(normal).normalize()
        const right = new THREE.Vector3().crossVectors(normal, tangent).normalize()
        const frame = new THREE.Matrix4().makeBasis(right, normal, tangent)
        placements.push({ position: globeSurfacePoint(sample[0], sample[1], 0.055), rotation: new THREE.Quaternion().setFromRotationMatrix(frame) })
        lastPlaced = point
      })
    })
    gltf.scene.updateMatrixWorld(true)
    const inverseRoot = gltf.scene.matrixWorld.clone().invert()
    const sourceMeshes: THREE.Mesh[] = []
    gltf.scene.traverse((object) => { if (object instanceof THREE.Mesh) sourceMeshes.push(object) })
    return sourceMeshes.map((source) => {
      const instances = new THREE.InstancedMesh(source.geometry, source.material, placements.length)
      instances.castShadow = !compact
      instances.receiveShadow = true
      const sourceTransform = inverseRoot.clone().multiply(source.matrixWorld)
      placements.forEach((placement, index) => {
        const tileScale = compact ? 0.2 : 0.17
        const tileTransform = new THREE.Matrix4().compose(placement.position, placement.rotation, new THREE.Vector3(tileScale, tileScale, tileScale))
        instances.setMatrixAt(index, tileTransform.multiply(sourceTransform))
      })
      instances.instanceMatrix.needsUpdate = true
      instances.computeBoundingBox()
      instances.computeBoundingSphere()
      return instances
    })
  }, [gltf.scene, compact])
  return <group>{tiles.map((mesh, index) => <primitive key={index} object={mesh} />)}</group>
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
  const map = globeSurfacePoint(-5.5, -3, 0.04)
  const memorial = globeSurfacePoint(-16, 6, 0.04)
  const contact = globeSurfacePoint(-4, 9, 0.04)
  return <group>
    <group position={map} rotation={[0, -0.22, 0]} ref={(group) => { if (group) orientToGlobe(group, -5.5, -3) }}>
      <mesh position={[0, 0.36, 0]}><boxGeometry args={[2.4, 0.18, 1.7]} /><meshStandardMaterial color="#c9bea7" roughness={0.9} /></mesh>
      <mesh position={[0, 0.48, 0]}><boxGeometry args={[2.14, 0.08, 1.43]} /><meshStandardMaterial color="#526650" roughness={0.96} /></mesh>
      <mesh position={[0, 0.54, 0]}><boxGeometry args={[1.75, 0.025, 0.11]} /><meshStandardMaterial color="#e1c994" roughness={0.8} /></mesh>
      <mesh position={[-0.24, 0.56, 0]}><boxGeometry args={[0.1, 0.025, 1.12]} /><meshStandardMaterial color="#e1c994" roughness={0.8} /></mesh>
      <mesh position={[0.18, 0.59, -0.25]}><coneGeometry args={[0.16, 0.32, 4]} /><meshStandardMaterial color="#d4865c" roughness={0.7} /></mesh>
      <mesh position={[0, 0.8, -0.66]}><cylinderGeometry args={[0.045, 0.045, 0.38, 8]} /><meshStandardMaterial color="#d7c7a5" /></mesh>
      <mesh position={[0, 1.02, -0.66]}><sphereGeometry args={[0.09, 10, 8]} /><meshStandardMaterial color="#e8ca8d" emissive="#8d6446" emissiveIntensity={0.18} /></mesh>
    </group>
    <group position={memorial} ref={(group) => { if (group) orientToGlobe(group, -16, 6) }}>
      <mesh position={[0, 0.1, 0]}><cylinderGeometry args={[1.2, 1.35, 0.2, 32]} /><meshStandardMaterial color="#c7b79b" roughness={0.94} /></mesh>
      <mesh position={[0, 0.9, 0]}><cylinderGeometry args={[0.14, 0.28, 1.45, 5]} /><meshStandardMaterial color="#ad7658" roughness={0.8} /></mesh>
      <mesh position={[0, 1.85, 0]}><octahedronGeometry args={[0.23, 0]} /><meshStandardMaterial color="#e1c58e" emissive="#8d6446" emissiveIntensity={0.16} /></mesh>
    </group>
    <group position={contact} ref={(group) => { if (group) orientToGlobe(group, -4, 9) }}>
      <mesh position={[0, 1, 0]}><boxGeometry args={[1.8, 1.8, 0.14]} /><meshStandardMaterial color="#d2b88b" roughness={0.8} /></mesh>
      <mesh position={[0, 1, 0.1]}><boxGeometry args={[1.38, 1.38, 0.05]} /><meshStandardMaterial color="#728579" roughness={0.95} /></mesh>
      <mesh position={[0, 2.05, 0]}><sphereGeometry args={[0.12, 12, 8]} /><meshStandardMaterial color="#eee2c9" emissive="#aa8858" emissiveIntensity={0.2} /></mesh>
    </group>
  </group>
}

const landscapeSpots = [
  { asset: 0, position: [-13.2, -9] as [number, number], scale: 0.72 },
  { asset: 1, position: [-1.5, -12] as [number, number], scale: 0.8 },
  { asset: 0, position: [-17.3, -3.6] as [number, number], scale: 0.86 },
  { asset: 1, position: [-12.5, -5.2] as [number, number], scale: 0.72 },
  { asset: 0, position: [-5.5, 1] as [number, number], scale: 0.7 },
  { asset: 1, position: [-15.8, 9] as [number, number], scale: 0.78 },
  { asset: 0, position: [-6.2, 7.4] as [number, number], scale: 0.85 },
  { asset: 1, position: [-18.3, 3] as [number, number], scale: 0.68 },
  { asset: 2, position: [-12.2, -4.5] as [number, number], scale: 0.5 },
  { asset: 3, position: [-3.2, -1.2] as [number, number], scale: 0.46 },
  { asset: 2, position: [-13.4, 10.4] as [number, number], scale: 0.56 },
  { asset: 3, position: [-3.8, 5.5] as [number, number], scale: 0.4 },
]

function GlobeLandscape() {
  const [oak, detailed, rockA, rockD, pond] = useLoader(GLTFLoader, [
    `${import.meta.env.BASE_URL}models/assets/tree-oak.glb`,
    `${import.meta.env.BASE_URL}models/assets/tree-detailed.glb`,
    `${import.meta.env.BASE_URL}models/assets/rock-large-a.glb`,
    `${import.meta.env.BASE_URL}models/assets/rock-large-d.glb`,
    `${import.meta.env.BASE_URL}models/assets/pond.glb`,
  ], configureGLTFLoader)
  const objects = useMemo(() => {
    const sources = [oak, detailed, rockA, rockD]
    const instances = landscapeSpots.map((spot, index) => {
      const object = sources[spot.asset].scene.clone(true)
      object.position.copy(globeSurfacePoint(spot.position[0], spot.position[1], 0.04))
      orientToGlobe(object, spot.position[0], spot.position[1])
      object.rotateY(index * 1.71)
      object.scale.setScalar(spot.scale)
      object.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.castShadow = true
          child.receiveShadow = true
        }
      })
      return object
    })
    const water = pond.scene.clone(true)
    water.position.copy(globeSurfacePoint(-13, 10, 0.06))
    orientToGlobe(water, -13, 10)
    water.rotateY(0.55)
    water.scale.setScalar(0.78)
    water.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.castShadow = true
        child.receiveShadow = true
      }
    })
    instances.push(water)
    return instances
  }, [oak.scene, detailed.scene, rockA.scene, rockD.scene, pond.scene])
  return <group>{objects.map((object, index) => <primitive key={index} object={object} />)}</group>
}

function CloudBelt({ compact }: { compact: boolean }) {
  const gltf = useLoader(GLTFLoader, `${import.meta.env.BASE_URL}models/assets/cumulus-cloud.glb`, configureGLTFLoader)
  const clouds = useMemo(() => {
    const ring = compact ? [-135, -45, 45, 135] : [-155, -112, -68, -24, 20, 64, 108, 152]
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
  }, [gltf.scene, compact])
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

function selectedGlobeAngle(selected: Stop | undefined) {
  if (!selected) return 0
  const dx = selected.position[0] - GLOBE_CENTER_X
  const dz = selected.position[2] - GLOBE_CENTER_Z
  return -Math.atan2(dx, dz)
}

function turnY(vector: THREE.Vector3, angle: number) {
  return vector.applyAxisAngle(new THREE.Vector3(0, 1, 0), angle)
}

function GlobeTurn({ selected, children }: { selected: Stop | undefined; children: React.ReactNode }) {
  const group = useRef<THREE.Group | null>(null)
  const { invalidate } = useThree()
  const targetAngle = useRef(0)
  useEffect(() => {
    targetAngle.current = selectedGlobeAngle(selected)
    invalidate()
  }, [selected, invalidate])
  useFrame(() => {
    const globe = group.current
    if (!globe) return
    const current = globe.rotation.y
    const difference = Math.atan2(Math.sin(targetAngle.current - current), Math.cos(targetAngle.current - current))
    if (Math.abs(difference) > 0.001) {
      globe.rotation.y += difference * 0.075
      invalidate()
    } else if (globe.rotation.y !== targetAngle.current) {
      globe.rotation.y = targetAngle.current
      invalidate()
    }
  })
  return <group position={[GLOBE_CENTER_X * DISTRICT_SCALE, 0, GLOBE_CENTER_Z * DISTRICT_SCALE]}>
    <group ref={group}>
      <group position={[-GLOBE_CENTER_X * DISTRICT_SCALE, 0, -GLOBE_CENTER_Z * DISTRICT_SCALE]}>{children}</group>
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
      const angle = selectedGlobeAngle(selected)
      turnY(surface.sub(new THREE.Vector3(GLOBE_CENTER_X * DISTRICT_SCALE, 0, GLOBE_CENTER_Z * DISTRICT_SCALE)), angle).add(new THREE.Vector3(GLOBE_CENTER_X * DISTRICT_SCALE, 0, GLOBE_CENTER_Z * DISTRICT_SCALE))
      turnY(normal, angle)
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

function SceneAssetGate({ onReady }: { onReady: () => void }) {
  const base = import.meta.env.BASE_URL
  useLoader(GLTFLoader, [
    `${base}models/michelange-city.glb`,
    `${base}models/assets/dirt-road.glb`,
    `${base}models/assets/cumulus-cloud.glb`,
    `${base}models/assets/tree-oak.glb`,
    `${base}models/assets/tree-detailed.glb`,
    `${base}models/assets/rock-large-a.glb`,
    `${base}models/assets/rock-large-d.glb`,
    `${base}models/assets/pond.glb`,
  ], configureGLTFLoader)
  useLoader(THREE.TextureLoader, [
    `${base}models/assets/ground103/Ground103_1K-JPG_Color.jpg`,
    `${base}models/assets/ground103/Ground103_1K-JPG_NormalGL.jpg`,
    `${base}models/assets/ground103/Ground103_1K-JPG_Roughness.jpg`,
  ])
  useEffect(() => { onReady() }, [onReady])
  return null
}

function City({ selected, onSelect, night, onReady, compact }: { selected: Stop | undefined; onSelect: (stop: Stop) => void; night: boolean; onReady: () => void; compact: boolean }) {
  return <>
    <SceneAssetGate onReady={onReady} />
    <color attach="background" args={[night ? '#08121e' : '#b7d3db']} />
    <fog attach="fog" args={[night ? '#172838' : '#d0ded3', 52, 120]} />
    <ambientLight intensity={night ? 0.34 : 0.82} color={night ? '#8198bd' : '#ffffff'} />
    <hemisphereLight args={[night ? '#5d7195' : '#eaf4f3', night ? '#18202e' : '#586852', night ? 0.62 : 1.45]} />
    <directionalLight position={[-18, 31, 14]} intensity={night ? 0.72 : 3.2} color={night ? '#8ca9db' : '#fff0d9'} castShadow={!compact} shadow-mapSize={compact ? [512, 512] : [1024, 1024]} shadow-camera-left={-42} shadow-camera-right={42} shadow-camera-top={42} shadow-camera-bottom={-42} shadow-bias={-0.0002} />
    <GlobeTurn selected={selected}>
      <group scale={DISTRICT_SCALE}>
        <Globe />
        <CityModel onSelect={onSelect} night={night} compact={compact} />
        <RoadNetwork compact={compact} />
        <SpecialLandmarks />
        <GlobeLandscape />
        <CloudBelt compact={compact} />
        {stops.map((stop) => <Marker key={stop.id} stop={stop} active={selected?.id === stop.id} onSelect={onSelect} night={night} />)}
      </group>
    </GlobeTurn>
    <ViewControls selected={selected} />
  </>
}

export default function CityCanvas({ selected, onSelect, night, onReady }: { selected: Stop | undefined; onSelect: (stop: Stop) => void; night: boolean; onReady: () => void }) {
  const compact = window.matchMedia('(max-width: 760px)').matches
  return <Canvas shadows={!compact} dpr={compact ? 1 : [1, 1.2]} frameloop="demand" camera={{ position: [-14, 96, 14], fov: 52, near: 0.1, far: 220 }} gl={{ antialias: !compact, powerPreference: 'high-performance' }}>
    <Suspense fallback={null}><City selected={selected} onSelect={onSelect} night={night} onReady={onReady} compact={compact} /></Suspense>
  </Canvas>
}
