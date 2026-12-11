"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { Billboard, Text } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { NexusCanvas, Dust, FONT_URL } from "../engine/NexusCanvas";

export interface RadarItem { id: string; title: string; category: string; status: string }

export const RADAR_CATEGORIES = ["Public speaking", "Debates", "Competitions", "Workshops", "Wellness sessions", "Networking", "Startup challenges", "Volunteering", "Institutional programmes", "Partner opportunities"];
const STATUS_RING: Record<string, { r: number; color: string }> = {
  "Ongoing (as listed)": { r: 1.6, color: "#38D9F5" },
  "Invite only": { r: 2.4, color: "#FF914D" },
  "Listed — dates not published": { r: 3.2, color: "#895BFF" },
  "By enquiry": { r: 4.0, color: "#4F8BFF" },
};
const R = 4.6;
const SWEEP_SPEED = 0.9;

function Disc() {
  const sweep = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uAngle: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `uniform float uAngle; varying vec2 vUv;
      void main(){ vec2 p = vUv - 0.5; float r = length(p) * 2.0; if (r > 1.0) discard;
        float a = atan(p.y, p.x); float d = mod(uAngle - a, 6.28318);
        float beam = smoothstep(1.4, 0.0, d) * 0.55;
        float rings = smoothstep(0.012, 0.0, abs(fract(r * 5.0) - 0.5) - 0.48) * 0.35;
        float grid = (smoothstep(0.006, 0.0, abs(p.x)) + smoothstep(0.006, 0.0, abs(p.y))) * 0.25;
        vec3 col = vec3(0.22, 0.85, 0.96) * (beam + rings + grid) + vec3(0.05, 0.1, 0.2) * (1.0 - r);
        gl_FragColor = vec4(col, (beam + rings + grid) * (1.0 - r * 0.4) + 0.08); }`,
  }), []);
  useEffect(() => () => sweep.dispose(), [sweep]);
  useFrame((s) => { sweep.uniforms.uAngle.value = (s.clock.elapsedTime * SWEEP_SPEED) % (Math.PI * 2); });
  const pings = useRef<(THREE.Mesh | null)[]>([]);
  useFrame((s) => {
    pings.current.forEach((m, i) => {
      if (!m) return;
      const ph = ((s.clock.elapsedTime * 0.35 + i / 3) % 1);
      m.scale.setScalar(0.2 + ph * R);
      (m.material as THREE.MeshBasicMaterial).opacity = (1 - ph) * 0.5;
    });
  });
  return (
    <group rotation={[-Math.PI / 2, 0, 0]}>
      <mesh material={sweep}><planeGeometry args={[R * 2, R * 2]} /></mesh>
      <mesh position={[0, 0, -0.06]}><circleGeometry args={[R + 0.35, 128]} /><meshPhysicalMaterial color="#0B1430" metalness={0.6} roughness={0.35} clearcoat={1} clearcoatRoughness={0.2} envMapIntensity={0.5} /></mesh>
      {/* the instrument's body: a bevelled metal base with an under-glow */}
      <mesh position={[0, 0, -0.24]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[R + 0.42, R + 0.2, 0.34, 128, 1, true]} /><meshStandardMaterial color="#5E6C86" metalness={1} roughness={0.32} side={THREE.DoubleSide} /></mesh>
      <mesh position={[0, 0, -0.45]}><ringGeometry args={[R + 0.2, R + 0.85, 128]} /><meshBasicMaterial color="#38D9F5" transparent opacity={0.045} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} /></mesh>
      <mesh position={[0, 0, -0.03]}><torusGeometry args={[R + 0.35, 0.06, 16, 160]} /><meshStandardMaterial color="#9AA6BA" metalness={1} roughness={0.3} /></mesh>
      <mesh><ringGeometry args={[R - 0.02, R + 0.04, 128]} /><meshStandardMaterial color="#000" emissive="#38D9F5" emissiveIntensity={1.8} transparent opacity={0.9} /></mesh>
      {[0, 1, 2].map((i) => (
        <mesh key={i} ref={(m) => { pings.current[i] = m; }}><ringGeometry args={[0.98, 1, 96]} /><meshBasicMaterial color="#38D9F5" transparent opacity={0.3} depthWrite={false} /></mesh>
      ))}
      {RADAR_CATEGORIES.map((c, i) => {
        const a = (i / RADAR_CATEGORIES.length) * Math.PI * 2;
        return (
          <Text key={c} font={FONT_URL} fontSize={0.17} color="#8995AD" anchorX="center" anchorY="middle" position={[Math.cos(a) * (R + 0.75), Math.sin(a) * (R + 0.75), 0]} rotation={[0, 0, a - Math.PI / 2]}>
            {c.split(" ")[0].toUpperCase()}
          </Text>
        );
      })}
    </group>
  );
}

function Marker({ item, index, total, selected, onSelect, onHover }: { item: RadarItem; index: number; total: number; selected: boolean; onSelect: () => void; onHover: (on: boolean) => void }) {
  const ci = Math.max(0, RADAR_CATEGORIES.indexOf(item.category));
  const ring = STATUS_RING[item.status] ?? STATUS_RING["By enquiry"];
  // spread items that share a category inside its sector
  const a = (ci / RADAR_CATEGORIES.length) * Math.PI * 2 + ((index % 3) - 1) * 0.12;
  const pos = useMemo(() => new THREE.Vector3(Math.cos(a) * ring.r, 0, -Math.sin(a) * ring.r), [a, ring.r]);
  const head = useRef<THREE.Mesh>(null);
  const halo = useRef<THREE.Mesh>(null);
  useFrame((s) => {
    const sweepA = (s.clock.elapsedTime * SWEEP_SPEED) % (Math.PI * 2);
    const d = ((sweepA - a) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
    const flare = Math.max(0, 1 - d / 1.2); // lights up as the beam passes
    const k = (selected ? 1.8 : 1) + flare * 0.8;
    head.current?.scale.setScalar(k);
    if (halo.current) { halo.current.scale.setScalar(1 + flare * 2 + (selected ? 1.5 : 0)); (halo.current.material as THREE.MeshBasicMaterial).opacity = 0.15 + flare * 0.4; }
  });
  void total;
  return (
    <group position={pos}>
      <mesh position={[0, 0.35, 0]}><cylinderGeometry args={[0.014, 0.02, 0.7, 12]} /><meshStandardMaterial color="#C9D6E8" metalness={1} roughness={0.25} /></mesh>
      <mesh ref={head} position={[0, 0.72, 0]} onClick={(e) => { e.stopPropagation(); onSelect(); }} onPointerOver={(e) => { e.stopPropagation(); onHover(true); document.body.style.cursor = "pointer"; }} onPointerOut={() => { onHover(false); document.body.style.cursor = ""; }}>
        <sphereGeometry args={[0.13, 32, 32]} /><meshPhysicalMaterial color={ring.color} emissive={ring.color} emissiveIntensity={selected ? 2.2 : 0.7} roughness={0.15} clearcoat={1} envMapIntensity={1.2} />
      </mesh>
      <mesh ref={halo} position={[0, 0.72, 0]}><sphereGeometry args={[0.2, 16, 16]} /><meshBasicMaterial color={ring.color} transparent opacity={0.2} depthWrite={false} blending={THREE.AdditiveBlending} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}><ringGeometry args={[0.12, 0.16, 32]} /><meshStandardMaterial color="#000" emissive={ring.color} emissiveIntensity={1.6} /></mesh>
    </group>
  );
}

function Labels({ items, show }: { items: RadarItem[]; show: string | null }) {
  const it = items.find((i) => i.id === show);
  if (!it) return null;
  const ci = Math.max(0, RADAR_CATEGORIES.indexOf(it.category));
  const ring = STATUS_RING[it.status] ?? STATUS_RING["By enquiry"];
  const idx = items.filter((x) => x.category === it.category).indexOf(it);
  const a = (ci / RADAR_CATEGORIES.length) * Math.PI * 2 + ((idx % 3) - 1) * 0.12;
  return (
    <Billboard position={[Math.cos(a) * ring.r, 1.35, -Math.sin(a) * ring.r]}>
      <Text font={FONT_URL} fontSize={0.24} color="#F4F5FF" anchorX="center" maxWidth={4} textAlign="center" outlineWidth={0.012} outlineColor="#080B18">{it.title}</Text>
    </Billboard>
  );
}

/**
 * Frames the whole radar — disc, rim labels and marker heads — inside whatever shape the container has,
 * looking down at ~38°. Recomputed on resize, so the radar can never leave its frame.
 */
function FitRadar() {
  const { camera, size } = useThree();
  useFrame(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const aspect = size.width / Math.max(1, size.height);
    const el = THREE.MathUtils.degToRad(38);
    const vt = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)), ht = vt * aspect;
    const Rb = R + 1.0; // rim labels
    // horizontal: the full width; vertical: the disc's foreshortened depth plus marker height, near rim closest to the camera
    const dH = Rb / ht + Rb * Math.cos(el) * 0.35;
    const dV = (Rb * Math.sin(el) + 1.1) / vt + Rb * Math.cos(el) * 0.55;
    const d = Math.max(dH, dV) * 1.04;
    const target = new THREE.Vector3(0, -0.5, 0); // the disc sits at y = -0.8; markers rise above it
    camera.position.lerp(new THREE.Vector3(0, target.y + Math.sin(el) * d, Math.cos(el) * d), 0.25);
    camera.lookAt(target);
  });
  return null;
}

function Spin({ children }: { children: React.ReactNode }) {
  const g = useRef<THREE.Group>(null);
  useFrame((s, dt) => { if (g.current) g.current.rotation.y += dt * 0.05; });
  return <group ref={g}>{children}</group>;
}

export default function RadarScene({ quality, paused, items, selected, onSelect }: { quality: "high" | "low"; paused: boolean; items: RadarItem[]; selected: string | null; onSelect: (id: string) => void }) {
  const [hover, setHover] = useState<string | null>(null);
  return (
    <NexusCanvas quality={quality} paused={paused} camera={[0, 6.2, 7.4]} fov={42} fog={[14, 30]}>
      <FitRadar />
      <Dust count={quality === "high" ? 300 : 120} radius={12} size={0.03} />
      <group position={[0, -0.8, 0]}>
        <Spin>
          <Disc />
          {items.map((it) => (
            <Marker key={it.id} item={it} index={items.filter((x) => x.category === it.category).indexOf(it)} total={items.length} selected={selected === it.id} onSelect={() => onSelect(it.id)} onHover={(on) => setHover(on ? it.id : null)} />
          ))}
          <Labels items={items} show={hover ?? selected} />
        </Spin>
      </group>
    </NexusCanvas>
  );
}
