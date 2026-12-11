"use client";

import { RoundedBox } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { FadeFloor, NexusCanvas } from "../engine/NexusCanvas";

/**
 * THE HUMAN CONSTELLATION — the committee as physical portrait installations on a curved gallery.
 *  - Each installation: a bevelled frame with real thickness, the official portrait as a texture,
 *    a thin glass sheet that catches reflections, an emissive accent strip and a soft back glow.
 *  - The selected member stands in the foreground facing the camera; neighbours recede along an
 *    arc, turned slightly, dimmed (a restrained depth cue, not a blur wall).
 *  - Behind them, a quiet NEXUS network: curved filaments, small nodes, occasional pulses. When the
 *    selection changes, light runs along three filaments into the selected frame and its accent flares.
 * Everything readable (name, role, tagline) lives in HTML outside the canvas.
 */

export interface Person { id: string; name: string; role: string; photo?: string | null }

const W = 1.62, H = 2.16;            // portrait area, 3:4
const FW = 1.86, FH = 2.62, FD = 0.14; // frame
const PHOTO_Y = 0.12;
const STEP = 0.43, R = 5.4;
const ACCENT: Record<string, string> = { President: "#895BFF", "General Secretary": "#38D9F5" };
const accentFor = (p: Person, i: number) => ACCENT[p.role] ?? (i % 2 ? "#38D9F5" : "#895BFF");
const SOLAR = new THREE.Color("#FF914D");

/* ----------------------------------------------------------------- textures */

function radialTexture(inner: string, outer: string, size = 128) {
  const c = document.createElement("canvas"); c.width = c.height = size;
  const g = c.getContext("2d")!; const gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gr.addColorStop(0, inner); gr.addColorStop(1, outer); g.fillStyle = gr; g.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function backdropTexture() {
  const c = document.createElement("canvas"); c.width = 192; c.height = 256;
  const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(96, 80, 4, 96, 110, 190);
  gr.addColorStop(0, "#2A2466"); gr.addColorStop(0.55, "#121A3A"); gr.addColorStop(1, "#0A0F22");
  g.fillStyle = gr; g.fillRect(0, 0, 192, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/** No official portrait: a designed monogram — never a stock or invented face. */
function monogramTexture(letter: string, accent: string) {
  const c = document.createElement("canvas"); c.width = 384; c.height = 512;
  const g = c.getContext("2d")!;
  g.clearRect(0, 0, 384, 512);
  g.strokeStyle = accent; g.globalAlpha = 0.35; g.lineWidth = 1.2;
  const pts = [[60, 80], [320, 60], [200, 220], [80, 380], [330, 400], [240, 480]];
  g.beginPath(); pts.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
  g.globalAlpha = 0.8; g.fillStyle = "#E6E9FF"; pts.forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 3, 0, Math.PI * 2); g.fill(); });
  g.globalAlpha = 0.9; g.lineWidth = 3; g.strokeStyle = accent;
  g.font = "600 210px Inter, system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.strokeText(letter, 192, 270);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

const loadImage = (src: string, cors: boolean, ms: number) => new Promise<HTMLImageElement>((res, rej) => {
  const img = new Image(); if (cors) img.crossOrigin = "anonymous";
  const to = window.setTimeout(() => rej(new Error("timeout")), ms);
  img.onload = () => { clearTimeout(to); res(img); }; img.onerror = () => { clearTimeout(to); rej(new Error("load")); };
  img.decoding = "async"; img.src = src;
});

/**
 * Official portrait → a small GPU texture (cover-cropped to 3:4, top-aligned like the site).
 * Tries the same-origin image optimiser first (small WebP), then the original with CORS.
 */
async function portraitTexture(url: string, px: number): Promise<THREE.Texture | null> {
  const tries: [string, boolean, number][] = [
    [`/_next/image?url=${encodeURIComponent(url)}&w=${px >= 480 ? 640 : 384}&q=78`, false, 8000],
    [url, true, 12000],
  ];
  for (const [src, cors, ms] of tries) {
    try {
      const img = await loadImage(src, cors, ms);
      const cw = px, ch = Math.round(px * 4 / 3);
      const c = document.createElement("canvas"); c.width = cw; c.height = ch;
      const g = c.getContext("2d")!;
      const s = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
      const w = img.naturalWidth * s, h = img.naturalHeight * s;
      g.imageSmoothingQuality = "high";
      g.drawImage(img, (cw - w) / 2, 0, w, h);
      g.getImageData(0, 0, 1, 1); // throws if the canvas is tainted (no CORS) → next source
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
      return t;
    } catch { /* next source */ }
  }
  return null;
}

/* ----------------------------------------------------------------- layout */

const wrap = (d: number, n: number) => { let x = ((d % n) + n) % n; if (x > n / 2) x -= n; return x; };

function slot(d: number, reach: number) {
  const a = d * STEP;
  const fore = Math.max(0, 1 - Math.abs(d)); // 1 at the selected position
  return {
    x: Math.sin(a) * R * (1 + 0.06 * Math.abs(d)),
    z: -(1 - Math.cos(a)) * R * 1.15 - (1 - fore) * 0.9 + fore * 0.35,
    ry: -a * 0.78,
    s: 0.8 + 0.2 * fore,
    o: Math.abs(d) <= reach - 0.5 ? 1 : Math.max(0, 1 - (Math.abs(d) - (reach - 0.5)) * 2),
    fore,
  };
}

/* ----------------------------------------------------------------- installation */

function Installation({ p, i, n, cur, selected, onSelect, tex, shared, reach, reduce, flare }: {
  p: Person; i: number; n: number; cur: React.RefObject<number>; selected: number; onSelect: (i: number) => void;
  tex: THREE.Texture | null; shared: Shared; reach: number; reduce: boolean; flare: React.RefObject<number>;
}) {
  const g = useRef<THREE.Group>(null);
  const photo = useRef<THREE.MeshBasicMaterial>(null);
  const strip = useRef<THREE.MeshBasicMaterial>(null);
  const glow = useRef<THREE.SpriteMaterial>(null);
  const rim = useRef<THREE.LineBasicMaterial>(null);
  const accent = useMemo(() => new THREE.Color(accentFor(p, i)), [p, i]);
  const mono = useMemo(() => (p.photo ? null : monogramTexture(p.name[0], accentFor(p, i))), [p, i]);
  useEffect(() => () => mono?.dispose(), [mono]);
  const fade = useRef(0);
  const rimGeom = useMemo(() => {
    const m = 0.03, x = W / 2 + m, y = H / 2 + m;
    return new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-x, -y, 0), new THREE.Vector3(x, -y, 0), new THREE.Vector3(x, y, 0), new THREE.Vector3(-x, y, 0), new THREE.Vector3(-x, -y, 0)]);
  }, []);
  useEffect(() => () => rimGeom.dispose(), [rimGeom]);
  const col = useMemo(() => new THREE.Color(), []);

  useFrame(({ clock }, dt) => {
    if (!g.current) return;
    const d = wrap(i - (cur.current ?? 0), n);
    const s = slot(d, reach);
    const t = clock.elapsedTime;
    const bob = reduce ? 0 : Math.sin(t * 0.7 + i * 1.3) * 0.035;
    g.current.position.set(s.x, bob, s.z);
    g.current.rotation.set(0, s.ry + (reduce ? 0 : Math.sin(t * 0.4 + i) * 0.015), 0);
    g.current.scale.setScalar(s.s);
    g.current.visible = s.o > 0.01;
    const isSel = i === selected;
    // portrait: full light in front, dimmed as it recedes (a calm depth cue)
    fade.current = THREE.MathUtils.damp(fade.current, tex || mono ? 1 : 0, 4, dt);
    if (photo.current) {
      const lit = 0.5 + 0.5 * s.fore;
      photo.current.color.setScalar(lit);
      photo.current.opacity = s.o * fade.current;
    }
    const f = isSel ? (flare.current ?? 0) : 0;
    if (strip.current) { col.copy(accent).lerp(SOLAR, isSel ? 0.85 : 0).multiplyScalar((isSel ? 1.6 : 0.7) + f * 2.2); strip.current.color.copy(col); strip.current.opacity = s.o; }
    if (rim.current) { rim.current.color.copy(isSel ? col : accent); rim.current.opacity = s.o * (0.25 + 0.55 * s.fore + f * 0.4); }
    if (glow.current) { glow.current.color.copy(accent); glow.current.opacity = s.o * (0.02 + 0.13 * s.fore + f * 0.3); }
  });

  return (
    <group ref={g}>
      {/* back glow */}
      <sprite position={[0, 0.1, -0.4]} scale={[FW * 2.4, FH * 1.9, 1]}>
        <spriteMaterial ref={glow} map={shared.glow} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>
      {/* frame body: bevelled, with real thickness */}
      <RoundedBox args={[FW, FH, FD]} radius={0.06} smoothness={3} material={shared.frame}
        onClick={(e) => { e.stopPropagation(); onSelect(i); }}
        onPointerOver={() => { document.body.style.cursor = "pointer"; }} onPointerOut={() => { document.body.style.cursor = ""; }} />
      {/* recessed portrait well */}
      <mesh position={[0, PHOTO_Y, FD / 2 + 0.001]} material={shared.backdrop} geometry={shared.plane} />
      <mesh position={[0, PHOTO_Y, FD / 2 + 0.003]} geometry={shared.plane}>
        {/* keyed: a map arriving later needs a fresh shader (USE_MAP), or the plane renders flat white */}
        <meshBasicMaterial key={tex ? "photo" : "mono"} ref={photo} map={tex ?? mono} transparent toneMapped={false} opacity={0} />
      </mesh>
      {/* glass sheet: catches the environment, keeps the photo clear */}
      <mesh position={[0, PHOTO_Y, FD / 2 + 0.012]} geometry={shared.plane} material={shared.glass} />
      <lineLoop position={[0, PHOTO_Y, FD / 2 + 0.014]} geometry={rimGeom}>
        <lineBasicMaterial ref={rim} transparent toneMapped={false} />
      </lineLoop>
      {/* emissive accent strip on the lower bezel */}
      <mesh position={[0, -FH / 2 + 0.12, FD / 2 + 0.006]}>
        <boxGeometry args={[FW * 0.46, 0.022, 0.01]} />
        <meshBasicMaterial ref={strip} transparent toneMapped={false} />
      </mesh>
    </group>
  );
}

/* ----------------------------------------------------------------- network */

function Network({ selected, quality, reduce, flare }: { selected: number; quality: "high" | "low"; reduce: boolean; flare: React.RefObject<number> }) {
  const count = quality === "high" ? 30 : 18;
  const { nodes, links, geom, nodeGeom, curves, anchorCurves } = useMemo(() => {
    let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const nodes: THREE.Vector3[] = [];
    for (let k = 0; k < count; k++) {
      const a = (k / count - 0.5) * Math.PI * 1.25 + (rnd() - 0.5) * 0.18;
      const r = 8.5 + rnd() * 2.2;
      nodes.push(new THREE.Vector3(Math.sin(a) * r, -0.3 + rnd() * 3.2, -Math.cos(a) * r * 0.55 - 3.2));
    }
    const links: [number, number][] = [];
    nodes.forEach((p, a) => {
      nodes.map((q, b) => [b, p.distanceTo(q)] as const).filter(([b]) => b !== a).sort((x, y) => x[1] - y[1]).slice(0, 2)
        .forEach(([b]) => { if (!links.some(([u, v]) => (u === a && v === b) || (u === b && v === a))) links.push([a, b]); });
    });
    const curve = (a: THREE.Vector3, b: THREE.Vector3, lift = 0.22) => new THREE.QuadraticBezierCurve3(a, a.clone().add(b).multiplyScalar(0.5).add(new THREE.Vector3(0, lift, 0.25)), b);
    const curves = links.map(([a, b]) => curve(nodes[a], nodes[b]));
    // the selected frame's anchor (top edge, just behind the frame) linked to the three nearest nodes above it
    const anchor = new THREE.Vector3(0, 1.32, 0.0);
    const near3 = nodes.map((q, k) => [k, Math.abs(q.x) + Math.abs(q.y - 2.2) * 0.6] as const).sort((x, y) => x[1] - y[1]).slice(0, 3).map(([k]) => k);
    const anchorCurves = near3.map((k) => new THREE.QuadraticBezierCurve3(nodes[k], nodes[k].clone().lerp(anchor, 0.5).add(new THREE.Vector3(0, 0.45, 0)), anchor));
    const pts: number[] = [], cols: number[] = [];
    const cA = new THREE.Color("#895BFF"), cB = new THREE.Color("#38D9F5");
    [...curves, ...anchorCurves].forEach((c, k) => {
      const s = c.getPoints(14); const cc = k % 3 === 0 ? cB : cA;
      for (let j = 0; j < s.length - 1; j++) { pts.push(...s[j].toArray(), ...s[j + 1].toArray()); cols.push(cc.r, cc.g, cc.b, cc.r, cc.g, cc.b); }
    });
    const geom = new THREE.BufferGeometry();
    geom.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    geom.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
    const nodeGeom = new THREE.BufferGeometry().setFromPoints(nodes);
    return { nodes, links, geom, nodeGeom, curves, anchorCurves };
  }, [count]);
  useEffect(() => () => { geom.dispose(); nodeGeom.dispose(); }, [geom, nodeGeom]);
  const dot = useMemo(() => radialTexture("rgba(255,255,255,1)", "rgba(255,255,255,0)", 64), []);
  useEffect(() => () => dot.dispose(), [dot]);

  // pulses: three run into the selected frame on every change; one ambient pulse wanders the web
  const pulses = useRef<(THREE.Sprite | null)[]>([]);
  const state = useRef({ sel: selected, born: -10, amb: { c: 0, t: 0 } });
  const lineMat = useRef<THREE.LineBasicMaterial>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime, st = state.current;
    if (st.sel !== selected) { st.sel = selected; st.born = t; }
    const age = t - st.born;
    flare.current = age < 1.6 ? Math.max(0, Math.sin(Math.min(1, Math.max(0, (age - 0.55) / 0.9)) * Math.PI)) : 0;
    anchorCurves.forEach((c, k) => {
      const sp = pulses.current[k]; if (!sp) return;
      const u = (age - k * 0.08) / 0.75;
      sp.visible = !reduce && u > 0 && u < 1;
      if (sp.visible) { c.getPoint(u, sp.position); (sp.material as THREE.SpriteMaterial).opacity = Math.sin(u * Math.PI); }
    });
    const amb = pulses.current[3];
    if (amb) {
      if (t - st.amb.t > 2.8) { st.amb.t = t; st.amb.c = Math.floor((t * 7.3) % curves.length); }
      const u = (t - st.amb.t) / 1.6;
      amb.visible = !reduce && u < 1;
      if (amb.visible) { curves[st.amb.c].getPoint(Math.min(1, u), amb.position); (amb.material as THREE.SpriteMaterial).opacity = 0.7 * Math.sin(Math.min(1, u) * Math.PI); }
    }
    // the web brightens softly as the pulse arrives
    if (lineMat.current) lineMat.current.opacity = 0.16 + flare.current * 0.1;
  });
  void links; void nodes;
  return (
    <group>
      <lineSegments geometry={geom}>
        <lineBasicMaterial ref={lineMat} vertexColors transparent opacity={0.16} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </lineSegments>
      <points geometry={nodeGeom}>
        <pointsMaterial map={dot} color="#CFE9FF" size={0.16} sizeAttenuation transparent opacity={0.75} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </points>
      {[0, 1, 2, 3].map((k) => (
        <sprite key={k} ref={(el) => { pulses.current[k] = el; }} scale={k < 3 ? 0.34 : 0.24} visible={false}>
          <spriteMaterial map={dot} color={k === 1 ? "#FFB27A" : k === 3 ? "#38D9F5" : "#C9B5FF"} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
        </sprite>
      ))}
    </group>
  );
}

/* ----------------------------------------------------------------- camera + driver */

interface Shared { frame: THREE.Material; backdrop: THREE.Material; glass: THREE.Material; plane: THREE.PlaneGeometry; glow: THREE.Texture }

function useShared(): Shared {
  const s = useMemo<Shared>(() => ({
    frame: new THREE.MeshPhysicalMaterial({ color: "#151C38", metalness: 0.55, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.18, envMapIntensity: 1.1 }),
    backdrop: new THREE.MeshBasicMaterial({ map: backdropTexture(), toneMapped: false }),
    glass: new THREE.MeshPhysicalMaterial({ color: "#ffffff", transparent: true, opacity: 0.05, roughness: 0.08, metalness: 0, specularIntensity: 0.35, envMapIntensity: 0.28, depthWrite: false }),
    plane: new THREE.PlaneGeometry(W, H),
    glow: radialTexture("rgba(255,255,255,.9)", "rgba(255,255,255,0)"),
  }), []);
  useEffect(() => () => {
    s.frame.dispose(); (s.backdrop as THREE.MeshBasicMaterial).map?.dispose(); s.backdrop.dispose(); s.glass.dispose(); s.plane.dispose(); s.glow.dispose();
  }, [s]);
  return s;
}

/** Fits the selected installation to the view at any aspect ratio and lets the camera drift with the move. */
function Rig({ cur, selected, n, reduce }: { cur: React.RefObject<number>; selected: number; n: number; reduce: boolean }) {
  const { camera, size } = useThree();
  const v = useRef(0);
  useFrame((_, dt) => {
    const cam = camera as THREE.PerspectiveCamera;
    const prev = cur.current ?? 0;
    const target = prev + wrap(selected - prev, n);
    const next = reduce ? target : THREE.MathUtils.damp(prev, target, 4.2, Math.min(dt, 0.05));
    v.current = THREE.MathUtils.damp(v.current, (next - prev) / Math.max(dt, 1e-3), 6, dt);
    cur.current = ((next % n) + n) % n;
    // fit: the selected frame takes ~60% of the height, and never more than ~62% of the width
    const aspect = size.width / Math.max(1, size.height);
    const tan = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    const dist = Math.max((FH * 1.02) / 0.6 / (2 * tan), (FW * 1.02) / (aspect < 1 ? 0.66 : 0.3) / (2 * tan * aspect));
    const sway = reduce ? 0 : THREE.MathUtils.clamp(v.current * 0.12, -0.55, 0.55);
    cam.position.x = THREE.MathUtils.damp(cam.position.x, sway, 3, dt);
    cam.position.y = 0.35;
    cam.position.z = THREE.MathUtils.damp(cam.position.z, 0.35 + dist + Math.abs(sway) * 0.5, 3, dt);
    cam.lookAt(sway * 0.4, -0.2, 0);
  });
  return null;
}

/* ----------------------------------------------------------------- scene */

export default function ConstellationScene({ quality, paused, people, selected, onSelect, reduce = false }: {
  quality: "high" | "low"; paused: boolean; people: Person[]; selected: number; onSelect: (i: number) => void; reduce?: boolean;
}) {
  const n = people.length;
  const cur = useRef(selected);
  const flare = useRef(0);
  const reach = quality === "high" ? 3.5 : 2.5;
  const [tex, setTex] = useState<Record<string, THREE.Texture | null>>({});
  const shared = useShared();

  // nearest portraits first, the rest in idle time; small textures, disposed on unmount
  useEffect(() => {
    let alive = true; const made: THREE.Texture[] = [];
    const px = quality === "high" ? 480 : 360;
    const order = people.map((p, k) => [p, Math.abs(wrap(k - selected, n))] as const).sort((a, b) => a[1] - b[1]).map(([p]) => p);
    (async () => {
      for (const [k, p] of order.entries()) {
        if (!alive) return;
        if (!p.photo) continue;
        if (k > 5) await new Promise((r) => ((window as Window & { requestIdleCallback?: (cb: () => void) => number }).requestIdleCallback ?? ((cb: () => void) => setTimeout(cb, 50)))(() => r(null)));
        const t = await portraitTexture(p.photo, px);
        if (!alive) { t?.dispose(); return; }
        if (t) made.push(t);
        setTex((m) => ({ ...m, [p.id]: t }));
      }
    })();
    return () => { alive = false; made.forEach((t) => t.dispose()); };
    // load once per member list; selection changes only reorder priority on the next mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [people, quality]);

  return (
    <NexusCanvas quality={quality} paused={paused} camera={[0, 0.35, 9]} fov={34} fog={[12, 26]} rim="#38D9F5" fill="#895BFF" exposure={1.0}>
      <Rig cur={cur} selected={selected} n={n} reduce={reduce} />
      <spotLight position={[0, 4.5, 5]} angle={0.42} penumbra={0.9} intensity={22} distance={16} decay={1.6} color="#FFF1E2" />
      <Network selected={selected} quality={quality} reduce={reduce} flare={flare} />
      {people.map((p, i) => (
        <Installation key={p.id} p={p} i={i} n={n} cur={cur} selected={selected} onSelect={onSelect} tex={tex[p.id] ?? null} shared={shared} reach={reach} reduce={reduce} flare={flare} />
      ))}
      <FadeFloor y={-1.62} radius={9} color="#0A0E20" />
    </NexusCanvas>
  );
}
