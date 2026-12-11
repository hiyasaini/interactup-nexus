"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { Billboard, Text } from "@react-three/drei";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { NexusCanvas, FONT_URL } from "../engine/NexusCanvas";

const TIERS = [
  { name: "BRONZE", color: "#CD7F32", ribbon: "#7A3E12" },
  { name: "SILVER", color: "#D8DEE9", ribbon: "#3B4A6B" },
  { name: "GOLD", color: "#F2C14E", ribbon: "#8A5A00" },
] as const;

function starShape(outer: number, inner: number, points = 5) {
  const s = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 ? inner : outer;
    const a = (i / (points * 2)) * Math.PI * 2 + Math.PI / 2;
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    if (i === 0) s.moveTo(x, y); else s.lineTo(x, y);
  }
  s.closePath();
  return s;
}

function Medal({ tier, reached, current, spinBoost }: { tier: number; reached: boolean; current: boolean; spinBoost: React.RefObject<number> }) {
  const t = TIERS[tier];
  const geo = useMemo(() => {
    // Coin with a raised rim, made by lathing a profile
    const prof = [new THREE.Vector2(0, -0.08), new THREE.Vector2(0.92, -0.08), new THREE.Vector2(1, -0.03), new THREE.Vector2(1, 0.06), new THREE.Vector2(0.9, 0.09), new THREE.Vector2(0.86, 0.05), new THREE.Vector2(0, 0.05)];
    const coin = new THREE.LatheGeometry(prof, 64);
    coin.rotateX(Math.PI / 2);
    const star = new THREE.ExtrudeGeometry(starShape(0.5, 0.22), { depth: 0.08, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.02, bevelSegments: 3 });
    star.translate(0, 0, 0.04);
    return { coin, star };
  }, []);
  useEffect(() => () => { geo.coin.dispose(); geo.star.dispose(); }, [geo]);
  const metal = useMemo(() => new THREE.MeshStandardMaterial({ color: t.color, metalness: 1, roughness: 0.26 }), [t.color]);
  const dim = useMemo(() => new THREE.MeshPhysicalMaterial({ color: "#6E7A99", metalness: 0.9, roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.3, envMapIntensity: 1.1 }), []);
  const ribbon = useMemo(() => new THREE.MeshStandardMaterial({ color: t.ribbon, roughness: 0.6, metalness: 0.1, side: THREE.DoubleSide }), [t.ribbon]);
  useEffect(() => () => { metal.dispose(); dim.dispose(); ribbon.dispose(); }, [metal, dim, ribbon]);
  const grp = useRef<THREE.Group>(null);
  useFrame((s, dt) => {
    if (!grp.current) return;
    const boost = current ? (spinBoost.current ?? 0) : 0;
    // current medal spins; the others sway gently so their faces stay visible
    if (current) grp.current.rotation.y += dt * (0.7 + boost * 10);
    else grp.current.rotation.y = Math.sin(s.clock.elapsedTime * 0.6 + tier) * 0.45;
    grp.current.position.y = Math.sin(s.clock.elapsedTime * 1.2 + tier) * 0.06;
    const k = current ? 1.2 : 0.95;
    grp.current.scale.lerp(new THREE.Vector3(k, k, k), 0.08);
  });
  const mat = reached ? metal : dim;
  return (
    <group position={[(tier - 1) * 2.6, 0, current ? 0.6 : 0]}>
      <group ref={grp}>
        <mesh geometry={geo.coin} material={mat} />
        <mesh geometry={geo.star} material={mat} />
        <mesh geometry={geo.star} material={mat} rotation={[0, Math.PI, 0]} />
        {/* ribbon */}
        <mesh position={[-0.28, 1.35, -0.02]} rotation={[0, 0, -0.35]} material={reached ? ribbon : dim}><planeGeometry args={[0.42, 1.05]} /></mesh>
        <mesh position={[0.28, 1.35, -0.03]} rotation={[0, 0, 0.35]} material={reached ? ribbon : dim}><planeGeometry args={[0.42, 1.05]} /></mesh>
        <mesh position={[0, 0.95, 0]} rotation={[Math.PI / 2, 0, 0]} material={mat}><torusGeometry args={[0.12, 0.035, 12, 32]} /></mesh>
      </group>
      <Billboard position={[0, -1.45, 0]}>
        <Text font={FONT_URL} fontSize={0.2} letterSpacing={0.22} color={reached ? t.color : "#8995AD"} anchorX="center" anchorY="top" textAlign="center" lineHeight={1.4}>{reached ? t.name : `${t.name}\nLOCKED`}</Text>
      </Billboard>
    </group>
  );
}

function Burst({ trigger, x }: { trigger: number; x: number }) {
  const N = 160;
  const geom = useMemo(() => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 3), 3)); return g; }, []);
  useEffect(() => () => geom.dispose(), [geom]);
  const dirs = useMemo(() => Array.from({ length: N }, () => new THREE.Vector3().randomDirection().multiplyScalar(1.5 + Math.random() * 2.5)), []);
  const start = useRef(-10);
  const mat = useRef<THREE.PointsMaterial>(null);
  const clock = useRef(0);
  useEffect(() => { if (trigger) start.current = clock.current; }, [trigger]);
  useFrame((_, dt) => {
    clock.current += dt;
    const age = clock.current - start.current;
    const a = geom.getAttribute("position") as THREE.BufferAttribute;
    const e = 1 - Math.pow(1 - Math.min(age / 1.4, 1), 3);
    dirs.forEach((d, i) => a.setXYZ(i, x + d.x * e, d.y * e - age * age * 0.3, 0.6 + d.z * e));
    a.needsUpdate = true;
    if (mat.current) mat.current.opacity = Math.max(0, 1 - age / 1.4);
  });
  return (<points geometry={geom}><pointsMaterial ref={mat} color="#FFD27A" size={0.07} sizeAttenuation transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} /></points>);
}

/** level: -1 Newcomer, 0–1 bronze, 2–3 silver, 4–5 gold. */
export default function MedalScene({ quality, paused, level, unlocks }: { quality: "high" | "low"; paused: boolean; level: number; unlocks: number }) {
  const tier = level < 0 ? -1 : Math.floor(level / 2);
  const spin = useRef(0);
  useEffect(() => { if (unlocks) spin.current = 1; }, [unlocks]);
  return (
    <NexusCanvas quality={quality} paused={paused} camera={[0, 0.35, 5.2]} fov={45} fog={null} environment>
      <ambientLight intensity={0.25} />
      <directionalLight position={[3, 4, 5]} intensity={2.2} />
      <directionalLight position={[-4, -2, 2]} intensity={0.8} color="#38D9F5" />
      <pointLight position={[0, 0, 3]} intensity={4} color="#FF914D" distance={8} />
      <Decay spin={spin} />
      <FitWidth />
      {TIERS.map((_, i) => <Medal key={i} tier={i} reached={tier >= i} current={tier === i} spinBoost={spin} />)}
      <Burst trigger={unlocks} x={tier < 0 ? 0 : (tier - 1) * 2.6} />
    </NexusCanvas>
  );
}

/** Pull the camera back on narrow stages so all three medals (≈7.6 units wide) always fit. */
function FitWidth() {
  const { camera, size } = useThree();
  useFrame(() => {
    const aspect = size.width / Math.max(1, size.height);
    const need = 4.4 / (Math.tan(((45 / 2) * Math.PI) / 180) * aspect);
    camera.position.z = THREE.MathUtils.lerp(camera.position.z, Math.max(5.2, need), 0.2);
  });
  return null;
}

function Decay({ spin }: { spin: React.RefObject<number> }) {
  useFrame((_, dt) => { spin.current = Math.max(0, (spin.current ?? 0) - dt * 0.9); });
  return null;
}
