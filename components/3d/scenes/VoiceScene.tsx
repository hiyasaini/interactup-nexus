"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { NexusCanvas, Dust } from "../engine/NexusCanvas";

/**
 * Studio microphone: a perforated chrome grille inside a glass capsule, an inner core that
 * glows with your voice, a chrome band with an LED strip, a polished stand on a reflective
 * stage floor and sound rings. Everything that reacts to sound is driven by real audio — `levelRef`
 * (live RMS) and `spectrumRef` (live frequency bins) from the visitor's microphone — and nothing
 * pretends: with the mic closed the halo is still and the stage only breathes.
 * States: idle (breathing, leans toward the pointer) · ready (countdown beats) · listening (voice-
 * reactive core, spectrum halo, rings) · processing (a scan rises through the mic) · result (the
 * recording's own loudness envelope ripples across the floor once, then a settled glow).
 */
export type MicState = "idle" | "ready" | "listening" | "processing" | "result";
interface Props {
  quality: "high" | "low";
  paused: boolean;
  /** live RMS amplitude 0–1 from the visitor's microphone (0 when the mic is closed) */
  levelRef: React.RefObject<number>;
  /** live frequency spectrum from the analyser (null when the mic is closed) */
  spectrumRef: React.RefObject<Uint8Array | null>;
  /** loudness of the last recording, one value per 100 ms — replayed in the result state */
  envelopeRef: React.RefObject<number[]>;
  state: MicState;
  /** result colouring: cool when the pace sat in the comfortable band */
  tone: "cool" | "warm";
}
const C = { cyan: new THREE.Color("#38D9F5"), violet: new THREE.Color("#895BFF"), solar: new THREE.Color("#FF914D"), red: new THREE.Color("#FF4D4D"), amber: new THREE.Color("#FFC477") };

/** Perforated-metal alpha mask (hexagonal holes), drawn once on a canvas. */
function useGrilleTexture() {
  const tex = useMemo(() => {
    const c = document.createElement("canvas"); c.width = 256; c.height = 256;
    const g = c.getContext("2d")!;
    g.fillStyle = "#fff"; g.fillRect(0, 0, 256, 256);
    g.fillStyle = "#000";
    const r = 5.2, dx = 14, dy = 12.1;
    for (let row = 0; row * dy < 256 + dy; row++) for (let col = 0; col * dx < 256 + dx; col++) {
      const x = col * dx + (row % 2 ? dx / 2 : 0), y = row * dy;
      g.beginPath();
      for (let k = 0; k < 6; k++) { const a = (Math.PI / 3) * k + Math.PI / 6; g.lineTo(x + r * Math.cos(a), y + r * Math.sin(a)); }
      g.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 3); t.anisotropy = 4;
    return t;
  }, []);
  useEffect(() => () => tex.dispose(), [tex]);
  return tex;
}

function Mic({ levelRef, state, tone }: Pick<Props, "levelRef" | "state" | "tone">) {
  const grille = useGrilleTexture();
  const grp = useRef<THREE.Group>(null);
  const core = useRef<THREE.MeshStandardMaterial>(null);
  const led = useRef<THREE.MeshStandardMaterial>(null);
  const status = useRef<THREE.MeshStandardMaterial>(null);
  const scan = useRef<THREE.Mesh>(null);
  const smooth = useRef(0);
  const since = useRef({ state, t: 0 });
  useFrame((s, dt) => {
    const t = s.clock.elapsedTime;
    if (since.current.state !== state) since.current = { state, t };
    const st = t - since.current.t;
    smooth.current = THREE.MathUtils.lerp(smooth.current, levelRef.current ?? 0, 0.25);
    const L = smooth.current;
    if (grp.current) {
      // idle: lean gently toward the pointer; listening: steady, lifted by the voice
      const lean = state === "idle" || state === "result" ? s.pointer.x * 0.45 : 0;
      grp.current.rotation.y = THREE.MathUtils.damp(grp.current.rotation.y, -0.2 + lean + Math.sin(t * 0.35) * 0.18, 3, dt);
      grp.current.rotation.x = THREE.MathUtils.damp(grp.current.rotation.x, state === "idle" ? -s.pointer.y * 0.08 : 0, 3, dt);
      grp.current.position.y = Math.sin(t * 0.8) * 0.05 + L * 0.12;
    }
    if (core.current) {
      const target = state === "processing" ? C.violet : state === "result" ? (tone === "cool" ? C.cyan : C.solar) : C.cyan;
      core.current.emissive.lerp(target, 0.06);
      const base = state === "idle" ? 0.7 + Math.sin(t * 1.2) * 0.25 : state === "ready" ? 1.2 + Math.max(0, Math.sin(st * Math.PI / 0.75)) * 2.5 : state === "processing" ? 1.6 + Math.sin(t * 5) * 0.6 : state === "result" ? 1.8 : 1.1;
      core.current.emissiveIntensity = base + L * 9;
    }
    if (led.current) {
      led.current.emissiveIntensity = state === "processing" ? 3 + Math.sin(t * 9) * 1.5 : 2.2 + L * 6 + Math.sin(t * 2) * 0.3;
    }
    if (status.current) {
      status.current.emissive.copy(state === "listening" ? C.red : state === "ready" ? C.amber : state === "processing" ? C.violet : C.cyan);
      status.current.emissiveIntensity = state === "listening" ? 3 + Math.sin(t * 6) * 1.5 : state === "ready" ? 2.4 : 1.4;
    }
    if (scan.current) {
      const on = state === "processing";
      scan.current.visible = on;
      if (on) {
        const k = (st * 0.9) % 1; // a ring of light rising through the microphone
        scan.current.position.y = -1.3 + k * 3.1;
        const sc = 0.55 + Math.sin(k * Math.PI) * 0.35;
        scan.current.scale.set(sc, sc, sc);
        (scan.current.material as THREE.MeshBasicMaterial).opacity = Math.sin(k * Math.PI) * 0.9;
      }
    }
  });
  return (
    <group ref={grp} position={[0, 0.1, 0]}>
      {/* processing: a ring of light rising through the microphone */}
      <mesh ref={scan} rotation={[Math.PI / 2, 0, 0]} visible={false}>
        <torusGeometry args={[0.95, 0.012, 8, 128]} />
        <meshBasicMaterial color="#B48CFF" transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>
      {/* inner glowing core — the voice made visible */}
      <mesh position={[0, 1.05, 0]}>
        <capsuleGeometry args={[0.38, 0.42, 16, 32]} />
        <meshStandardMaterial ref={core} color="#0B3A52" emissive="#38D9F5" emissiveIntensity={1} roughness={0.4} />
      </mesh>
      {/* perforated chrome grille */}
      <mesh position={[0, 1.05, 0]} castShadow>
        <capsuleGeometry args={[0.58, 0.52, 24, 64]} />
        <meshStandardMaterial color="#C9D6E8" metalness={1} roughness={0.28} alphaMap={grille} alphaTest={0.5} side={THREE.DoubleSide} envMapIntensity={1.4} />
      </mesh>
      {/* glass capsule */}
      <mesh position={[0, 1.05, 0]}>
        <capsuleGeometry args={[0.66, 0.56, 24, 64]} />
        <meshPhysicalMaterial color="#BFEFFF" transmission={0.92} thickness={0.35} roughness={0.06} ior={1.45} clearcoat={1} clearcoatRoughness={0.05} transparent opacity={0.55} envMapIntensity={1.2} />
      </mesh>
      {/* chrome band with LED strip */}
      <mesh position={[0, 0.5, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[0.66, 0.07, 24, 96]} />
        <meshStandardMaterial color="#DDE6F5" metalness={1} roughness={0.18} />
      </mesh>
      <mesh position={[0, 0.5, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.735, 0.012, 8, 128]} />
        <meshStandardMaterial ref={led} color="#0B1226" emissive="#438BFF" emissiveIntensity={2.4} />
      </mesh>
      {/* status light */}
      <mesh position={[0, 0.5, 0.74]}>
        <sphereGeometry args={[0.045, 16, 16]} />
        <meshStandardMaterial ref={status} color="#111" emissive="#38D9F5" emissiveIntensity={1.4} />
      </mesh>
      {/* yoke */}
      <mesh position={[0, 0.5, 0]} rotation={[0, 0, Math.PI]} castShadow>
        <torusGeometry args={[0.86, 0.035, 16, 64, Math.PI]} />
        <meshStandardMaterial color="#8C9AB3" metalness={1} roughness={0.32} />
      </mesh>
      {[-0.86, 0.86].map((x) => (
        <mesh key={x} position={[x, 0.5, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.07, 0.07, 0.08, 24]} />
          <meshStandardMaterial color="#DDE6F5" metalness={1} roughness={0.2} />
        </mesh>
      ))}
      {/* stand */}
      <mesh position={[0, -0.65, 0]} castShadow>
        <cylinderGeometry args={[0.05, 0.065, 1.5, 32]} />
        <meshStandardMaterial color="#C9D6E8" metalness={1} roughness={0.22} />
      </mesh>
      <mesh position={[0, -1.36, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.62, 0.72, 0.1, 64]} />
        <meshStandardMaterial color="#1A2238" metalness={0.85} roughness={0.35} />
      </mesh>
      <mesh position={[0, -1.305, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.62, 0.01, 8, 128]} />
        <meshStandardMaterial color="#0B1226" emissive="#38D9F5" emissiveIntensity={2} />
      </mesh>
    </group>
  );
}

/** Sound rings on the stage floor: each ring holds the amplitude from a moment ago, so loud words ripple outward. */
function Rings({ levelRef, envelopeRef, state }: Pick<Props, "levelRef" | "envelopeRef" | "state">) {
  const N = 7;
  const history = useRef<number[]>(Array(N).fill(0));
  const refs = useRef<(THREE.Mesh | null)[]>([]);
  const acc = useRef(0);
  const replay = useRef({ state, t: 0 });
  useFrame((s, dt) => {
    const t = s.clock.elapsedTime;
    if (replay.current.state !== state) replay.current = { state, t };
    acc.current += dt;
    if (acc.current > 0.07) {
      acc.current = 0;
      let v = levelRef.current ?? 0;
      // result: the recording's own loudness envelope ripples out once, at 3× speed
      if (state === "result") { const env = envelopeRef.current ?? []; const idx = Math.floor((t - replay.current.t) * 30); v = idx < env.length ? env[idx] : 0; }
      if (state === "ready") v = Math.max(0, Math.sin((t - replay.current.t) * Math.PI / 0.75)) * 0.25; // countdown beats
      history.current.unshift(v); history.current.length = N;
    }
    refs.current.forEach((m, i) => {
      if (!m) return;
      const L = history.current[i] ?? 0;
      m.scale.setScalar(1 + i * 0.36 + L * 0.9);
      const mat = m.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = (0.35 + L * 7 + 0.15 * Math.sin(t * 1.5 - i)) * (1 - i / N);
      mat.opacity = Math.min(1, 0.25 + L * 2) * (1 - i / (N + 1));
    });
  });
  return (
    <group position={[0, -1.24, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      {Array.from({ length: N }, (_, i) => (
        <mesh key={i} ref={(m) => { refs.current[i] = m; }}>
          <torusGeometry args={[0.95, 0.008, 8, 160]} />
          <meshStandardMaterial color="#000" emissive={i % 3 === 2 ? "#895BFF" : i % 2 ? "#438BFF" : "#38D9F5"} emissiveIntensity={0.5} transparent opacity={0.4} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Spectrum halo: 64 bars around the capsule, each driven by a real frequency band from the analyser.
 * With the microphone closed the bars rest flat — nothing moves unless there is real sound.
 */
function SpectrumHalo({ spectrumRef, state }: Pick<Props, "spectrumRef" | "state">) {
  const N = 64;
  const mesh = useRef<THREE.InstancedMesh>(null);
  const vals = useRef(new Float32Array(N));
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const geo = useMemo(() => new THREE.BoxGeometry(0.022, 1, 0.022).translate(0, 0.5, 0), []);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.9, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending }), []);
  useEffect(() => () => { geo.dispose(); mat.dispose(); }, [geo, mat]);
  useEffect(() => {
    const m = mesh.current; if (!m) return;
    const col = new THREE.Color();
    for (let i = 0; i < N; i++) { col.copy(C.cyan).lerp(C.violet, Math.abs(i / N - 0.5) * 2); m.setColorAt(i, col); }
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, []);
  useFrame((_, dt) => {
    const m = mesh.current; if (!m) return;
    const spec = state === "listening" ? spectrumRef.current : null;
    for (let i = 0; i < N; i++) {
      // mirror the spectrum around the ring; low frequencies at the bottom, logarithmic bins
      const k = i < N / 2 ? i : N - 1 - i;
      const bin = spec ? Math.floor(Math.pow(k / (N / 2), 1.8) * spec.length * 0.45) + 2 : 0;
      const target = spec ? spec[bin] / 255 : 0;
      vals.current[i] = THREE.MathUtils.damp(vals.current[i], target, target > vals.current[i] ? 18 : 6, dt);
      const a = (i / N) * Math.PI * 2 - Math.PI / 2;
      dummy.position.set(Math.cos(a) * 1.02, 1.15 + Math.sin(a) * 1.02, 0);
      dummy.rotation.set(0, 0, a - Math.PI / 2);
      dummy.scale.set(1, 0.02 + vals.current[i] * 0.75, 1);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
    mat.opacity = THREE.MathUtils.damp(mat.opacity, state === "listening" ? 0.9 : 0.18, 4, dt);
  });
  return <instancedMesh ref={mesh} args={[geo, mat, N]} frustumCulled={false} />;
}

/** Reflective stage floor that catches the mic's light and shadow, fading softly at its edge. */
function Floor() {
  const fade = useMemo(() => {
    const c = document.createElement("canvas"); c.width = c.height = 128;
    const g = c.getContext("2d")!; const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, "#fff"); gr.addColorStop(0.55, "#bbb"); gr.addColorStop(1, "#000");
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }, []);
  useEffect(() => () => fade.dispose(), [fade]);
  return (
    <mesh position={[0, -1.415, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <circleGeometry args={[3.4, 96]} />
      <meshStandardMaterial color="#0A1124" metalness={0.6} roughness={0.5} envMapIntensity={0.35} alphaMap={fade} transparent />
    </mesh>
  );
}

/** Aim the camera at the microphone's centre. */
function Aim() {
  useFrame(({ camera }) => camera.lookAt(0, 0.2, 0));
  return null;
}

/** A restrained particle shell, pushed outward by the voice. */
function Aura({ levelRef, count }: Pick<Props, "levelRef"> & { count: number }) {
  const geom = useMemo(() => {
    const base = new Float32Array(count * 3);
    let seed = 7;
    const r = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    for (let i = 0; i < count; i++) {
      const u = r() * 2 - 1, th = r() * Math.PI * 2, s = Math.sqrt(1 - u * u), rad = 2 + r() * 0.8;
      base.set([s * Math.cos(th) * rad, u * rad * 1.1 + 0.6, s * Math.sin(th) * rad], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(base.slice(), 3));
    g.userData.base = base;
    return g;
  }, [count]);
  useEffect(() => () => geom.dispose(), [geom]);
  const L = useRef(0);
  useFrame((s) => {
    L.current = THREE.MathUtils.lerp(L.current, levelRef.current ?? 0, 0.2);
    const base = geom.userData.base as Float32Array;
    const a = geom.getAttribute("position") as THREE.BufferAttribute;
    const t = s.clock.elapsedTime;
    for (let i = 0; i < count; i++) {
      const k = 1 + L.current * (0.5 + 0.5 * Math.sin(i * 12.9 + t * 4));
      a.setXYZ(i, base[i * 3] * k, base[i * 3 + 1] * k, base[i * 3 + 2] * k);
    }
    a.needsUpdate = true;
  });
  return (
    <points geometry={geom}>
      <pointsMaterial color="#9FF0FF" size={0.03} sizeAttenuation transparent opacity={0.55} depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  );
}

export default function VoiceScene({ quality, paused, levelRef, spectrumRef, envelopeRef, state, tone }: Props) {
  return (
    <NexusCanvas quality={quality} paused={paused} camera={[0, 0.85, 7.6]} fov={38} fog={null} shadows={quality === "high"} rim="#38D9F5" fill="#438BFF">
      <Aim />
      <spotLight position={[0, 4.5, 2.5]} angle={0.5} penumbra={0.8} intensity={30} color="#E8F6FF" castShadow={quality === "high"} shadow-mapSize-width={1024} shadow-mapSize-height={1024} />
      <Dust count={quality === "high" ? 260 : 120} radius={9} size={0.025} />
      <Floor />
      <Mic levelRef={levelRef} state={state} tone={tone} />
      <SpectrumHalo spectrumRef={spectrumRef} state={state} />
      <Rings levelRef={levelRef} envelopeRef={envelopeRef} state={state} />
      <Aura levelRef={levelRef} count={quality === "high" ? 420 : 200} />
    </NexusCanvas>
  );
}
