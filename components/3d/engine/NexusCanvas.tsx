"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { SoftBloom } from "./SoftBloom";
import { useNavigating } from "./navigating";

/**
 * Shared canvas for every NEXUS scene: consistent camera, fog, DPR, pausing — and one lighting
 * language: image-based environment light (for real reflections on metal and glass), a key light,
 * a coloured rim light, a soft fill, optional soft shadows, and a *selective* bloom that only
 * catches emissive highlights (threshold near 1), so nothing turns into a blur.
 */
export function NexusCanvas({
  children, quality, paused, camera = [0, 0, 10], fov = 45, fog = [14, 32], className = "absolute inset-0",
  environment = true, lights = true, bloom = true, shadows = false, rim = "#38D9F5", fill = "#895BFF", exposure = 1.05, clear = "#080B18",
}: {
  children: ReactNode;
  quality: "high" | "low";
  paused: boolean;
  camera?: [number, number, number];
  fov?: number;
  fog?: [number, number] | null;
  className?: string;
  environment?: boolean;
  lights?: boolean;
  bloom?: boolean;
  shadows?: boolean;
  rim?: string;
  fill?: string;
  exposure?: number;
  /** page colour behind the scene, used when the bloom pass makes the canvas opaque */
  clear?: string;
}) {
  const navigating = useNavigating();
  // Shaders compile in the background (KHR_parallel_shader_compile) before the first frame,
  // so mounting a scene does not freeze the page; the canvas fades in once it can draw.
  const [ready, setReady] = useState(false);
  const onReady = useCallback(() => setReady(true), []);
  // If this device can't hold a smooth frame rate, step down once: native resolution and no bloom pass.
  const [lean, setLean] = useState(false);
  const desktop = typeof window !== "undefined" && window.innerWidth >= 768;
  const dpr: [number, number] = lean ? [1, 1] : quality === "high" ? [1, 1.75] : [1, 1.25];
  return (
    <div className={`${className} transition-opacity duration-300 ${ready ? "opacity-100" : "opacity-0"}`} aria-hidden>
      <Canvas
        dpr={dpr}
        shadows={shadows ? "percentage" : false} /* PCFSoftShadowMap was removed in three r18x; PCF is the soft path now */
        camera={{ position: camera, fov, near: 0.1, far: 120 }}
        gl={{ antialias: quality === "high" || desktop, alpha: true, powerPreference: "high-performance" }}
        frameloop={!ready || paused || navigating ? "never" : "always"}
        onCreated={({ gl }) => {
          // The bloom pass renders opaque, so clear to the page colour; edges are feathered by the host.
          if (bloom && quality === "high") gl.setClearColor(clear, 1); else gl.setClearColor(0x000000, 0);
          gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = exposure;
        }}
      >
        {fog && <fog attach="fog" args={["#080B18", fog[0], fog[1]]} />}
        {environment && <LocalEnvironment />}
        {lights && <StageLights rim={rim} fill={fill} shadows={shadows} />}
        {children}
        {bloom && quality === "high" && !lean && <SoftBloom />}
        <PerformanceMonitor bounds={() => [45, 120]} flipflops={1} onDecline={() => setLean(true)} />
        <Warmup onReady={onReady} />
      </Canvas>
    </div>
  );
}

/** Compiles every material in the scene asynchronously, then lets the frame loop start. */
function Warmup({ onReady }: { onReady: () => void }) {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    let done = false;
    const go = () => { if (!done) { done = true; onReady(); } };
    const safety = window.setTimeout(go, 500); // never hold the scene back long: slow drivers compile on the first frames instead
    // wait one task so sibling effects (environment, lights) have attached
    const t = window.setTimeout(() => { gl.compileAsync(scene, camera).then(go, go); }, 0);
    return () => { done = true; clearTimeout(safety); clearTimeout(t); };
  }, [gl, scene, camera, onReady]);
  return null;
}

/** Key + rim + fill: gives every object a lit side, a coloured edge and readable form. */
export function StageLights({ rim = "#38D9F5", fill = "#895BFF", shadows = false }: { rim?: string; fill?: string; shadows?: boolean }) {
  return (
    <>
      <ambientLight intensity={0.18} color="#9FB3FF" />
      <hemisphereLight args={["#BFD8FF", "#0B1226", 0.35]} />
      <directionalLight
        position={[4, 6, 5]} intensity={1.6} color="#FFF4E6" castShadow={shadows}
        shadow-mapSize-width={1024} shadow-mapSize-height={1024} shadow-bias={-0.0004} shadow-radius={6}
        shadow-camera-left={-6} shadow-camera-right={6} shadow-camera-top={6} shadow-camera-bottom={-6}
      />
      <directionalLight position={[-5, 3, -6]} intensity={2.2} color={rim} />
      <pointLight position={[-4, 1.5, 4]} intensity={6} distance={12} decay={2} color={fill} />
    </>
  );
}

/** Image-based lighting generated locally (no HDR download) — gives metals real reflections. */
function LocalEnvironment() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const env = pmrem.fromScene(room, 0.04, 0.1, 100, { size: 128 }).texture; // 128² is plenty for soft reflections and 4× cheaper
    room.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); (m.material as THREE.Material | undefined)?.dispose?.(); });
    scene.environment = env;
    scene.environmentIntensity = 0.75;
    return () => { scene.environment = null; env.dispose(); pmrem.dispose(); };
  }, [gl, scene]);
  return null;
}

/** A dark, slightly reflective stage floor that fades out at its edge (no hard horizon). */
export function FadeFloor({ y = -1.5, radius = 4, color = "#070A16" }: { y?: number; radius?: number; color?: string }) {
  const fade = useMemo(() => {
    const c = document.createElement("canvas"); c.width = c.height = 128;
    const g = c.getContext("2d")!; const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, "#bbb"); gr.addColorStop(0.45, "#555"); gr.addColorStop(1, "#000");
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }, []);
  useEffect(() => () => fade.dispose(), [fade]);
  return (
    <mesh position={[0, y, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <circleGeometry args={[radius, 96]} />
      <meshStandardMaterial color={color} metalness={0.35} roughness={0.75} envMapIntensity={0.2} alphaMap={fade} transparent depthWrite={false} />
    </mesh>
  );
}

/** Background dust shared by scenes: slow, layered, additive. */
export function Dust({ count = 600, radius = 14, color = "#38D9F5", size = 0.035, speed = 0.02 }: { count?: number; radius?: number; color?: string; size?: number; speed?: number }) {
  const ref = useRef<THREE.Points>(null);
  const geom = useMemo(() => {
    const p = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = radius * Math.cbrt(Math.random());
      const t = Math.random() * Math.PI * 2, u = Math.random() * 2 - 1, s = Math.sqrt(1 - u * u);
      p.set([r * s * Math.cos(t), r * u * 0.7, r * s * Math.sin(t)], i * 3);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3)); return g;
  }, [count, radius]);
  useEffect(() => () => geom.dispose(), [geom]);
  useFrameRotate(ref, speed);
  return (
    <points ref={ref} geometry={geom}>
      <pointsMaterial color={color} size={size} sizeAttenuation transparent opacity={0.6} depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  );
}

function useFrameRotate(ref: React.RefObject<THREE.Object3D | null>, speed: number) {
  useFrame((_, dt) => { if (ref.current) ref.current.rotation.y += dt * speed; });
}

/** Fresnel "hologram" material: bright edges, transparent centre. */
export function useHoloMaterial(color: string, opacity = 0.9) {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uColor: { value: new THREE.Color(color) }, uTime: { value: 0 }, uOpacity: { value: opacity }, uBoost: { value: 0 } },
    vertexShader: `varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.0); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); vP=position; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform vec3 uColor; uniform float uTime; uniform float uOpacity; uniform float uBoost; varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main(){ float f = pow(1.0 - abs(dot(vN, vV)), 2.0); float scan = 0.6 + 0.4 * sin(vP.y * 28.0 - uTime * 3.0);
      float a = (f * 0.9 + 0.08) * scan * uOpacity + uBoost * 0.35; gl_FragColor = vec4(uColor * (1.0 + uBoost), a); }`,
  }), [color, opacity]);
  useEffect(() => () => mat.dispose(), [mat]);
  useFrame((_, dt) => { mat.uniforms.uTime.value += dt; });
  return mat;
}

export const FONT_URL = "/fonts/space-grotesk-latin-600-normal.woff";
