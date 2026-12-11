"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { Billboard, Text } from "@react-three/drei";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { NexusCanvas, Dust, FadeFloor, FONT_URL } from "../engine/NexusCanvas";

export interface PortalDef { id: string; label: string; color: string }

function Vortex({ color, energy }: { color: string; energy: React.RefObject<number> }) {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(color) }, uEnergy: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `uniform float uTime; uniform vec3 uColor; uniform float uEnergy; varying vec2 vUv;
      void main(){ vec2 p = vUv - 0.5; float r = length(p) * 2.0; if (r > 1.0) discard;
        float a = atan(p.y, p.x);
        float swirl = sin(a * 5.0 + r * 14.0 - uTime * (2.0 + uEnergy * 4.0)) * 0.5 + 0.5;
        float core = smoothstep(1.0, 0.0, r);
        float v = swirl * core * (0.35 + uEnergy * 0.6) + smoothstep(0.35, 0.0, r) * (0.4 + uEnergy);
        gl_FragColor = vec4(mix(uColor, vec3(1.0), smoothstep(0.3, 0.0, r) * 0.6) * v, v * (1.0 - r * 0.5)); }`,
  }), [color]);
  useEffect(() => () => mat.dispose(), [mat]);
  useFrame((_, dt) => { mat.uniforms.uTime.value += dt; mat.uniforms.uEnergy.value = THREE.MathUtils.lerp(mat.uniforms.uEnergy.value, energy.current ?? 0, 0.1); });
  return <mesh material={mat}><circleGeometry args={[1.05, 64]} /></mesh>;
}

/** Particles drawn into the portal, faster when it is energised. */
function Inflow({ color, energy }: { color: string; energy: React.RefObject<number> }) {
  const N = 120;
  const seeds = useMemo(() => Array.from({ length: N }, () => ({ a: Math.random() * Math.PI * 2, r: 1.4 + Math.random() * 1.6, s: 0.2 + Math.random() * 0.5, o: Math.random() })), []);
  const geom = useMemo(() => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 3), 3)); return g; }, []);
  useEffect(() => () => geom.dispose(), [geom]);
  useFrame((s) => {
    const t = s.clock.elapsedTime;
    const e = energy.current ?? 0;
    const a = geom.getAttribute("position") as THREE.BufferAttribute;
    seeds.forEach((p, i) => {
      const k = (t * p.s * (1 + e * 2) + p.o) % 1;
      const r = p.r * (1 - k);
      const ang = p.a + k * 3;
      a.setXYZ(i, Math.cos(ang) * r, Math.sin(ang) * r, (1 - k) * 1.2);
    });
    a.needsUpdate = true;
  });
  return (<points geometry={geom}><pointsMaterial color={color} size={0.05} sizeAttenuation transparent opacity={0.85} depthWrite={false} blending={THREE.AdditiveBlending} /></points>);
}

function Portal({ def, pos, active, onSelect, onHover }: { def: PortalDef; pos: THREE.Vector3; active: boolean; onSelect: () => void; onHover: (on: boolean) => void }) {
  const energy = useRef(0);
  const hover = useRef(false);
  const ring = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  useFrame((s, dt) => {
    energy.current = THREE.MathUtils.lerp(energy.current, hover.current || active ? 1 : 0.1, 0.08);
    // floating: a slow, individual bob, lifted a little when energised
    if (body.current) body.current.position.y = pos.y + Math.sin(s.clock.elapsedTime * 0.7 + pos.x) * 0.07 + energy.current * 0.08;
    if (ring.current) {
      ring.current.rotation.z += dt * (0.2 + energy.current);
      const k = 1 + energy.current * 0.12;
      ring.current.scale.setScalar(k);
    }
  });
  return (
    <group ref={body} position={pos} rotation={[0, -pos.x * 0.12, 0]}>
      <group ref={ring}>
        <mesh castShadow><torusGeometry args={[1.15, 0.09, 32, 128]} /><meshStandardMaterial color="#C9D6E8" metalness={1} roughness={0.2} envMapIntensity={1.3} /></mesh>
        <mesh><torusGeometry args={[1.02, 0.018, 12, 128]} /><meshStandardMaterial color="#000" emissive={def.color} emissiveIntensity={2.4} /></mesh>
        <mesh><torusGeometry args={[1.28, 0.008, 8, 128]} /><meshStandardMaterial color="#000" emissive={def.color} emissiveIntensity={1.4} /></mesh>
        {/* three small light beads travel the outer orbit (instead of square markers) */}
        {[0, 1, 2].map((i) => (
          <mesh key={i} position={[Math.cos((i / 3) * Math.PI * 2 + 0.5) * 1.28, Math.sin((i / 3) * Math.PI * 2 + 0.5) * 1.28, 0]}>
            <sphereGeometry args={[i === 0 ? 0.055 : 0.035, 16, 16]} />
            <meshBasicMaterial color={def.color} toneMapped={false} />
          </mesh>
        ))}
      </group>
      <Vortex color={def.color} energy={energy} />
      <Inflow color={def.color} energy={energy} />
      <mesh
        visible={false}
        onClick={(e) => { e.stopPropagation(); onSelect(); }}
        onPointerOver={(e) => { e.stopPropagation(); hover.current = true; onHover(true); document.body.style.cursor = "pointer"; }}
        onPointerOut={() => { hover.current = false; onHover(false); document.body.style.cursor = ""; }}
      >
        <circleGeometry args={[1.4, 24]} />
      </mesh>
      <Billboard position={[0, -1.72, 0]}>
        <Text font={FONT_URL} fontSize={0.24} letterSpacing={0.2} color="#F4F5FF" anchorX="center" anchorY="top" maxWidth={3} textAlign="center">{def.label.toUpperCase()}</Text>
      </Billboard>
    </group>
  );
}

function Network({ points, hubY }: { points: THREE.Vector3[]; hubY: number }) {
  const line = useMemo(() => {
    const hub = new THREE.Vector3(0, hubY, -1.5);
    const seg: THREE.Vector3[] = [];
    points.forEach((p, i) => { seg.push(hub, p); if (i < points.length - 1) seg.push(p, points[i + 1]); });
    return new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(seg), new THREE.LineBasicMaterial({ color: "#38D9F5", transparent: true, opacity: 0.25 }));
  }, [points, hubY]);
  useEffect(() => () => { line.geometry.dispose(); (line.material as THREE.Material).dispose(); }, [line]);
  return (
    <group>
      <primitive object={line} />
      <mesh position={[0, hubY, -1.5]}><icosahedronGeometry args={[0.25, 3]} /><meshStandardMaterial color="#5A2A0A" emissive="#FF914D" emissiveIntensity={3} /></mesh>
    </group>
  );
}

export default function PortalScene({ quality, paused, portals, active, onSelect, onHover }: { quality: "high" | "low"; paused: boolean; portals: PortalDef[]; active: string | null; onSelect: (id: string) => void; onHover: (id: string | null) => void }) {
  return (
    <NexusCanvas quality={quality} paused={paused} camera={[0, 0.6, 7.2]} fov={48} fog={[11, 26]} shadows={quality === "high"} rim="#895BFF" fill="#38D9F5">
      <ambientLight intensity={0.35} />
      <pointLight position={[0, 3, 5]} intensity={18} color="#ffffff" />
      <spotLight position={[0, 7, 4]} angle={0.7} penumbra={0.9} intensity={40} color="#DDE8FF" castShadow={quality === "high"} shadow-mapSize-width={1024} shadow-mapSize-height={1024} />
      <Dust count={quality === "high" ? 400 : 160} radius={14} />
      <Stage portals={portals} active={active} onSelect={onSelect} onHover={onHover} />
    </NexusCanvas>
  );
}

/**
 * Wide stages: the four portals in one arc. Narrow stages (phones, portrait tablets): a 2×2 grid,
 * with the camera distance fitted so every ring and its label stays inside the frame.
 */
function Stage({ portals, active, onSelect, onHover }: { portals: PortalDef[]; active: string | null; onSelect: (id: string) => void; onHover: (id: string | null) => void }) {
  const { camera, size } = useThree();
  const aspect = size.width / Math.max(1, size.height);
  const grid = aspect < 1.5;
  const pos = useMemo(() => portals.map((_, i) => {
    if (grid) return new THREE.Vector3((i % 2 ? 1 : -1) * 1.75, i < 2 ? 1.35 : -2.75, 0);
    const x = (i - (portals.length - 1) / 2) * 3.3;
    return new THREE.Vector3(x, 0, -Math.abs(x) * 0.25);
  }), [portals, grid]);
  useFrame(() => {
    const t = Math.tan(((48 / 2) * Math.PI) / 180);
    // half-extent to keep visible (rings + labels), measured from the stage centre
    const [hw, hh, cy] = grid ? [3.4, 4.6, -0.85] : [6.8, 3.1, 0.05];
    const need = Math.max(hw / (t * aspect), hh / t) + 0.4;
    const z = grid ? need : Math.max(7.2, need);
    camera.position.z = THREE.MathUtils.lerp(camera.position.z, z, 0.2);
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, grid ? cy : 0.6, 0.2);
    camera.rotation.set(0, 0, 0); // look straight ahead, as before; the vertical offset frames the grid
  });
  return (
    <>
      <Backdrop />
      {!grid && (
        <>
          {/* a stage the portals float above: reflective floor, a light pool under each portal */}
          <FadeFloor y={-2.4} radius={12} color="#0B1230" />
          {pos.map((p, i) => <LightPool key={portals[i].id} x={p.x} z={p.z} color={portals[i].color} on={active === portals[i].id} />)}
        </>
      )}
      <Network points={pos} hubY={grid ? 3.05 : 2.6} />
      {portals.map((p, i) => <Portal key={p.id} def={p} pos={pos[i]} active={active === p.id} onSelect={() => onSelect(p.id)} onHover={(on) => onHover(on ? p.id : null)} />)}
    </>
  );
}

let _pool: THREE.CanvasTexture | null = null;
function poolTex() {
  if (_pool) return _pool;
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const g = c.getContext("2d")!; const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, "rgba(255,255,255,.95)"); gr.addColorStop(0.35, "rgba(255,255,255,.35)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return (_pool = new THREE.CanvasTexture(c));
}

/** The portal's colour pooled on the floor beneath it — brighter for the chosen audience. */
function LightPool({ x, z, color, on }: { x: number; z: number; color: string; on: boolean }) {
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  useFrame((_, dt) => { if (mat.current) mat.current.opacity = THREE.MathUtils.damp(mat.current.opacity, on ? 0.75 : 0.35, 4, dt); });
  return (
    <mesh position={[x, -2.38, z]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[3.6, 2.4]} />
      <meshBasicMaterial ref={mat} map={poolTex()} color={color} transparent opacity={0.35} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
    </mesh>
  );
}

/** A deep, softly lit horizon behind the portals, so they float in a space rather than a box. */
function Backdrop() {
  return (
    <mesh position={[0, 0.4, -9]}>
      <planeGeometry args={[46, 20]} />
      <meshBasicMaterial map={poolTex()} color="#1C3A7A" transparent opacity={0.55} depthWrite={false} toneMapped={false} />
    </mesh>
  );
}
