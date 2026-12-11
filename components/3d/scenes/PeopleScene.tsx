"use client";

import { useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { NexusCanvas, Dust } from "../engine/NexusCanvas";
import { layoutLabels, type LabelItem } from "../engine/labels";
import { PEOPLE_LABELS } from "./peopleLabels";
import { COMMITMENT_OPTIONS, PRIORITY_OPTIONS, PROFILE_OPTIONS } from "@/features/people-network/matching";
import { INITIATIVES } from "@/data/initiatives";
import { NODES } from "@/data/navigation";


/**
 * People Network graph: interests, answers (goals) and initiatives as nodes.
 * Selected answers light up and connect to YOU; once recommendations exist, light
 * travels YOU → your priority → each recommended initiative. Real data only.
 */
interface Props {
  quality: "high" | "low"; paused: boolean;
  profile: string | null; priority: string | null; commitment: string | null;
  interests: string[]; matches: string[];
  labelRefs: React.RefObject<Record<string, HTMLElement | null>>;
}




function arc(n: number, from: number, to: number, r: number, y: number) {
  return Array.from({ length: n }, (_, i) => {
    const a = from + ((to - from) * (i + 0.5)) / n;
    return new THREE.Vector3(Math.cos(a) * r, y + Math.sin(i * 1.7) * 0.25, Math.sin(a) * r);
  });
}

const LAYOUT = (() => {
  const prof = arc(5, -2.4, -0.7, 2.6, 0.9);
  const prio = arc(5, -0.5, 1.2, 2.6, 0.1);
  const comm = arc(3, 1.5, 2.6, 2.6, 0.9);
  const inits = arc(INITIATIVES.length, 0, Math.PI * 2, 4.4, -0.9);
  const interests = arc(5, -2.2, 2.2, 1.7, 2.3);
  return {
    profile: Object.fromEntries(PROFILE_OPTIONS.map((o, i) => [o.id, prof[i]])),
    priority: Object.fromEntries(PRIORITY_OPTIONS.map((o, i) => [o.id, prio[i]])),
    commitment: Object.fromEntries(COMMITMENT_OPTIONS.map((o, i) => [o.id, comm[i]])),
    initiative: Object.fromEntries(INITIATIVES.map((o, i) => [o.id, inits[i]])),
    interest: Object.fromEntries(NODES.filter((n) => n.key !== "origin").map((n, i) => [n.key, interests[i]])),
  } as Record<string, Record<string, THREE.Vector3>>;
})();

function Node({ pos, color, on, size = 0.14, dim = false }: { pos: THREE.Vector3; color: string; on: boolean; size?: number; dim?: boolean }) {
  const m = useRef<THREE.Mesh>(null);
  const mat = useRef<THREE.MeshPhysicalMaterial>(null);
  const halo = useRef<THREE.Mesh>(null);
  useFrame((s, dt) => {
    const k = on ? 1.35 + Math.sin(s.clock.elapsedTime * 3) * 0.08 : 1;
    m.current?.scale.lerp(new THREE.Vector3(k, k, k), 0.15);
    if (mat.current) mat.current.emissiveIntensity = THREE.MathUtils.damp(mat.current.emissiveIntensity, on ? 0.9 : dim ? 0 : 0.12, 6, dt);
    if (halo.current) (halo.current.material as THREE.MeshBasicMaterial).opacity = THREE.MathUtils.lerp((halo.current.material as THREE.MeshBasicMaterial).opacity, on ? 0.1 : 0, 0.1);
  });
  return (
    <group position={pos}>
      <mesh ref={halo}><sphereGeometry args={[size * 2.6, 16, 16]} /><meshBasicMaterial color={color} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} /></mesh>
      <mesh ref={m}>
        <sphereGeometry args={[size, 32, 32]} />
        <meshPhysicalMaterial ref={mat} color={dim ? "#2A3658" : color} emissive={color} emissiveIntensity={0.12} roughness={0.25} metalness={0.1} clearcoat={1} clearcoatRoughness={0.1} envMapIntensity={1.1} />
      </mesh>
    </group>
  );
}

/** A connection that can carry a travelling pulse. */
function Link({ path, color, on, pulse }: { path: THREE.Vector3[]; color: string; on: boolean; pulse?: boolean }) {
  const curve = useMemo(() => new THREE.CatmullRomCurve3(path.length === 2 ? [path[0], path[0].clone().lerp(path[1], 0.5).add(new THREE.Vector3(0, 0.6, 0)), path[1]] : path), [path]);
  const line = useMemo(() => new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(48)), new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false })), [curve, color]);
  useEffect(() => () => { line.geometry.dispose(); (line.material as THREE.Material).dispose(); }, [line]);
  const dot = useRef<THREE.Mesh>(null);
  const off = useMemo(() => Math.random(), []);
  useFrame((s) => {
    const mat = line.material as THREE.LineBasicMaterial;
    mat.opacity = THREE.MathUtils.lerp(mat.opacity, on ? 0.85 : 0, 0.08);
    if (dot.current) {
      dot.current.visible = on && !!pulse;
      dot.current.position.copy(curve.getPointAt((s.clock.elapsedTime * 0.35 + off) % 1));
    }
  });
  return (
    <group>
      <primitive object={line} />
      <mesh ref={dot}><sphereGeometry args={[0.06, 10, 10]} /><meshBasicMaterial color="#FFD2A8" /></mesh>
    </group>
  );
}

/** Only meaningful labels are shown; the layout guarantees they never overlap. */
function GraphLabels(p: Omit<Props, "quality" | "paused">) {
  const items = useMemo<(LabelItem & { key: string })[]>(() => PEOPLE_LABELS.map((l) => ({ key: l.key, el: null, world: new THREE.Vector3(), priority: 0 })), []);
  const local = useMemo(() => {
    const out: Record<string, THREE.Vector3> = { you: new THREE.Vector3(0, 0, 0) };
    for (const [kind, map] of Object.entries(LAYOUT)) for (const [id, v] of Object.entries(map)) out[`${kind}:${id}`] = v;
    return out;
  }, []);
  useFrame(({ camera, size, scene }) => {
    const g = scene.getObjectByName("people-graph");
    for (const it of items) {
      const [kind, id] = it.key.split(":");
      it.el = p.labelRefs.current?.[it.key] ?? null;
      it.world.copy(local[it.key] ?? local.you);
      if (g) g.localToWorld(it.world);
      const selected = (kind === "profile" && p.profile === id) || (kind === "priority" && p.priority === id) || (kind === "commitment" && p.commitment === id) || (kind === "interest" && p.interests.includes(id));
      const matched = kind === "initiative" && p.matches.includes(id);
      it.priority = it.key === "you" ? 100 : matched ? 60 - p.matches.indexOf(id) : selected ? 40 : 0;
      it.visible = it.priority > 0;
      it.dy = it.key === "you" ? 0 : -22; // "you" is written inside its own orb
    }
    layoutLabels(items, camera, { width: size.width, height: size.height, bottomInset: 52 });
  });
  return null;
}

function Graph(p: Omit<Props, "quality" | "paused">) {
  const g = useRef<THREE.Group>(null);
  useFrame((_, dt) => { if (g.current) g.current.rotation.y += dt * 0.06; });
  const you = useMemo(() => new THREE.Vector3(0, 0, 0), []);
  const youMesh = useRef<THREE.Mesh>(null);
  useFrame((s) => { youMesh.current?.scale.setScalar(1 + Math.sin(s.clock.elapsedTime * 2) * 0.08); });
  const prioPos = p.priority ? LAYOUT.priority[p.priority] : null;
  return (
    <group ref={g} name="people-graph">
      <mesh ref={youMesh}>
        <sphereGeometry args={[0.36, 48, 48]} />
        <meshPhysicalMaterial color="#F4F0FF" roughness={0.18} clearcoat={1} sheen={1} sheenColor="#B48CFF" iridescence={0.6} emissive="#895BFF" emissiveIntensity={p.profile ? 0.5 : 0.1} envMapIntensity={1.3} />
      </mesh>
      <mesh><sphereGeometry args={[0.7, 24, 24]} /><meshBasicMaterial color="#895BFF" transparent opacity={0.08} depthWrite={false} blending={THREE.AdditiveBlending} /></mesh>
      {[2.6, 4.4].map((r) => (
        <mesh key={r} rotation={[Math.PI / 2, 0, 0]} position={[0, r > 3 ? -0.9 : 0.4, 0]}><torusGeometry args={[r, 0.006, 6, 160]} /><meshStandardMaterial color="#000" emissive={r > 3 ? "#FFC477" : "#895BFF"} emissiveIntensity={0.6} transparent opacity={0.6} /></mesh>
      ))}
      <GraphLabels {...p} />

      {PROFILE_OPTIONS.map((o) => (<group key={o.id}><Node pos={LAYOUT.profile[o.id]} color="#38D9F5" on={p.profile === o.id} size={0.13} /><Link path={[you, LAYOUT.profile[o.id]]} color="#38D9F5" on={p.profile === o.id} /></group>))}
      {PRIORITY_OPTIONS.map((o) => (<group key={o.id}><Node pos={LAYOUT.priority[o.id]} color="#895BFF" on={p.priority === o.id} size={0.13} /><Link path={[you, LAYOUT.priority[o.id]]} color="#895BFF" on={p.priority === o.id} /></group>))}
      {COMMITMENT_OPTIONS.map((o) => (<group key={o.id}><Node pos={LAYOUT.commitment[o.id]} color="#FF914D" on={p.commitment === o.id} size={0.13} /><Link path={[you, LAYOUT.commitment[o.id]]} color="#FF914D" on={p.commitment === o.id} /></group>))}
      {NODES.filter((n) => n.key !== "origin").map((n) => {
        const on = p.interests.includes(n.key);
        return (
          <group key={n.key}>
            <Node pos={LAYOUT.interest[n.key]} color={n.color} on={on} size={0.1} />
            <Link path={[you, LAYOUT.interest[n.key]]} color={n.color} on={on} />
          </group>
        );
      })}
      {INITIATIVES.map((it) => {
        const matched = p.matches.includes(it.id);
        const interest = p.interests.includes(it.node);
        return (
          <group key={it.id}>
            <Node pos={LAYOUT.initiative[it.id]} color="#FFC477" on={matched} size={0.2} dim={!interest && !matched && p.matches.length > 0} />
            {prioPos && <Link path={[you, prioPos, LAYOUT.initiative[it.id]]} color="#FFC27A" on={matched} pulse />}
            {interest && LAYOUT.interest[it.node] && <Link path={[LAYOUT.interest[it.node], LAYOUT.initiative[it.id]]} color="#8995AD" on={!p.matches.length} />}
          </group>
        );
      })}
    </group>
  );
}

export default function PeopleScene({ quality, paused, ...rest }: Props) {
  return (
    <NexusCanvas quality={quality} paused={paused} camera={[0, 5.2, 11.2]} fov={44} fog={[13, 28]} rim="#895BFF" fill="#38D9F5">
      <Dust count={quality === "high" ? 500 : 200} radius={14} color="#895BFF" />
      <Graph {...rest} />
      <OrbitControls enableZoom={false} enablePan={false} enableDamping rotateSpeed={0.5} minPolarAngle={Math.PI * 0.2} maxPolarAngle={Math.PI * 0.6} />
    </NexusCanvas>
  );
}
