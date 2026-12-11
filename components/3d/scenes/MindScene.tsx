"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { NexusCanvas, Dust, FadeFloor } from "../engine/NexusCanvas";
import { layoutLabels } from "../engine/labels";

/**
 * Knowledge constellation for Mind Nutrients.
 *  - Six distinct crystals (one per learning theme in InteractUp's Mind Nutrients copy), each its
 *    own cut and material — translucent violet, blue, pearl — with a soft light inside.
 *  - Centre: the teaching circle. Seven seats on a pearl platform; the teacher role passes
 *    around the circle and light flows from the teacher to everyone else, and to the chosen theme.
 * Calm by design: slow drift, soft light.
 */

type Cut = "octa" | "prism" | "dodeca" | "gem" | "cluster" | "twin";
const LOOKS: { cut: Cut; color: string; glow: string; pearl?: boolean }[] = [
  { cut: "octa", color: "#7FA8FF", glow: "#438BFF" },
  { cut: "prism", color: "#D9CFFF", glow: "#B48CFF", pearl: true },
  { cut: "dodeca", color: "#A98BFF", glow: "#895BFF" },
  { cut: "gem", color: "#F2C99A", glow: "#FFB15C", pearl: true },
  { cut: "cluster", color: "#9BEFFF", glow: "#38D9F5" },
  { cut: "twin", color: "#D7C4FF", glow: "#B48CFF" },
];

function CrystalShape({ cut, mat }: { cut: Cut; mat: THREE.Material }) {
  switch (cut) {
    case "octa": return (
      <group>
        <mesh material={mat} scale={[1, 1.35, 1]} castShadow><octahedronGeometry args={[0.55, 0]} /></mesh>
      </group>
    );
    case "prism": return (
      <group>
        <mesh material={mat} castShadow><cylinderGeometry args={[0.32, 0.3, 0.8, 6]} /></mesh>
        <mesh material={mat} position={[0, 0.62, 0]}><coneGeometry args={[0.32, 0.44, 6]} /></mesh>
        <mesh material={mat} position={[0, -0.6, 0]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[0.3, 0.4, 6]} /></mesh>
        <mesh material={mat} position={[0.3, -0.35, 0.08]} rotation={[0, 0.4, -0.5]} scale={0.5}><cylinderGeometry args={[0.2, 0.2, 0.7, 6]} /></mesh>
      </group>
    );
    case "dodeca": return <mesh material={mat} castShadow scale={[1, 1.12, 1]}><dodecahedronGeometry args={[0.55, 0]} /></mesh>;
    case "gem": return (
      <group>
        <mesh material={mat} position={[0, 0.3, 0]}><cylinderGeometry args={[0.22, 0.35, 0.12, 16]} /></mesh>
        <mesh material={mat} position={[0, 0.12, 0]} castShadow><cylinderGeometry args={[0.35, 0.52, 0.24, 16]} /></mesh>
        <mesh material={mat} position={[0, -0.33, 0]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[0.52, 0.66, 16]} /></mesh>
      </group>
    );
    case "cluster": return (
      <group>
        {[[0, 0, 0, 1], [0.32, -0.12, 0.1, 0.65], [-0.28, -0.18, -0.05, 0.55]].map(([x, y, z, k], i) => (
          <mesh key={i} material={mat} position={[x, y, z]} scale={[k * 0.6, k * 1.4, k * 0.6]} rotation={[0, i, (i - 1) * 0.35]} castShadow><octahedronGeometry args={[0.45, 0]} /></mesh>
        ))}
      </group>
    );
    case "twin": return (
      <group>
        <mesh material={mat} rotation={[0, 0, 0.35]} scale={[0.55, 1.3, 0.55]} castShadow><octahedronGeometry args={[0.5, 0]} /></mesh>
        <mesh material={mat} rotation={[0, 0, -0.35]} scale={[0.55, 1.3, 0.55]}><octahedronGeometry args={[0.5, 0]} /></mesh>
      </group>
    );
  }
}

/** Shared soft radial textures (made once). */
let _shadow: THREE.CanvasTexture | null = null, _halo: THREE.CanvasTexture | null = null;
function radial(stops: [number, string][]) {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const g = c.getContext("2d")!; const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  stops.forEach(([o, col]) => gr.addColorStop(o, col));
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}
const shadowTex = () => (_shadow ??= radial([[0, "rgba(255,255,255,1)"], [0.5, "rgba(255,255,255,.45)"], [1, "rgba(255,255,255,0)"]]));
const haloTex = () => (_halo ??= radial([[0, "rgba(255,255,255,.9)"], [0.25, "rgba(255,255,255,.35)"], [1, "rgba(255,255,255,0)"]]));

/** A soft volumetric glow behind a crystal (additive sprite), brighter when selected. */
function Halo({ color, on }: { color: string; on: boolean }) {
  const ref = useRef<THREE.SpriteMaterial>(null);
  useFrame((_, dt) => { if (ref.current) ref.current.opacity = THREE.MathUtils.damp(ref.current.opacity, on ? 0.55 : 0.18, 4, dt); });
  return (
    <sprite scale={[1.9, 1.9, 1]} position={[0, on ? 0.25 : 0, -0.2]}>
      <spriteMaterial ref={ref} map={haloTex()} color={color} transparent opacity={0.2} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
    </sprite>
  );
}

function Crystal({ i, pos, on, onSelect }: { i: number; pos: THREE.Vector3; on: boolean; onSelect: () => void }) {
  const look = LOOKS[i % LOOKS.length];
  const mat = useMemo(() => new THREE.MeshPhysicalMaterial({
    color: look.color, flatShading: true, roughness: look.pearl ? 0.22 : 0.14, metalness: 0,
    transmission: look.pearl ? 0.6 : 0.88, thickness: 1.4, ior: 1.5, dispersion: 0.12,
    attenuationColor: new THREE.Color(look.glow), attenuationDistance: 2.2,
    clearcoat: 1, clearcoatRoughness: 0.06,
    iridescence: look.pearl ? 0.8 : 0.35, iridescenceIOR: 1.35, sheen: look.pearl ? 0.6 : 0, sheenColor: new THREE.Color(look.color), envMapIntensity: 1.25,
  }), [look]);
  useEffect(() => () => mat.dispose(), [mat]);
  const m = useRef<THREE.Group>(null);
  const glow = useRef<THREE.MeshStandardMaterial>(null);
  const k = useRef(1);
  useFrame((s, dt) => {
    k.current = THREE.MathUtils.damp(k.current, (on ? 0.92 : 0.72), 5, dt); // compact crystals; the chosen one grows a little
    if (m.current) {
      m.current.rotation.y += dt * (on ? 0.5 : 0.18);
      m.current.position.y = (on ? 0.25 : 0) + Math.sin(s.clock.elapsedTime * 0.6 + i) * 0.08;
      m.current.scale.setScalar(k.current);
    }
    if (glow.current) glow.current.emissiveIntensity = THREE.MathUtils.damp(glow.current.emissiveIntensity, on ? 3.2 : 1.1, 4, dt);
  });
  return (
    <group position={pos}>
      <group ref={m}>
        <CrystalShape cut={look.cut} mat={mat} />
        {/* a glowing shard of knowledge inside each crystal */}
        <mesh scale={[0.6, 1, 0.6]}><octahedronGeometry args={[0.13, 0]} /><meshStandardMaterial ref={glow} color="#000" emissive={look.glow} emissiveIntensity={1.2} toneMapped={false} /></mesh>
        <pointLight color={look.glow} intensity={on ? 2 : 0.6} distance={2.2} decay={2} />
      </group>
      <Halo color={look.glow} on={on} />
      {/* a light ring on the floor anchors each crystal in the space */}
      <mesh position={[0, -0.68, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.34, 0.36, 64]} />
        <meshBasicMaterial color={look.glow} transparent opacity={on ? 0.75 : 0.25} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh position={[0, -0.685, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.55, 48]} />
        <meshBasicMaterial map={shadowTex()} transparent opacity={0.6} depthWrite={false} color="#000" />
      </mesh>
      <mesh visible={false} onClick={(e) => { e.stopPropagation(); onSelect(); }} onPointerOver={() => { document.body.style.cursor = "pointer"; }} onPointerOut={() => { document.body.style.cursor = ""; }}>
        <sphereGeometry args={[0.9, 10, 10]} />
      </mesh>
    </group>
  );
}

/** The teaching circle: seven seats on a pearl platform; the teacher role travels around it. */
function Circle({ focus }: { focus: THREE.Vector3 }) {
  const N = 7, R = 1.25;
  const seats = useMemo(() => Array.from({ length: N }, (_, i) => new THREE.Vector3(Math.cos((i / N) * Math.PI * 2) * R, 0, Math.sin((i / N) * Math.PI * 2) * R)), []);
  const beams = useMemo(() => Array.from({ length: N }, () => new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: "#E4D9FF", transparent: true, opacity: 0 }))), []);
  const toTheme = useMemo(() => new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: "#F4F5FF", transparent: true, opacity: 0.55 })), []);
  useEffect(() => () => [...beams, toTheme].forEach((l) => { l.geometry.dispose(); (l.material as THREE.Material).dispose(); }), [beams, toTheme]);
  const people = useRef<(THREE.Mesh | null)[]>([]);
  useFrame((s) => {
    const t = s.clock.elapsedTime;
    const teacher = Math.floor(t / 3.5) % N;
    const phase = (t % 3.5) / 3.5;
    seats.forEach((p, i) => {
      const m = people.current[i];
      if (m) {
        const k = i === teacher ? 1.5 : 1; m.scale.lerp(new THREE.Vector3(k, k, k), 0.1);
        (m.material as THREE.MeshPhysicalMaterial).emissiveIntensity = i === teacher ? 2.6 : 0.15;
      }
      const b = beams[i];
      const pos = b.geometry.getAttribute("position") as THREE.BufferAttribute;
      const from = seats[teacher], end = from.clone().lerp(p, Math.min(1, phase * 2));
      pos.setXYZ(0, from.x, from.y + 0.15, from.z); pos.setXYZ(1, end.x, end.y + 0.15, end.z); pos.needsUpdate = true;
      (b.material as THREE.LineBasicMaterial).opacity = i === teacher ? 0 : 0.75 * (1 - Math.max(0, phase - 0.6) / 0.4);
    });
    const tp = toTheme.geometry.getAttribute("position") as THREE.BufferAttribute;
    tp.setXYZ(0, seats[teacher].x, 0.15, seats[teacher].z); tp.setXYZ(1, focus.x, focus.y + 0.45, focus.z); tp.needsUpdate = true;
  });
  return (
    <group>
      <mesh position={[0, -0.12, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[1.7, 1.8, 0.14, 96]} />
        <meshPhysicalMaterial color="#3B2F73" roughness={0.42} metalness={0.2} clearcoat={0.8} clearcoatRoughness={0.3} iridescence={0.35} envMapIntensity={0.6} />
      </mesh>
      <mesh position={[0, -0.04, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[1.72, 0.012, 8, 160]} /><meshStandardMaterial color="#000" emissive="#B48CFF" emissiveIntensity={2.2} /></mesh>
      {seats.map((p, i) => (
        <mesh key={i} position={[p.x, 0.15, p.z]} ref={(m) => { people.current[i] = m; }} castShadow>
          <sphereGeometry args={[0.14, 32, 32]} />
          <meshPhysicalMaterial color="#F4F0FF" roughness={0.2} clearcoat={1} sheen={1} sheenColor="#C9B6FF" emissive="#E4D9FF" emissiveIntensity={0.15} />
        </mesh>
      ))}
      {beams.map((b, i) => <primitive key={i} object={b} />)}
      <primitive object={toTheme} />
    </group>
  );
}

/** Thin filaments between neighbouring crystals: knowledge connects. */
function Filaments({ pos }: { pos: THREE.Vector3[] }) {
  const line = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    pos.forEach((p, i) => { const q = pos[(i + 1) % pos.length]; pts.push(p, q); });
    return new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: "#8F7BD8", transparent: true, opacity: 0.35 }));
  }, [pos]);
  useEffect(() => () => { line.geometry.dispose(); (line.material as THREE.Material).dispose(); }, [line]);
  return <primitive object={line} />;
}

/**
 * Each label sits on the outside of its crystal, away from the network: crystals on the
 * flanks get theirs to the side, the back row above, the front crystal below. The teaching
 * circle caption is not placed here; it sits under the whole scene.
 */
function Labels({ pos, selected, labelRefs }: { pos: THREE.Vector3[]; selected: number; labelRefs: React.RefObject<(HTMLElement | null)[]> }) {
  const world = useMemo(() => pos.map(() => new THREE.Vector3()), [pos]);
  const c = useMemo(() => new THREE.Vector3(), []);
  const a = useMemo(() => new THREE.Vector3(), []);
  const b = useMemo(() => new THREE.Vector3(), []);
  const right = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera, size, scene }) => {
    const spin = scene.getObjectByName("mind-spin");
    pos.forEach((p, i) => { world[i].copy(p); if (spin) spin.localToWorld(world[i]); });
    const px = (v: THREE.Vector3, out: THREE.Vector3) => { out.copy(v).project(camera); out.set((out.x * 0.5 + 0.5) * size.width, (-out.y * 0.5 + 0.5) * size.height, 0); return out; };
    const centre = px(c.set(0, 0.5, 0), new THREE.Vector3());
    right.setFromMatrixColumn(camera.matrixWorld, 0);
    const items = pos.map((_, i) => {
      const at = px(world[i], a);
      const r = (i === selected ? 0.78 : 0.62);
      const edge = px(b.copy(world[i]).addScaledVector(right, r), b);
      const rad = Math.abs(edge.x - at.x) + 10; // crystal's on-screen radius plus a gap
      const dx = at.x - centre.x, dy = at.y - centre.y, len = Math.hypot(dx, dy / 0.6) || 1;
      const ux = dx / len;
      let item: { dx: number; dy: number; alignX: -1 | 0 | 1 };
      const w = labelRefs.current?.[i]?.offsetWidth ?? 110;
      const sideFits = ux > 0 ? at.x + rad + w + 8 <= size.width : at.x - rad - w - 8 >= 0;
      if (Math.abs(ux) > 0.45 && sideFits) item = { dx: Math.sign(ux) * rad, dy: 0, alignX: ux > 0 ? 1 : -1 };
      else if (Math.abs(ux) > 0.45) item = { dx: 0, dy: -rad - 12, alignX: 0 }; // no room at the side: above it
      else if (dy < 0) item = { dx: 0, dy: -rad - 12, alignX: 0 };
      else item = { dx: 0, dy: rad + 12, alignX: 0 };
      return { el: labelRefs.current?.[i] ?? null, world: world[i], priority: i === selected ? 10 : 1, ...item };
    });
    layoutLabels(items, camera, size);
  });
  return null;
}

export default function MindScene({ quality, paused, themes, selected, onSelect, labelRefs }: { quality: "high" | "low"; paused: boolean; themes: string[]; selected: number; onSelect: (i: number) => void; labelRefs: React.RefObject<(HTMLElement | null)[]> }) {
  const pos = useMemo(() => themes.map((_, i) => {
    const a = (i / themes.length) * Math.PI * 2 + Math.PI / 6;
    return new THREE.Vector3(Math.cos(a) * 4.6, 0.5, Math.sin(a) * 3.0); // more space between crystals
  }), [themes]);
  return (
    <NexusCanvas quality={quality} paused={paused} camera={[0, 4.2, 8.6]} fov={42} fog={[15, 32]} shadows={quality === "high"} rim="#B48CFF" fill="#438BFF">
      <Aim pos={pos} />
      <Dust count={quality === "high" ? 260 : 120} radius={11} color="#B48CFF" size={0.025} speed={0.008} />
      <FadeFloor y={-0.2} radius={7} color="#0A0B1E" />
      <SlowSpin>
        {themes.map((t, i) => <Crystal key={t} i={i} pos={pos[i]} on={i === selected} onSelect={() => onSelect(i)} />)}
        <Filaments pos={pos} />
        <Circle focus={pos[selected]} />
      </SlowSpin>
      <Labels pos={pos} selected={selected} labelRefs={labelRefs} />
    </NexusCanvas>
  );
}

/**
 * Keeps the whole structure (platform, every crystal, the labels under the front ones) inside the box at any
 * size: projects the scene's extreme points and moves the camera along its viewing direction until they fit
 * within the visible area (the box fades its edges, so the margin is generous).
 */
function Aim({ pos }: { pos: THREE.Vector3[] }) {
  const pts = useMemo(() => {
    const out: THREE.Vector3[] = [];
    for (const p of pos) for (const [dx, dy, dz] of [[-0.8, 1.35, 0], [0.8, 1.35, 0], [-0.8, -1.35, 0], [0.8, -1.35, 0], [0, -1.35, 0.8], [0, 1.35, -0.8]])
      out.push(new THREE.Vector3(p.x + dx, p.y + dy, p.z + dz));
    for (let a = 0; a < 16; a++) out.push(new THREE.Vector3(Math.cos((a / 16) * Math.PI * 2) * 2.3, 0.1, Math.sin((a / 16) * Math.PI * 2) * 2.3));
    return out;
  }, [pos]);
  const dir = useMemo(() => new THREE.Vector3(0, 4.2, 8.6).normalize(), []);
  const dist = useRef(9.6);
  const tmp = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera, size, scene }) => {
    const target = new THREE.Vector3(0, 0.15, 0);
    const narrow = size.width / Math.max(1, size.height) < 1;
    camera.position.copy(dir).multiplyScalar(dist.current).add(target);
    camera.lookAt(target);
    camera.updateMatrixWorld();
    let mx = 0, my = 0;
    for (const p of pts) { tmp.copy(p).project(camera); mx = Math.max(mx, Math.abs(tmp.x)); my = Math.max(my, Math.abs(tmp.y)); }
    const need = Math.max(mx / (narrow ? 0.97 : 0.74), my / (narrow ? 0.62 : 0.7));
    // fog follows the camera so a farther camera never dims the scene
    if (scene.fog instanceof THREE.Fog) { scene.fog.near = dist.current + 4; scene.fog.far = dist.current + 20; }
    if (Math.abs(need - 1) > 0.005) dist.current = THREE.MathUtils.clamp(dist.current * (1 + (need - 1) * 0.6), 6, 30);
  });
  return null;
}

/** The constellation holds still (each crystal turns and floats in place), so its labels stay put. */
function SlowSpin({ children }: { children: React.ReactNode }) {
  return <group name="mind-spin">{children}</group>;
}
