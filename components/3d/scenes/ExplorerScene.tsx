"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { Billboard, Text } from "@react-three/drei";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { NexusCanvas, Dust, FONT_URL, useHoloMaterial } from "../engine/NexusCanvas";
import { NODES } from "@/data/navigation";

type Key = (typeof NODES)[number]["key"];

/** Cluster positions on a tilted ring around the core. */
const POS: Record<Key, THREE.Vector3> = Object.fromEntries(
  NODES.map((n, i) => {
    const a = (i / NODES.length) * Math.PI * 2;
    return [n.key, new THREE.Vector3(Math.cos(a) * 6.2, Math.sin(a * 2) * 1.2, Math.sin(a) * 6.2)];
  }),
) as Record<Key, THREE.Vector3>;

/* ------------------------------ Cluster identities ------------------------------ */

/** ORIGIN — a luminous blue core. */
function Origin({ on }: { on: boolean }) {
  const holo = useHoloMaterial("#4F8BFF");
  const inner = useRef<THREE.Mesh>(null);
  useFrame((s) => { if (inner.current) inner.current.scale.setScalar(0.55 + 0.05 * Math.sin(s.clock.elapsedTime * 2)); holo.uniforms.uBoost.value = on ? 0.6 : 0; });
  return (
    <group>
      <mesh material={holo}><icosahedronGeometry args={[1.12, 4]} /></mesh>
      <mesh><icosahedronGeometry args={[1.02, 6]} /><meshPhysicalMaterial color="#BFD8FF" transmission={0.92} thickness={0.6} roughness={0.05} ior={1.45} clearcoat={1} transparent opacity={0.6} envMapIntensity={1.2} /></mesh>
      <mesh ref={inner}><sphereGeometry args={[1, 48, 48]} /><meshStandardMaterial color="#1A3A7A" emissive="#4F8BFF" emissiveIntensity={on ? 2.6 : 1.6} roughness={0.35} /></mesh>
      <mesh rotation={[Math.PI / 2.4, 0, 0]}><torusGeometry args={[1.55, 0.03, 16, 160]} /><meshStandardMaterial color="#C9D6E8" metalness={1} roughness={0.22} /></mesh>
    </group>
  );
}

/** VOICE — concentric sound rings and a ring of waveform bars that pulse in sequence. */
function Voice({ on }: { on: boolean }) {
  const rings = useRef<(THREE.Mesh | null)[]>([]);
  const bars = useRef<THREE.InstancedMesh>(null);
  const N = 36;
  const dummy = useMemo(() => new THREE.Object3D(), []);
  useFrame((s) => {
    const t = s.clock.elapsedTime;
    rings.current.forEach((r, i) => {
      if (!r) return;
      const ph = ((t * 0.6 + i / 5) % 1);
      r.scale.setScalar(0.4 + ph * 1.4);
      (r.material as THREE.MeshBasicMaterial).opacity = (1 - ph) * (on ? 0.9 : 0.5);
    });
    if (bars.current) {
      for (let i = 0; i < N; i++) {
        const a = (i / N) * Math.PI * 2;
        const h = 0.15 + Math.abs(Math.sin(t * 3 + i * 0.7) * Math.cos(t * 1.3 + i * 0.3)) * (on ? 0.8 : 0.5);
        dummy.position.set(Math.cos(a) * 1.1, 0, Math.sin(a) * 1.1);
        dummy.scale.set(1, h, 1);
        dummy.updateMatrix();
        bars.current.setMatrixAt(i, dummy.matrix);
      }
      bars.current.instanceMatrix.needsUpdate = true;
    }
  });
  return (
    <group>
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={i} ref={(m) => { rings.current[i] = m; }} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.3, 0.015, 8, 96]} />
          <meshBasicMaterial color="#38D9F5" transparent opacity={0.5} depthWrite={false} blending={THREE.AdditiveBlending} />
        </mesh>
      ))}
      <instancedMesh ref={bars} args={[undefined, undefined, N]}>
        <boxGeometry args={[0.06, 1, 0.06]} />
        <meshStandardMaterial color="#7FD9EE" emissive="#38D9F5" emissiveIntensity={0.35} metalness={0.7} roughness={0.25} />
      </instancedMesh>
      <mesh><sphereGeometry args={[0.28, 32, 32]} /><meshPhysicalMaterial color="#38D9F5" emissive="#38D9F5" emissiveIntensity={1.6} roughness={0.15} clearcoat={1} /></mesh>
    </group>
  );
}

/** PEOPLE — small human nodes in interlinked groups. */
function People({ on }: { on: boolean }) {
  const { pts, lines } = useMemo(() => {
    const groups = [new THREE.Vector3(-0.8, 0.3, 0), new THREE.Vector3(0.9, -0.2, 0.3), new THREE.Vector3(0, 0.2, -0.9)];
    const pts: THREE.Vector3[] = [];
    groups.forEach((g, gi) => { for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + gi; pts.push(g.clone().add(new THREE.Vector3(Math.cos(a) * 0.55, Math.sin(a * 1.7) * 0.35, Math.sin(a) * 0.55))); } });
    const seg: number[] = [];
    pts.forEach((p, i) => pts.forEach((q, j) => { if (j > i && p.distanceTo(q) < 1.05) seg.push(p.x, p.y, p.z, q.x, q.y, q.z); }));
    const lines = new THREE.BufferGeometry(); lines.setAttribute("position", new THREE.Float32BufferAttribute(seg, 3));
    return { pts, lines };
  }, []);
  useEffect(() => () => lines.dispose(), [lines]);
  const grp = useRef<THREE.Group>(null);
  useFrame((s, dt) => { if (grp.current) grp.current.rotation.y += dt * (on ? 0.5 : 0.15); });
  return (
    <group ref={grp}>
      <lineSegments geometry={lines}><lineBasicMaterial color="#895BFF" transparent opacity={on ? 0.8 : 0.4} /></lineSegments>
      {pts.map((p, i) => (
        <group key={i} position={p}>
          <mesh position={[0, 0.07, 0]}><sphereGeometry args={[0.07, 20, 20]} /><meshPhysicalMaterial color={i % 4 ? "#C9B6FF" : "#F4F5FF"} roughness={0.2} clearcoat={1} sheen={1} sheenColor="#B48CFF" /></mesh>
          <mesh position={[0, -0.05, 0]}><sphereGeometry args={[0.1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshPhysicalMaterial color="#895BFF" emissive="#895BFF" emissiveIntensity={on ? 0.8 : 0.3} roughness={0.25} clearcoat={1} /></mesh>
        </group>
      ))}
    </group>
  );
}

/** MIND — calm floating crystals joined by balanced light lines. */
function Mind({ on }: { on: boolean }) {
  const holo = useHoloMaterial("#B48CFF", 1);
  const refs = useRef<(THREE.Mesh | null)[]>([]);
  const pos = useMemo(() => [[0, 0.6, 0], [-0.9, -0.3, 0.3], [0.9, -0.3, 0.3], [0, -0.4, -0.9]] as [number, number, number][], []);
  useFrame((s) => {
    const t = s.clock.elapsedTime;
    holo.uniforms.uBoost.value = on ? 0.5 : 0;
    refs.current.forEach((m, i) => { if (m) { m.rotation.y = t * 0.3 + i; m.position.y = pos[i][1] + Math.sin(t * 0.8 + i) * 0.12; } });
  });
  const lines = useMemo(() => {
    const seg: number[] = [];
    pos.forEach((p, i) => pos.forEach((q, j) => { if (j > i) seg.push(...p, ...q); }));
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(seg, 3)); return g;
  }, [pos]);
  useEffect(() => () => lines.dispose(), [lines]);
  return (
    <group>
      <lineSegments geometry={lines}><lineBasicMaterial color="#B48CFF" transparent opacity={0.35} /></lineSegments>
      {pos.map((p, i) => (
        <mesh key={i} ref={(m) => { refs.current[i] = m; }} position={p}>
          <octahedronGeometry args={[i === 0 ? 0.55 : 0.36, 0]} />
          <meshPhysicalMaterial color={i === 0 ? "#E9E4FF" : "#B48CFF"} flatShading transmission={0.85} thickness={0.6} roughness={0.06} ior={1.55} iridescence={0.6} clearcoat={1} emissive="#895BFF" emissiveIntensity={on ? 0.5 : 0.15} />
        </mesh>
      ))}
    </group>
  );
}

/** BUILD — modular cubes assembling into a structure. */
function Build({ on }: { on: boolean }) {
  const cubes = useMemo(() => {
    const c: [number, number, number][] = [];
    for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) for (let y = 0; y < (x === 0 && z === 0 ? 3 : 1 + ((x + 2) * (z + 2)) % 2); y++) c.push([x * 0.55, y * 0.55 - 0.5, z * 0.55]);
    return c;
  }, []);
  const refs = useRef<(THREE.Mesh | null)[]>([]);
  useFrame((s) => {
    const t = s.clock.elapsedTime;
    refs.current.forEach((m, i) => {
      if (!m) return;
      const k = (Math.sin(t * 0.9 - i * 0.35) + 1) / 2;
      const lift = on ? 0 : k * 0.25;
      m.position.y = cubes[i][1] + lift;
      m.rotation.y = on ? 0 : (1 - k) * 0.4;
    });
  });
  return (
    <group rotation={[0.3, 0.6, 0]}>
      {cubes.map((p, i) => (
        <mesh key={i} ref={(m) => { refs.current[i] = m; }} position={p}>
          <boxGeometry args={[0.48, 0.48, 0.48]} />
          {i % 5 === 0
            ? <meshStandardMaterial color="#5A2A0A" emissive="#FF914D" emissiveIntensity={on ? 2.2 : 1.4} roughness={0.3} />
            : <meshStandardMaterial color="#4A5470" metalness={0.9} roughness={0.32} />}
        </mesh>
      ))}
    </group>
  );
}

/** IMPACT — a constellation that keeps expanding, leaving light trails. */
function Impact({ on }: { on: boolean }) {
  const N = 90;
  const data = useMemo(() => Array.from({ length: N }, (_, i) => ({ dir: new THREE.Vector3().randomDirection(), off: i / N, speed: 0.15 + Math.random() * 0.2 })), []);
  const geom = useMemo(() => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 6), 3)); return g; }, []);
  useEffect(() => () => geom.dispose(), [geom]);
  useFrame((s) => {
    const t = s.clock.elapsedTime;
    const a = geom.getAttribute("position") as THREE.BufferAttribute;
    data.forEach((d, i) => {
      const r = ((t * d.speed * (on ? 1.8 : 1) + d.off) % 1) * 1.7;
      const r0 = Math.max(0, r - 0.35);
      a.setXYZ(i * 2, d.dir.x * r0, d.dir.y * r0, d.dir.z * r0);
      a.setXYZ(i * 2 + 1, d.dir.x * r, d.dir.y * r, d.dir.z * r);
    });
    a.needsUpdate = true;
  });
  return (
    <group>
      <lineSegments geometry={geom}><lineBasicMaterial color="#FFC27A" transparent opacity={0.85} blending={THREE.AdditiveBlending} depthWrite={false} /></lineSegments>
      <mesh><sphereGeometry args={[0.22, 32, 32]} /><meshStandardMaterial color="#5A3A10" emissive="#FFC477" emissiveIntensity={3} /></mesh>
    </group>
  );
}

const IDENTITY: Record<Key, React.FC<{ on: boolean }>> = { origin: Origin, voice: Voice, people: People, mind: Mind, build: Build, impact: Impact };

/* ------------------------------ Network + camera ------------------------------ */

function Links({ selected }: { selected: Key }) {
  const lines = useMemo(() => {
    const keys = NODES.map((n) => n.key);
    const defs: { a: THREE.Vector3; b: THREE.Vector3; keys: Key[]; color: string }[] = [
      ...keys.map((k) => ({ a: new THREE.Vector3(), b: POS[k], keys: [k], color: "#FF914D" })),
      ...keys.map((k, i) => ({ a: POS[k], b: POS[keys[(i + 1) % keys.length]], keys: [k, keys[(i + 1) % keys.length]], color: "#38D9F5" })),
    ];
    return defs.map((d) => ({
      keys: d.keys,
      line: new THREE.Line(new THREE.BufferGeometry().setFromPoints([d.a, d.b]), new THREE.LineBasicMaterial({ color: d.color, transparent: true, opacity: 0.12, depthWrite: false })),
    }));
  }, []);
  useEffect(() => () => lines.forEach(({ line }) => { line.geometry.dispose(); (line.material as THREE.Material).dispose(); }), [lines]);
  const pulse = useRef<THREE.Mesh>(null);
  useFrame((s) => {
    lines.forEach(({ keys, line }) => {
      const m = line.material as THREE.LineBasicMaterial;
      m.opacity = THREE.MathUtils.lerp(m.opacity, keys.includes(selected) ? 0.85 : 0.12, 0.08);
    });
    if (pulse.current) pulse.current.position.lerpVectors(new THREE.Vector3(), POS[selected], (s.clock.elapsedTime * 0.5) % 1);
  });
  return (
    <group>
      {lines.map(({ line }, i) => <primitive key={i} object={line} />)}
      <mesh ref={pulse}><sphereGeometry args={[0.08, 12, 12]} /><meshBasicMaterial color="#FFD2A8" /></mesh>
    </group>
  );
}

function Rig({ selected }: { selected: Key }) {
  const { camera, pointer } = useThree();
  const look = useRef(new THREE.Vector3());
  useFrame((_, dt) => {
    const target = POS[selected];
    const dir = target.clone().setY(0).normalize();
    const desired = target.clone().add(dir.multiplyScalar(8.4)).add(new THREE.Vector3(pointer.x * 0.8, 3.2 + pointer.y * 0.5, 0));
    camera.position.lerp(desired, 1 - Math.pow(0.02, dt));
    look.current.lerp(target.clone().multiplyScalar(0.45), 1 - Math.pow(0.02, dt));
    camera.lookAt(look.current);
  });
  return null;
}

function Cluster({ k, selected, onSelect }: { k: Key; selected: Key; onSelect: (k: Key) => void }) {
  const node = NODES.find((n) => n.key === k)!;
  const Id = IDENTITY[k];
  const on = selected === k;
  const grp = useRef<THREE.Group>(null);
  useFrame((_, dt) => { if (grp.current) grp.current.scale.lerp(new THREE.Vector3().setScalar(on ? 1.15 : 0.85), 1 - Math.pow(0.01, dt)); });
  return (
    <group position={POS[k]}>
      <group ref={grp}><Id on={on} /></group>
      <mesh
        visible={false}
        onClick={(e) => { e.stopPropagation(); onSelect(k); }}
        onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = "pointer"; }}
        onPointerOut={() => { document.body.style.cursor = ""; }}
      >
        <sphereGeometry args={[1.7, 12, 12]} />
      </mesh>
      {/* name sits under its object, clear of the links that run between the clusters */}
      <Billboard position={[0, on ? -2.05 : -1.8, 0]}>
        <Text font={FONT_URL} fontSize={on ? 0.5 : 0.34} letterSpacing={0.18} color={on ? "#F4F5FF" : node.color} anchorX="center" anchorY="top" outlineWidth={0.01} outlineColor="#080B18">
          {node.label}
        </Text>
      </Billboard>
    </group>
  );
}

export default function ExplorerScene({ quality, paused, selected, onSelect }: { quality: "high" | "low"; paused: boolean; selected: Key; onSelect: (k: Key) => void }) {
  return (
    <NexusCanvas quality={quality} paused={paused} camera={[0, 4, 14]} fov={50} fog={[10, 30]}>
      <Dust count={quality === "high" ? 900 : 350} radius={18} />
      <Dust count={quality === "high" ? 250 : 100} radius={12} color="#895BFF" size={0.05} speed={-0.015} />
      <mesh><icosahedronGeometry args={[0.45, 3]} /><meshBasicMaterial color="#FFB27A" /></mesh>
      <Links selected={selected} />
      {NODES.map((n) => <Cluster key={n.key} k={n.key} selected={selected} onSelect={onSelect} />)}
      <Rig selected={selected} />
    </NexusCanvas>
  );
}
