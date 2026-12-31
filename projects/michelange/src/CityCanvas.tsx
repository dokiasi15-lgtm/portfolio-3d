import { Suspense, useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { palette, type Stop } from './portfolio-data'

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

function ViewControls() {
  const { camera, gl, invalidate } = useThree()
  const controls = useRef<OrbitControls | null>(null)
  useEffect(() => {
    const orbit = new OrbitControls(camera, gl.domElement)
    orbit.target.set(0, 1.5, 0)
    orbit.enableDamping = true
    orbit.dampingFactor = 0.075
    orbit.minDistance = 8
    orbit.maxDistance = 65
    orbit.maxPolarAngle = Math.PI * 0.48
    const onChange = () => invalidate()
    orbit.addEventListener('change', onChange)
    controls.current = orbit
    return () => {
      orbit.removeEventListener('change', onChange)
      orbit.dispose()
      controls.current = null
    }
  }, [camera, gl, invalidate])
  useFrame(() => controls.current?.update())
  return null
}

function FrameCamera() {
  const { camera, size, invalidate } = useThree()
  useEffect(() => {
    const mobile = size.width < 760
    const perspective = camera as THREE.PerspectiveCamera
    perspective.position.set(0, mobile ? 40 : 25, mobile ? 48 : 32)
    perspective.fov = mobile ? 52 : 40
    perspective.near = 0.1
    perspective.far = 180
    perspective.lookAt(0, 1.2, 0)
    perspective.updateProjectionMatrix()
    invalidate()
  }, [camera, size.width, invalidate])
  return null
}
function City({ selected }: { selected: Stop | undefined }) {
  return <>
    <color attach="background" args={['#b8ced6']} />
    <fog attach="fog" args={['#cbd9d8', 34, 82]} />
    <ambientLight intensity={1.15} />
    <hemisphereLight args={['#eaf5f3', '#756f62', 1.45]} />
    <directionalLight position={[-18, 30, 14]} intensity={3.0} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-42} shadow-camera-right={42} shadow-camera-top={42} shadow-camera-bottom={-42} shadow-bias={-0.0002} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.12, 0]} receiveShadow>
      <planeGeometry args={[150, 150]} />
      <meshStandardMaterial color="#d8d2c4" roughness={1} />
    </mesh>
    <CityModel />
    <FrameCamera />
    <ViewControls />
    {selected && <mesh position={[selected.position[0], 0.06, selected.position[2]]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[0.9, 1.05, 48]} />
      <meshBasicMaterial color={palette.clay} transparent opacity={0.85} />
    </mesh>}
  </>
}

export default function CityCanvas({ selected }: { selected: Stop | undefined; onSelect: (stop: Stop) => void }) {
  return <Canvas shadows dpr={[1, 1.35]} frameloop="demand" camera={{ position: [0, 29, 38], fov: 43, near: 0.1, far: 180 }} gl={{ antialias: true, powerPreference: 'high-performance' }}>
    <Suspense fallback={null}><City selected={selected} /></Suspense>
  </Canvas>
}



