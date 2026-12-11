"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { Billboard, Text } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { NexusCanvas, Dust, FONT_URL } from "../engine/NexusCanvas";

export interface CinemaItem { id: string; src: string; title: string; tag: string }

export const SPACING = 4.2;
const PLACEHOLDER = new THREE.Color("#13224a");
const WHITE = new THREE.Color("#ffffff");

/** Same-origin URL through Next's image optimiser, so WebGL can use the official photos as textures. */
const textureUrl = (src: string) => `/_next/image?url=${encodeURIComponent(src)}&w=640&q=75`;

function Photo({ item, i, progressZ }: { item: CinemaItem; i: number; progressZ: React.RefObject<number> }) {
  const [tex, setTex] = useState<THREE.Texture | null>(null);
  const [aspect, setAspect] = useState(4 / 3);
  const grp = useRef<THREE.Group>(null);
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  const frame = useRef<THREE.MeshBasicMaterial>(null);
  const photo = useRef<THREE.Mesh>(null);
  const shownAt = useRef<number | null>(null); // clock time the photo started developing
  useEffect(() => {
    let alive = true;
    const done = (t: THREE.Texture) => {
      if (!alive) { t.dispose(); return; }
      t.colorSpace = THREE.SRGBColorSpace;
      const img = t.image as HTMLImageElement;
      if (img?.width) setAspect(img.width / img.height);
      setTex(t);
    };
    // the small optimised copy first; if the optimiser is unavailable, the original (interactup.in allows CORS)
    new THREE.TextureLoader().load(textureUrl(item.src), done, undefined, () => {
      if (alive) new THREE.TextureLoader().setCrossOrigin("anonymous").load(item.src, done, undefined, () => {}); // both failed: the framed placeholder stays
    });
    return () => { alive = false; };
  }, [item.src]);
  useEffect(() => () => tex?.dispose(), [tex]);

  const side = i % 2 ? 1 : -1;
  const base = useMemo(() => new THREE.Vector3(side * (1.9 + (i % 3) * 0.25), Math.sin(i * 1.3) * 0.6, -i * SPACING), [i, side]);
  useFrame((s) => {
    const camZ = progressZ.current ?? 0;
    const d = base.z - (camZ - 4); // distance in front of the camera's focus
    const vis = THREE.MathUtils.clamp(1 - Math.abs(d) / 9, 0, 1);
    if (grp.current) {
      grp.current.position.set(base.x * (0.75 + vis * 0.25), base.y + Math.sin(s.clock.elapsedTime * 0.5 + i) * 0.08, base.z);
      grp.current.rotation.y = -side * (0.35 - vis * 0.2);
    }
    // The photo "develops": it rises out of the dark placeholder colour over ~0.9s once it has loaded
    if (tex && shownAt.current === null) shownAt.current = s.clock.elapsedTime;
    const dev = shownAt.current === null ? 0 : THREE.MathUtils.smoothstep(s.clock.elapsedTime - shownAt.current, 0, 0.9);
    if (mat.current) {
      mat.current.opacity = 0.15 + vis * 0.85;
      mat.current.color.copy(PLACEHOLDER).lerp(WHITE, dev);
    }
    if (photo.current) photo.current.scale.setScalar(0.94 + dev * 0.06);
    if (frame.current) frame.current.opacity = 0.1 + vis * 0.6;
  });
  const w = 2.6, h = w / aspect;
  return (
    <group ref={grp}>
      <mesh position={[0, 0, -0.01]}><planeGeometry args={[w + 0.08, h + 0.08]} /><meshBasicMaterial ref={frame} color={side > 0 ? "#38D9F5" : "#895BFF"} transparent opacity={0.4} /></mesh>
      {/* key: a material first drawn without a map never picks one up later (the shader is compiled
          without texture sampling), so it is rebuilt when the photo arrives — otherwise it renders white */}
      <mesh ref={photo}><planeGeometry args={[w, h]} /><meshBasicMaterial key={tex ? "photo" : "waiting"} ref={mat} map={tex ?? undefined} color={PLACEHOLDER} transparent toneMapped={false} /></mesh>
      {!tex && <Text font={FONT_URL} fontSize={0.16} maxWidth={w - 0.3} textAlign="center" color="#8995AD" position={[0, 0, 0.01]}>{item.title}</Text>}
      <Billboard position={[0, -h / 2 - 0.3, 0]}>
        <Text font={FONT_URL} fontSize={0.14} color="#F4F5FF" anchorX="center" maxWidth={2.8} textAlign="center">{item.title}</Text>
        <Text font={FONT_URL} fontSize={0.09} letterSpacing={0.2} color="#38D9F5" anchorX="center" position={[0, -0.2, 0]}>{item.tag.toUpperCase()}</Text>
      </Billboard>
    </group>
  );
}

function Trail({ count, progressZ }: { count: number; progressZ: React.RefObject<number> }) {
  const curve = useMemo(() => new THREE.CatmullRomCurve3(Array.from({ length: count + 2 }, (_, i) => new THREE.Vector3(Math.sin(i * 0.9) * 0.8, -1.4 + Math.cos(i * 0.6) * 0.3, 4 - i * SPACING))), [count]);
  const pts = useMemo(() => curve.getPoints(count * 24), [curve, count]);
  const base = useMemo(() => new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: "#153B70", transparent: true, opacity: 0.8 })), [pts]);
  const lit = useMemo(() => new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: "#FF914D", transparent: true, opacity: 0.95 })), [pts]);
  useEffect(() => () => [base, lit].forEach((l) => { l.geometry.dispose(); (l.material as THREE.Material).dispose(); }), [base, lit]);
  useFrame(() => {
    const z = progressZ.current ?? 0;
    const k = THREE.MathUtils.clamp((4 - (z - 6)) / ((count + 1) * SPACING), 0, 1);
    lit.geometry.setDrawRange(0, Math.floor(k * pts.length));
  });
  return (<group><primitive object={base} /><primitive object={lit} /></group>);
}

function Rig({ progress, length, progressZ }: { progress: React.RefObject<number>; length: number; progressZ: React.RefObject<number> }) {
  const { camera, pointer } = useThree();
  useFrame((_, dt) => {
    const targetZ = 6 - (progress.current ?? 0) * (length * SPACING);
    const z = THREE.MathUtils.damp(camera.position.z, targetZ, 4, dt);
    camera.position.set(THREE.MathUtils.damp(camera.position.x, pointer.x * 0.7, 3, dt), THREE.MathUtils.damp(camera.position.y, 0.2 + pointer.y * 0.4, 3, dt), z);
    camera.lookAt(0, 0, z - 6);
    progressZ.current = z;
  });
  return null;
}

export default function ImpactScene({ quality, paused, items, progress, milestone }: { quality: "high" | "low"; paused: boolean; items: CinemaItem[]; progress: React.RefObject<number>; milestone: string }) {
  const progressZ = useRef(6);
  return (
    <NexusCanvas quality={quality} paused={paused} camera={[0, 0.2, 6]} fov={55} fog={[6, 22]} bloom={false} environment={false} lights={false}>
      <Dust count={quality === "high" ? 1400 : 500} radius={30} size={0.04} speed={0.005} />
      <Trail count={items.length} progressZ={progressZ} />
      {items.map((it, i) => <Photo key={it.id} item={it} i={i} progressZ={progressZ} />)}
      <group position={[0, 0.2, -(items.length + 0.6) * SPACING]}>
        <Text font={FONT_URL} fontSize={0.9} color="#FF914D" anchorX="center">5,000+</Text>
        <Text font={FONT_URL} fontSize={0.22} letterSpacing={0.18} color="#F4F5FF" anchorX="center" position={[0, -0.75, 0]} maxWidth={6} textAlign="center">{milestone}</Text>
      </group>
      <Rig progress={progress} length={items.length + 1} progressZ={progressZ} />
    </NexusCanvas>
  );
}
