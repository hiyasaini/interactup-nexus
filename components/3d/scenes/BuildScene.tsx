"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { NexusCanvas, Dust, FadeFloor } from "../engine/NexusCanvas";

export const VENTURE_STAGES = ["IDEA", "VALIDATION", "MVP", "COLLABORATION", "PITCH"] as const;

/**
 * One prototype that evolves with the venture. Parts are cumulative, so each stage visibly
 * builds on the last:
 *   IDEA           a glowing seed inside a small glass gem
 *   VALIDATION     a crystal shell grows around it; test rings orbit (experiments, feedback)
 *   MVP            a chrome frame and docking modules assemble around the crystal
 *   COLLABORATION  three teammate pods link in with light beams
 *   PITCH          the whole piece rises, a gold halo and a beam of light — ready to present
 */

/** Smoothly animate a group's scale towards 1 when `on`, towards ~0 when not. */
function useGrow(ref: React.RefObject<THREE.Object3D | null>, on: boolean, speed = 5) {
  const v = useRef(on ? 1 : 0.001);
  useFrame((_, dt) => {
    v.current = THREE.MathUtils.damp(v.current, on ? 1 : 0.001, speed, dt);
    if (ref.current) { ref.current.scale.setScalar(Math.max(0.001, v.current)); ref.current.visible = v.current > 0.01; }
  });
  return v;
}

const glass = { transmission: 0.95, thickness: 0.6, roughness: 0.05, ior: 1.5, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.3 } as const;

function Seed() {
  const core = useRef<THREE.MeshStandardMaterial>(null);
  const sparks = useRef<THREE.Group>(null);
  useFrame((s) => {
    const t = s.clock.elapsedTime;
    if (core.current) core.current.emissiveIntensity = 3.2 + Math.sin(t * 2.4) * 0.8;
    if (sparks.current) sparks.current.rotation.y = t * 0.8;
  });
  return (
    <group>
      <mesh><icosahedronGeometry args={[0.24, 3]} /><meshStandardMaterial ref={core} color="#5A2A0A" emissive="#FF914D" emissiveIntensity={3} roughness={0.3} /></mesh>
      <mesh><icosahedronGeometry args={[0.5, 0]} /><meshPhysicalMaterial color="#FFD9B8" {...glass} flatShading /></mesh>
      <group ref={sparks}>
        {[0, 1, 2, 3].map((k) => (
          <mesh key={k} position={[Math.cos(k * 1.57) * 0.75, Math.sin(k * 2.1) * 0.2, Math.sin(k * 1.57) * 0.75]}>
            <sphereGeometry args={[0.03, 8, 8]} /><meshStandardMaterial color="#000" emissive="#FFC477" emissiveIntensity={4} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function Crystal({ on }: { on: boolean }) {
  const ref = useRef<THREE.Group>(null);
  const rings = useRef<THREE.Group>(null);
  useGrow(ref, on, 3.5);
  useFrame((s, dt) => {
    if (ref.current) ref.current.rotation.y += dt * 0.25;
    if (rings.current) rings.current.children.forEach((c, i) => { c.rotation.z += dt * (0.4 + i * 0.2); c.rotation.x = 1.1 + i * 0.5 + Math.sin(s.clock.elapsedTime * 0.5 + i) * 0.1; });
  });
  return (
    <group ref={ref}>
      <mesh><dodecahedronGeometry args={[1.05, 0]} /><meshPhysicalMaterial color="#BFEFFF" {...glass} flatShading iridescence={0.6} iridescenceIOR={1.3} /></mesh>
      <group ref={rings}>
        {[1.35, 1.55, 1.75].map((r, i) => (
          <mesh key={r}><torusGeometry args={[r, 0.012, 8, 128]} /><meshStandardMaterial color="#0B1226" emissive={i === 1 ? "#438BFF" : "#38D9F5"} emissiveIntensity={2.2} /></mesh>
        ))}
      </group>
    </group>
  );
}

/** Chrome frame: the 12 edges of a cube as struts, plus four docking modules. */
function Frame({ on }: { on: boolean }) {
  const ref = useRef<THREE.Group>(null);
  useGrow(ref, on, 3);
  const struts = useMemo(() => {
    const h = 1.45, out: { p: [number, number, number]; r: [number, number, number] }[] = [];
    for (const a of [-h, h]) for (const b of [-h, h]) {
      out.push({ p: [0, a, b], r: [0, 0, Math.PI / 2] }); // along x
      out.push({ p: [a, 0, b], r: [0, 0, 0] }); // along y
      out.push({ p: [a, b, 0], r: [Math.PI / 2, 0, 0] }); // along z
    }
    return out;
  }, []);
  useFrame((_, dt) => { if (ref.current) ref.current.rotation.y -= dt * 0.12; });
  return (
    <group ref={ref}>
      {struts.map((s, i) => (
        <mesh key={i} position={s.p} rotation={s.r} castShadow><cylinderGeometry args={[0.035, 0.035, 2.9, 12]} /><meshStandardMaterial color="#9AA6BA" metalness={1} roughness={0.38} envMapIntensity={0.8} /></mesh>
      ))}
      {[[1.45, 0, 0], [-1.45, 0, 0], [0, 0, 1.45], [0, 0, -1.45]].map((p, i) => (
        <group key={i} position={p as [number, number, number]} rotation={[0, (i < 2 ? 0 : Math.PI / 2), 0]}>
          <mesh castShadow><boxGeometry args={[0.18, 0.7, 0.7]} /><meshStandardMaterial color="#3A4560" metalness={0.9} roughness={0.35} /></mesh>
          <mesh position={[i % 2 ? -0.095 : 0.095, 0, 0]}><boxGeometry args={[0.01, 0.5, 0.5]} /><meshStandardMaterial color="#000" emissive={i % 2 ? "#38D9F5" : "#FF914D"} emissiveIntensity={1.8} /></mesh>
        </group>
      ))}
    </group>
  );
}

/** Three teammate pods orbit and link to the core with light beams. */
function Team({ on }: { on: boolean }) {
  const ref = useRef<THREE.Group>(null);
  useGrow(ref, on, 3);
  const colors = ["#895BFF", "#38D9F5", "#FF914D"];
  const beam = useMemo(() => new THREE.CylinderGeometry(0.012, 0.012, 1, 8).translate(0, 0.5, 0).rotateX(Math.PI / 2), []);
  useEffect(() => () => beam.dispose(), [beam]);
  useFrame((_, dt) => { if (ref.current) ref.current.rotation.y += dt * 0.35; });
  return (
    <group ref={ref}>
      {colors.map((c, i) => {
        const a = (i / 3) * Math.PI * 2, R = 2.5;
        const p: [number, number, number] = [Math.cos(a) * R, 0.35 * (i - 1), Math.sin(a) * R];
        const len = Math.hypot(...p);
        return (
          <group key={c}>
            <group position={p}>
              <mesh castShadow><sphereGeometry args={[0.32, 32, 32]} /><meshPhysicalMaterial color={c} {...glass} transmission={0.75} /></mesh>
              <mesh><sphereGeometry args={[0.14, 16, 16]} /><meshStandardMaterial color="#000" emissive={c} emissiveIntensity={3} /></mesh>
              <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.36, 0.025, 12, 48]} /><meshStandardMaterial color="#C9D6E8" metalness={1} roughness={0.25} /></mesh>
            </group>
            <mesh geometry={beam} position={[0, 0, 0]} scale={[1, 1, len]} onUpdate={(m) => m.lookAt(...p)}>
              <meshStandardMaterial color="#000" emissive={c} emissiveIntensity={2.4} transparent opacity={0.8} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

/** A soft shaft of stage light: brightest near the prototype, fading upwards and at the sides. */
function LightShaft() {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uColor: { value: new THREE.Color("#FFC477") }, uTime: { value: 0 } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform vec3 uColor; uniform float uTime; varying vec2 vUv;
      void main(){ float w = mix(0.22, 0.5, 1.0 - vUv.y); float x = abs(vUv.x - 0.5);
        float side = 1.0 - smoothstep(w * 0.55, w, x);
        float vert = smoothstep(1.0, 0.25, vUv.y) * smoothstep(0.0, 0.12, vUv.y);
        float shimmer = 0.85 + 0.15 * sin(vUv.y * 18.0 - uTime * 1.5);
        gl_FragColor = vec4(uColor, side * vert * shimmer * 0.16); }`,
  }), []);
  useEffect(() => () => mat.dispose(), [mat]);
  useFrame((_, dt) => { mat.uniforms.uTime.value += dt; });
  return <mesh position={[0, 2.2, -0.2]} material={mat}><planeGeometry args={[5, 7]} /></mesh>;
}

/** Pitch: gold halo and a beam of light. */
function Spotlight({ on }: { on: boolean }) {
  const ref = useRef<THREE.Group>(null);
  const v = useGrow(ref, on, 2.5);
  const halo = useRef<THREE.Mesh>(null);
  useFrame((s, dt) => { if (halo.current) halo.current.rotation.z += dt * 0.5; void s; void v; });
  return (
    <group ref={ref}>
      <mesh ref={halo} position={[0, 2.1, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.9, 0.06, 24, 96]} />
        <meshStandardMaterial color="#FFC477" metalness={1} roughness={0.15} emissive="#FF914D" emissiveIntensity={0.6} />
      </mesh>
      <LightShaft />
    </group>
  );
}

function Pedestal() {
  return (
    <group position={[0, -1.75, 0]}>
      <mesh receiveShadow castShadow><cylinderGeometry args={[1.15, 1.35, 0.26, 96]} /><meshStandardMaterial color="#141C33" metalness={0.85} roughness={0.38} envMapIntensity={0.6} /></mesh>
      <mesh position={[0, 0.135, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[1.13, 0.01, 8, 160]} /><meshStandardMaterial color="#000" emissive="#FF914D" emissiveIntensity={2} /></mesh>
    </group>
  );
}

function Assembly({ stage }: { stage: number }) {
  const lift = useRef<THREE.Group>(null);
  useFrame((s, dt) => {
    if (!lift.current) return;
    const target = stage >= 4 ? 0.35 : 0;
    lift.current.position.y = THREE.MathUtils.damp(lift.current.position.y, target + Math.sin(s.clock.elapsedTime * 0.9) * 0.05, 3, dt);
  });
  return (
    <group ref={lift}>
      <Seed />
      <Crystal on={stage >= 1} />
      <Frame on={stage >= 2} />
      <Team on={stage >= 3} />
      <Spotlight on={stage >= 4} />
    </group>
  );
}

function Rig({ stage }: { stage: number }) {
  const { camera, pointer } = useThree();
  // pull back a little as the prototype grows
  const dist = [6.2, 7.2, 8.2, 9.6, 10.2][stage] ?? 9;
  useFrame((_, dt) => {
    camera.position.lerp(new THREE.Vector3(pointer.x * 0.9, 2.1 + pointer.y * 0.5 + stage * 0.2, dist), 1 - Math.pow(0.04, dt));
    camera.lookAt(0, stage >= 4 ? 0.1 : -0.25, 0);
  });
  return null;
}

export default function BuildScene({ quality, paused, stage, onStage }: { quality: "high" | "low"; paused: boolean; stage: number; onStage: (i: number) => void }) {
  return (
    <NexusCanvas quality={quality} paused={paused} camera={[0, 1.4, 6]} fov={42} fog={[10, 26]} shadows={quality === "high"} rim="#38D9F5" fill="#FF914D">
      <spotLight position={[3, 7, 4]} angle={0.42} penumbra={0.9} intensity={32} color="#FFF1E2" castShadow={quality === "high"} shadow-mapSize-width={1024} shadow-mapSize-height={1024} />
      <Dust count={quality === "high" ? 240 : 100} radius={12} color="#FFC477" size={0.025} />
      <group onClick={(e) => { e.stopPropagation(); onStage((stage + 1) % VENTURE_STAGES.length); }}>
        <Assembly stage={stage} />
      </group>
      <Pedestal />
      <FadeFloor y={-1.88} radius={5.5} />
      <Rig stage={stage} />
    </NexusCanvas>
  );
}
