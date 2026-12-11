"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { NODES, type NexusNode } from "@/data/navigation";
import { useNavigating } from "../engine/navigating";
import { buildNeuralGraph, CUES, HOLD_AT, INTRO_SPEED, fitDistance, introDistance, introShift, PALETTE, SIZES, SKIP_TO, TIMELINE, type Axon, type NeuralGraph } from "./graph";

export interface NeuralSceneProps {
  quality: "high" | "low";
  hovered: string | null;
  onHover: (key: string | null) => void;
  onSelect: (node: NexusNode) => void;
  onStage: (stage: number) => void;
  /** Fired from the render clock for every cue on the sheet (sound, captions, identity beats). */
  onCue: (name: string, i?: number) => void;
  /** While true, the story holds on the first point of light (waiting for the sound choice). */
  holdRef: React.RefObject<boolean>;
  onPulse?: () => void;
  scrollRef: React.RefObject<number>;
  skipRef: React.RefObject<boolean>;
  startAt: number;
  /** Holds the timeline at a fixed moment (used for documentation screenshots). */
  freezeAt?: number | null;
  paused: boolean;
  labelRefs: React.RefObject<(HTMLElement | null)[]>;
  /**
   * Where the network lives on screen once formed: `zone` is the fraction of the width it gets,
   * `center` the horizontal position of its centre (0.5 = centred), `textEdge` the right edge of the
   * headline column (labels left of it fade so text and labels never collide).
   */
  frame: { zone: number; center: number; textEdge: number };
}

const STAGES = [TIMELINE.seed, TIMELINE.particles, TIMELINE.connect, TIMELINE.expand, TIMELINE.clusters, TIMELINE.identity, TIMELINE.settled];

/** Uniforms shared by every material, so one write per frame drives the whole network. */
function useShared() {
  const { gl } = useThree();
  return useMemo(() => ({
    uTime: { value: 0 },
    uPixel: { value: Math.min(gl.getPixelRatio(), 2) },
    uPointer: { value: new THREE.Vector3(999, 999, 999) },
    uPointerOn: { value: 0 },
    uWave: { value: new THREE.Vector4(0, 0, 0, -99) },
    uWaveGain: { value: 1 },
    uHover: { value: -1 },
  }), [gl]);
}
type Shared = ReturnType<typeof useShared>;
/**
 * Each material gets its own uniforms; every frame the shared values are copied in.
 * (Relying on shared uniform object references proved unreliable once materials are created declaratively.)
 */
function useSynced(shared: Shared, extra?: Record<string, { value: unknown }>) {
  const mat = useRef<THREE.ShaderMaterial>(null);
  const uniforms = useMemo(() => ({
    uTime: { value: 0 }, uPixel: { value: shared.uPixel.value }, uPointer: { value: new THREE.Vector3(999, 999, 999) },
    uPointerOn: { value: 0 }, uWave: { value: new THREE.Vector4(0, 0, 0, -99) }, uWaveGain: { value: 1 }, uHover: { value: -1 }, ...extra,
  }), []); // eslint-disable-line react-hooks/exhaustive-deps
  useFrame(() => {
    const u = mat.current?.uniforms;
    if (!u) return;
    u.uTime.value = shared.uTime.value;
    u.uPixel.value = shared.uPixel.value;
    (u.uPointer.value as THREE.Vector3).copy(shared.uPointer.value);
    u.uPointerOn.value = shared.uPointerOn.value;
    (u.uWave.value as THREE.Vector4).copy(shared.uWave.value);
    u.uWaveGain.value = shared.uWaveGain.value;
    u.uHover.value = shared.uHover.value;
  });
  return { mat, uniforms };
}

const COMMON = /* glsl */ `
  uniform float uTime; uniform float uPixel; uniform vec3 uPointer; uniform float uPointerOn; uniform vec4 uWave; uniform float uWaveGain; uniform float uHover;
  float waveAt(vec3 p){ float wt = uTime - uWave.w; if (wt < 0.0 || wt > 5.0) return 0.0; float wd = length(p - uWave.xyz); float x = (wd - wt * 7.5) * 1.1; return uWaveGain * exp(-x * x) * exp(-wt * 0.55); }
`;

/* ------------------------------------------------------------------ */
/* Nodes                                                               */
const nodeVert = /* glsl */ `${COMMON}
  attribute float aBirth; attribute float aSize; attribute float aCluster; attribute float aRand; attribute vec3 aColor;
  varying vec3 vColor; varying float vAlpha;
  void main(){
    float age = uTime - aBirth;
    float on = smoothstep(0.0, 0.45, age);
    float flash = age > 0.0 ? exp(-age * 2.6) : 0.0;
    vec3 p = position + 0.045 * vec3(sin(uTime * 0.7 + aRand * 31.0), cos(uTime * 0.6 + aRand * 17.0), sin(uTime * 0.5 + aRand * 11.0));
    vec3 dp = p - uPointer; float pd = length(dp);
    float near = (1.0 - smoothstep(0.0, 2.8, pd)) * uPointerOn;
    p += (dp / max(pd, 0.001)) * near * 0.16;
    float wave = waveAt(p);
    float hov = (uHover >= 0.0 && abs(aCluster - uHover) < 0.5) ? 1.0 : 0.0;
    float twinkle = 0.78 + 0.22 * sin(uTime * (0.8 + aRand * 2.2) + aRand * 50.0);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float s = aSize * (1.0 + flash * 2.0 + near * 0.8 + wave * 1.4 + hov * 0.45) * on;
    gl_PointSize = min(s * uPixel * 92.0 / -mv.z, 96.0);
    vColor = mix(aColor, vec3(1.0), clamp(flash * 0.7 + wave * 0.55 + near * 0.3, 0.0, 1.0));
    vAlpha = on * twinkle * (0.6 + hov * 0.35 + near * 0.35 + wave) * (1.0 - smoothstep(14.0, 48.0, -mv.z));
    if (uHover >= 0.0 && hov < 0.5) vAlpha *= 0.42;
  }`;
const dotFrag = /* glsl */ `
  varying vec3 vColor; varying float vAlpha;
  void main(){
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float core = (1.0 - smoothstep(0.0, 0.42, d));
    float glow = exp(-d * d * 5.0) * 0.55;
    float a = (core + glow) * vAlpha;
    if (a < 0.004) discard;
    gl_FragColor = vec4(vColor * (core * 1.1 + glow), a);
  }`;

function Nodes({ g, shared }: { g: NeuralGraph; shared: Shared }) {
  const { mat, uniforms } = useSynced(shared);
  const geom = useMemo(() => {
    const b = new THREE.BufferGeometry();
    b.setAttribute("position", new THREE.BufferAttribute(g.pos, 3));
    b.setAttribute("aBirth", new THREE.BufferAttribute(g.birth, 1));
    b.setAttribute("aSize", new THREE.BufferAttribute(g.size, 1));
    b.setAttribute("aCluster", new THREE.BufferAttribute(g.cluster, 1));
    b.setAttribute("aRand", new THREE.BufferAttribute(g.rand, 1));
    b.setAttribute("aColor", new THREE.BufferAttribute(g.color, 3));
    return b;
  }, [g]);
  useEffect(() => () => geom.dispose(), [geom]);
  return (
    <points geometry={geom} frustumCulled={false}>
      <shaderMaterial ref={mat} vertexShader={nodeVert} fragmentShader={dotFrag} uniforms={uniforms} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  );
}

/* ------------------------------------------------------------------ */
/* Connections: each segment draws itself from parent to child          */
const edgeVert = /* glsl */ `${COMMON}
  attribute float aBirth; attribute float aDur; attribute float aEnd; attribute float aCluster; attribute vec3 aColor;
  varying float vEnd; varying float vProg; varying vec3 vColor; varying float vAlpha;
  void main(){
    vEnd = aEnd;
    vProg = clamp((uTime - aBirth) / aDur, 0.0, 1.0);
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    float near = (1.0 - smoothstep(0.0, 3.0, length(position - uPointer))) * uPointerOn;
    float hov = (uHover >= 0.0 && abs(aCluster - uHover) < 0.5) ? 1.0 : 0.0;
    vColor = aColor;
    vAlpha = (0.12 + near * 0.35 + waveAt(position) * 0.9 + hov * 0.25) * (1.0 - smoothstep(12.0, 48.0, -mv.z));
    if (uHover >= 0.0 && hov < 0.5) vAlpha *= 0.45;
  }`;
const edgeFrag = /* glsl */ `
  varying float vEnd; varying float vProg; varying vec3 vColor; varying float vAlpha;
  void main(){
    if (vProg <= 0.0 || vEnd > vProg) discard;
    float growing = 1.0 - step(0.999, vProg);
    float tip = smoothstep(vProg - 0.35, vProg, vEnd) * growing;
    gl_FragColor = vec4(mix(vColor, vec3(1.0), tip * 0.6), vAlpha + tip * 0.75);
  }`;

function Edges({ g, shared }: { g: NeuralGraph; shared: Shared }) {
  const { mat, uniforms } = useSynced(shared);
  const geom = useMemo(() => {
    const n = g.edges.length / 2;
    const pos = new Float32Array(n * 6), birth = new Float32Array(n * 2), dur = new Float32Array(n * 2), end = new Float32Array(n * 2), cl = new Float32Array(n * 2), col = new Float32Array(n * 6);
    for (let e = 0; e < n; e++) {
      const a = g.edges[e * 2], b = g.edges[e * 2 + 1];
      pos.set([g.pos[a * 3], g.pos[a * 3 + 1], g.pos[a * 3 + 2], g.pos[b * 3], g.pos[b * 3 + 1], g.pos[b * 3 + 2]], e * 6);
      birth[e * 2] = birth[e * 2 + 1] = g.edgeBirth[e];
      dur[e * 2] = dur[e * 2 + 1] = g.edgeDur[e];
      end[e * 2] = 0; end[e * 2 + 1] = 1;
      cl[e * 2] = cl[e * 2 + 1] = g.cluster[b];
      col.set([g.color[a * 3], g.color[a * 3 + 1], g.color[a * 3 + 2], g.color[b * 3], g.color[b * 3 + 1], g.color[b * 3 + 2]], e * 6);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("aBirth", new THREE.BufferAttribute(birth, 1));
    geo.setAttribute("aDur", new THREE.BufferAttribute(dur, 1));
    geo.setAttribute("aEnd", new THREE.BufferAttribute(end, 1));
    geo.setAttribute("aCluster", new THREE.BufferAttribute(cl, 1));
    geo.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
    return geo;
  }, [g]);
  useEffect(() => () => geom.dispose(), [geom]);
  return (
    <lineSegments geometry={geom} frustumCulled={false}>
      <shaderMaterial ref={mat} vertexShader={edgeVert} fragmentShader={edgeFrag} uniforms={uniforms} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
    </lineSegments>
  );
}

/* ------------------------------------------------------------------ */
/* Axons: fine filaments between clusters, with a soft glow sleeve       */
const axonVert = /* glsl */ `${COMMON}
  varying float vU; varying float vFacing; varying float vDepth;
  void main(){
    vU = uv.x;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vFacing = abs(dot(normalize(normalMatrix * normal), normalize(-mv.xyz)));
    vDepth = -mv.z;
    gl_Position = projectionMatrix * mv;
  }`;
const axonFrag = /* glsl */ `
  uniform float uTime; uniform float uBirth; uniform float uDur; uniform vec3 uFrom; uniform vec3 uTo; uniform float uGlow; uniform float uLit;
  varying float vU; varying float vFacing; varying float vDepth;
  void main(){
    float prog = clamp((uTime - uBirth) / uDur, 0.0, 1.0);
    if (vU > prog) discard;
    float tip = smoothstep(prog - 0.12, prog, vU) * (1.0 - step(0.999, prog));
    float flow = pow(0.5 + 0.5 * sin(vU * 46.0 - uTime * 5.0), 10.0) * 0.5;
    vec3 c = mix(uFrom, uTo, vU);
    float body = uGlow > 0.5 ? pow(vFacing, 2.0) * 0.045 : (0.17 + flow * 0.8) * (0.55 + 0.45 * vFacing);
    float a = (body + tip * (uGlow > 0.5 ? 0.0 : 0.9)) * (1.0 + uLit * 1.2) * (1.0 - smoothstep(12.0, 50.0, vDepth));
    gl_FragColor = vec4(mix(c, vec3(1.0), tip * 0.7), a);
  }`;

function AxonMesh({ a, shared, hoveredCluster }: { a: Axon; shared: Shared; hoveredCluster: number }) {
  const curve = useMemo(() => new THREE.QuadraticBezierCurve3(new THREE.Vector3(...a.p0), new THREE.Vector3(...a.p1), new THREE.Vector3(...a.p2)), [a]);
  const thin = useMemo(() => new THREE.TubeGeometry(curve, 72, 0.018 * a.width, 5, false), [curve, a.width]);
  const wide = useMemo(() => new THREE.TubeGeometry(curve, 48, 0.14 * a.width, 8, false), [curve, a.width]);
  useEffect(() => () => { thin.dispose(); wide.dispose(); }, [thin, wide]);
  const col = (k: number) => (k === 0 ? new THREE.Color(...PALETTE.cyan) : new THREE.Color(NODES[k - 1].color).lerp(new THREE.Color(...PALETTE.ice), 0.2));
  const uThin = useMemo(() => ({ uTime: { value: 0 }, uBirth: { value: a.birth }, uDur: { value: a.dur }, uFrom: { value: col(a.from) }, uTo: { value: col(a.to) }, uGlow: { value: 0 }, uLit: { value: 0 } }), [a]);  
  const uWide = useMemo(() => ({ ...uThin, uTime: { value: 0 }, uGlow: { value: 1 }, uLit: { value: 0 } }), [uThin]);
  const thinMat = useRef<THREE.ShaderMaterial>(null);
  const wideMat = useRef<THREE.ShaderMaterial>(null);
  const litNow = useRef(0);
  const lit = hoveredCluster > 0 && (a.from === hoveredCluster || a.to === hoveredCluster) ? 1 : 0;
  useFrame((_, dt) => {
    litNow.current = THREE.MathUtils.damp(litNow.current, lit, 6, dt);
    for (const m of [thinMat.current, wideMat.current]) {
      if (!m) continue;
      m.uniforms.uTime.value = shared.uTime.value;
      m.uniforms.uLit.value = litNow.current;
    }
  });
  return (
    <>
      <mesh geometry={wide} frustumCulled={false}><shaderMaterial ref={wideMat} vertexShader={axonVert} fragmentShader={axonFrag} uniforms={uWide} transparent depthWrite={false} blending={THREE.AdditiveBlending} /></mesh>
      <mesh geometry={thin} frustumCulled={false}><shaderMaterial ref={thinMat} vertexShader={axonVert} fragmentShader={axonFrag} uniforms={uThin} transparent depthWrite={false} blending={THREE.AdditiveBlending} /></mesh>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Energy pulses travelling along connections and axons                 */
const pulseVert = /* glsl */ `${COMMON}
  attribute vec3 aP1; attribute vec3 aP2; attribute float aStart; attribute float aSpeed; attribute float aOffset; attribute vec3 aColor; attribute float aSize; attribute float aLag; attribute float aFade;
  varying vec3 vColor; varying float vAlpha;
  void main(){
    float ph = fract(uTime * aSpeed + aOffset - aLag);
    float u = 1.0 - ph;
    vec3 p = u * u * position + 2.0 * u * ph * aP1 + ph * ph * aP2;
    float on = smoothstep(aStart, aStart + 0.5, uTime);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = min(aSize * uPixel * 46.0 / -mv.z, 44.0) * on;
    vColor = aColor;
    vAlpha = on * aFade * sin(ph * 3.14159) * (1.0 - smoothstep(12.0, 48.0, -mv.z));
  }`;

const TRAIL = 4;

function Pulses({ g, shared, count }: { g: NeuralGraph; shared: Shared; count: number }) {
  const { mat, uniforms } = useSynced(shared);
  const geom = useMemo(() => {
    let seed = 99;
    const r = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    const axonPulses = g.axons.length * 6;
    const base = count + axonPulses;
    const n = base * TRAIL;
    const p0 = new Float32Array(n * 3), p1 = new Float32Array(n * 3), p2 = new Float32Array(n * 3), start = new Float32Array(n), speed = new Float32Array(n), off = new Float32Array(n), col = new Float32Array(n * 3), size = new Float32Array(n);
    const nEdges = g.edges.length / 2;
    for (let i = 0; i < count; i++) {
      const e = Math.floor(r() * nEdges);
      const [a, b] = r() < 0.5 ? [g.edges[e * 2], g.edges[e * 2 + 1]] : [g.edges[e * 2 + 1], g.edges[e * 2]];
      const A = [g.pos[a * 3], g.pos[a * 3 + 1], g.pos[a * 3 + 2]], B = [g.pos[b * 3], g.pos[b * 3 + 1], g.pos[b * 3 + 2]];
      p0.set(A, i * 3); p2.set(B, i * 3); p1.set([(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2], i * 3);
      start[i] = g.edgeBirth[e] + g.edgeDur[e]; speed[i] = 0.5 + r() * 0.9; off[i] = r();
      const warm = r() < 0.12;
      col.set(warm ? PALETTE.solar : [0.85, 0.97, 1], i * 3); size[i] = warm ? 1.1 : 0.8 + r() * 0.5;
    }
    g.axons.forEach((ax, k) => {
      for (let j = 0; j < 6; j++) {
        const i = count + k * 6 + j;
        const fwd = j % 2 === 0;
        const P0 = fwd ? ax.p0 : ax.p2, P2 = fwd ? ax.p2 : ax.p0;
        p0.set(P0, i * 3); p1.set(ax.p1, i * 3); p2.set(P2, i * 3);
        start[i] = ax.birth + ax.dur; speed[i] = 0.16 + r() * 0.14; off[i] = j / 6 + r() * 0.1;
        col.set(j % 3 === 0 ? PALETTE.solar : PALETTE.ice, i * 3); size[i] = 1.5 * ax.width;
      }
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(p0, 3));
    geo.setAttribute("aP1", new THREE.BufferAttribute(p1, 3));
    geo.setAttribute("aP2", new THREE.BufferAttribute(p2, 3));
    geo.setAttribute("aStart", new THREE.BufferAttribute(start, 1));
    geo.setAttribute("aSpeed", new THREE.BufferAttribute(speed, 1));
    geo.setAttribute("aOffset", new THREE.BufferAttribute(off, 1));
    geo.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
    geo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
    // Comet trails: each pulse is followed by fading copies slightly behind it on the same path
    const lag = new Float32Array(n), fade = new Float32Array(n);
    for (let i = 0; i < base; i++) {
      const axon = i >= count;
      for (let k = 1; k < TRAIL; k++) {
        const j = k * base + i;
        p0.copyWithin(j * 3, i * 3, i * 3 + 3); p1.copyWithin(j * 3, i * 3, i * 3 + 3); p2.copyWithin(j * 3, i * 3, i * 3 + 3);
        col.copyWithin(j * 3, i * 3, i * 3 + 3);
        start[j] = start[i]; speed[j] = speed[i]; off[j] = off[i]; size[j] = size[i] * (1 - k * 0.2);
        lag[j] = k * (axon ? 0.007 : 0.045); fade[j] = Math.pow(0.55, k);
      }
      fade[i] = 1;
    }
    geo.setAttribute("aLag", new THREE.BufferAttribute(lag, 1));
    geo.setAttribute("aFade", new THREE.BufferAttribute(fade, 1));
    return geo;
  }, [g, count]);
  useEffect(() => () => geom.dispose(), [geom]);
  return (
    <points geometry={geom} frustumCulled={false}>
      <shaderMaterial ref={mat} vertexShader={pulseVert} fragmentShader={dotFrag} uniforms={uniforms} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  );
}

/* ------------------------------------------------------------------ */
/* Depth: foreground and background particles                          */
const dustVert = /* glsl */ `${COMMON}
  attribute float aRand; varying vec3 vColor; varying float vAlpha;
  void main(){
    vec3 p = position + vec3(sin(uTime * 0.05 + aRand * 40.0) * 0.8, cos(uTime * 0.04 + aRand * 20.0) * 0.6, 0.0);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float z = -mv.z;
    gl_PointSize = clamp((0.5 + aRand * 1.2) * uPixel * 30.0 / max(z, 0.5), 0.0, 46.0);
    vColor = mix(vec3(0.22, 0.85, 0.96), vec3(0.54, 0.36, 1.0), step(0.6, aRand));
    float bokeh = (1.0 - smoothstep(1.0, 4.0, z)); // very close: big, soft, faint
    vAlpha = smoothstep(0.8, 3.6, uTime) * (0.16 + 0.22 * aRand) * (1.0 - bokeh * 0.75) * (1.0 - smoothstep(20.0, 70.0, z));
  }`;
const softFrag = /* glsl */ `
  varying vec3 vColor; varying float vAlpha;
  void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; float a = exp(-d * d * 4.0) * vAlpha; if (a < 0.003) discard; gl_FragColor = vec4(vColor, a); }`;

function Dust({ count, shared }: { count: number; shared: Shared }) {
  const { mat, uniforms } = useSynced(shared);
  const geom = useMemo(() => {
    let seed = 5;
    const r = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    const pos = new Float32Array(count * 3), rand = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const fg = i % 7 === 0; // a foreground layer between the camera and the network
      pos.set(fg ? [(r() - 0.5) * 30, (r() - 0.5) * 18, 6 + r() * 12] : [(r() - 0.5) * 64, (r() - 0.5) * 36, -26 + r() * 30], i * 3);
      rand[i] = r();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aRand", new THREE.BufferAttribute(rand, 1));
    return g;
  }, [count]);
  useEffect(() => () => geom.dispose(), [geom]);
  return (
    <points geometry={geom} frustumCulled={false}>
      <shaderMaterial ref={mat} vertexShader={dustVert} fragmentShader={softFrag} uniforms={uniforms} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  );
}

/* ------------------------------------------------------------------ */
/* Light: core glow, volumetric haze and soft light shafts (billboards) */
const billboardVert = /* glsl */ `
  uniform float uScale; varying vec2 vUv;
  void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); mv.xy += position.xy * uScale; gl_Position = projectionMatrix * mv; }`;
const NOISE = /* glsl */ `
  float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++){ v += a * n2(p); p *= 2.03; a *= 0.5; } return v; }`;
const glowFrag = /* glsl */ `
  uniform vec3 uColor; uniform float uIntensity; uniform float uTime; varying vec2 vUv;
  void main(){ float d = length(vUv - 0.5) * 2.0; float a = (exp(-d * d * 9.0) + exp(-d * 3.2) * 0.35) * uIntensity * (0.92 + 0.08 * sin(uTime * 2.1)); if (a < 0.002) discard; gl_FragColor = vec4(uColor, a); }`;
const hazeFrag = /* glsl */ `${NOISE}
  uniform vec3 uColor; uniform float uIntensity; uniform float uTime; varying vec2 vUv;
  void main(){ vec2 p = vUv - 0.5; float d = length(p) * 2.0;
    float n = fbm(p * 3.2 + vec2(uTime * 0.02, -uTime * 0.015));
    float a = (1.0 - smoothstep(0.0, 1.0, d)) * (0.35 + n * 0.9) * uIntensity; gl_FragColor = vec4(uColor, a); }`;
const raysFrag = /* glsl */ `${NOISE}
  uniform vec3 uColor; uniform float uIntensity; uniform float uTime; varying vec2 vUv;
  void main(){ vec2 p = vUv - 0.5; float d = length(p) * 2.0; float ang = atan(p.y, p.x);
    float rays = pow(fbm(vec2(ang * 3.5, uTime * 0.08)), 2.4) * 2.2;
    float a = rays * exp(-d * 2.4) * smoothstep(0.05, 0.22, d) * uIntensity; gl_FragColor = vec4(uColor, a); }`;

/** The NEXUS core: the seed particle grows into a nucleus of swirling energy (not a planet). */
const nucleusVert = /* glsl */ `${COMMON}
  attribute float aRand; uniform float uGrow; varying vec3 vColor; varying float vAlpha;
  void main(){
    vec3 n = normalize(position);
    float a = uTime * (0.25 + aRand * 0.35);
    mat2 rot = mat2(cos(a), -sin(a), sin(a), cos(a));
    n.xz = rot * n.xz;
    float r = (0.22 + aRand * 0.38 + 0.05 * sin(uTime * 2.0 + aRand * 30.0)) * uGrow;
    vec4 mv = modelViewMatrix * vec4(n * r, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = min((0.6 + aRand) * uPixel * 18.0 / -mv.z, 30.0) * uGrow;
    vColor = mix(vec3(1.0, 0.93, 0.84), vec3(1.0, 0.57, 0.3), step(0.82, aRand));
    vColor = mix(vColor, vec3(0.62, 0.94, 1.0), step(aRand, 0.3));
    vAlpha = uGrow * 0.75;
  }`;

function Core({ shared, count, timeRef }: { shared: Shared; count: number; timeRef: React.RefObject<number> }) {
  const geom = useMemo(() => {
    let seed = 3;
    const r = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    const pos = new Float32Array(count * 3), rand = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const u = r() * 2 - 1, t = r() * Math.PI * 2, s = Math.sqrt(1 - u * u);
      pos.set([s * Math.cos(t), u, s * Math.sin(t)], i * 3); rand[i] = r();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aRand", new THREE.BufferAttribute(rand, 1));
    return g;
  }, [count]);
  useEffect(() => () => geom.dispose(), [geom]);
  const grow = useMemo(() => ({ uGrow: { value: 0 } }), []);
  const { mat, uniforms: u } = useSynced(shared, grow);
  useFrame(() => {
    if (mat.current) mat.current.uniforms.uGrow.value = THREE.MathUtils.smoothstep(timeRef.current ?? 0, TIMELINE.axons - 0.4, TIMELINE.clusters + 1.6);
  });
  return (
    <group>
      <points geometry={geom} frustumCulled={false}>
        <shaderMaterial ref={mat} vertexShader={nucleusVert} fragmentShader={dotFrag} uniforms={u} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </points>
      <CoreLights shared={shared} timeRef={timeRef} />
    </group>
  );
}

/** Light layers around the core; intensities follow the timeline every frame. */
function CoreLights({ shared, timeRef }: { shared: Shared; timeRef: React.RefObject<number> }) {
  const glow = useRef<THREE.Mesh>(null);
  const halo = useRef<THREE.Mesh>(null);
  const rays = useRef<THREE.Mesh>(null);
  const hazeA = useRef<THREE.Mesh>(null);
  const hazeB = useRef<THREE.Mesh>(null);
  const set = (m: THREE.Mesh | null, scale: number, intensity: number) => {
    if (!m) return;
    const mat = m.material as THREE.ShaderMaterial;
    mat.uniforms.uScale.value = scale; mat.uniforms.uIntensity.value = intensity; mat.uniforms.uTime.value = shared.uTime.value;
  };
  useFrame(() => {
    const t = timeRef.current ?? 0;
    const grow = THREE.MathUtils.smoothstep(t, TIMELINE.axons - 0.4, TIMELINE.clusters + 1.6);
    const seed = THREE.MathUtils.smoothstep(t, 0, 0.6);
    const expand = THREE.MathUtils.smoothstep(t, TIMELINE.expand, TIMELINE.formed);
    const wa = t - shared.uWave.value.w;
    const bloom = wa >= 0 && wa < 2 ? Math.exp(-wa * 3) * shared.uWaveGain.value : 0;
    set(glow.current, (0.8 + grow * 1.9) * (1 + bloom * 0.35), seed * (0.8 + grow * 0.1) * (1 + bloom * 0.6));
    set(halo.current, 3 + grow * 6, 0.12 * seed + grow * 0.12);
    set(rays.current, 20, expand * 0.065);
    set(hazeA.current, 30, expand * 0.07);
    set(hazeB.current, 22, expand * 0.06);
  });
  const mk = (frag: string, color: string) => ({ frag, color });
  const layers: { ref: React.RefObject<THREE.Mesh | null>; frag: string; color: string; position: [number, number, number]; order: number }[] = [
    { ref: hazeA, ...mk(hazeFrag, "#5B3FD6"), position: [4, -2, -10], order: -3 },
    { ref: hazeB, ...mk(hazeFrag, "#1A7FA0"), position: [-7, 4, -7], order: -3 },
    { ref: rays, ...mk(raysFrag, "#9FE8FF"), position: [0, 0, -0.5], order: -2 },
    { ref: halo, ...mk(glowFrag, "#6A5BFF"), position: [0, 0, 0], order: -1 },
    { ref: glow, ...mk(glowFrag, "#FFF1E2"), position: [0, 0, 0], order: 2 },
  ];
  return (
    <>
      {layers.map((l, i) => (
        <mesh key={i} ref={l.ref} position={l.position} renderOrder={l.order} frustumCulled={false}>
          <planeGeometry args={[1, 1]} />
          <shaderMaterial
            vertexShader={billboardVert}
            fragmentShader={l.frag}
            uniforms={{ uTime: { value: 0 }, uColor: { value: new THREE.Color(l.color) }, uScale: { value: 0.001 }, uIntensity: { value: 0 } }}
            transparent depthWrite={false} depthTest={false} blending={THREE.AdditiveBlending}
          />
        </mesh>
      ))}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Scene 1: the first pulse expands outward from the single point of light */
const ringFrag = /* glsl */ `
  uniform float uR; uniform float uA; varying vec2 vUv;
  void main(){ float d = length(vUv - 0.5) * 2.0; float band = exp(-pow((d - uR) * 70.0, 2.0)) + 0.3 * exp(-pow((d - uR * 0.8) * 90.0, 2.0));
    gl_FragColor = vec4(vec3(0.62, 0.94, 1.0), band * uA); }`;
function PulseRing({ timeRef }: { timeRef: React.RefObject<number> }) {
  const mat = useMemo(() => new THREE.ShaderMaterial({ vertexShader: billboardVert, fragmentShader: ringFrag, uniforms: { uScale: { value: 7 }, uR: { value: 0 }, uA: { value: 0 } }, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending }), []);
  useEffect(() => () => mat.dispose(), [mat]);
  useFrame(() => {
    const t = timeRef.current ?? 0;
    // two pulses: the first signal, and an echo as the particles arrive
    const a = (t - TIMELINE.pulse) / 1.6, b = (t - 1.9) / 1.6;
    const k = a > 0 && a < 1 ? a : b > 0 && b < 1 ? b : -1;
    mat.uniforms.uR.value = k < 0 ? 0 : 0.05 + k * 0.9;
    mat.uniforms.uA.value = k < 0 ? 0 : Math.pow(1 - k, 1.5) * (a > 0 && a < 1 ? 0.75 : 0.35);
  });
  return <mesh material={mat} renderOrder={3} frustumCulled={false}><planeGeometry args={[1, 1]} /></mesh>;
}

/* ------------------------------------------------------------------ */
/* Soft coloured light inside each cluster                              */
function ClusterGlows({ g, shared, timeRef, hovered }: { g: NeuralGraph; shared: Shared; timeRef: React.RefObject<number>; hovered: string | null }) {
  const refs = useRef<(THREE.Mesh | null)[]>([]);
  const lit = useRef(NODES.map(() => 0));
  useFrame((_, dt) => {
    const t = timeRef.current ?? 0;
    NODES.forEach((n, i) => {
      const m = refs.current[i];
      if (!m) return;
      const ax = g.axons[i];
      const appear = THREE.MathUtils.smoothstep(t, ax.birth + ax.dur, ax.birth + ax.dur + 1.2);
      lit.current[i] = THREE.MathUtils.damp(lit.current[i], hovered === n.key ? 1 : 0, 5, dt);
      const u = (m.material as THREE.ShaderMaterial).uniforms;
      u.uTime.value = shared.uTime.value;
      u.uIntensity.value = appear * (0.085 + lit.current[i] * 0.12);
      u.uScale.value = 7.5 + lit.current[i] * 1.5;
    });
  });
  return (
    <>
      {NODES.map((n, i) => (
        <mesh key={n.key} ref={(el) => { refs.current[i] = el; }} position={g.hubs[i + 1]} renderOrder={-1} frustumCulled={false}>
          <planeGeometry args={[1, 1]} />
          <shaderMaterial vertexShader={billboardVert} fragmentShader={hazeFrag} uniforms={{ uTime: { value: 0 }, uColor: { value: new THREE.Color(n.color) }, uScale: { value: 0.001 }, uIntensity: { value: 0 } }} transparent depthWrite={false} depthTest={false} blending={THREE.AdditiveBlending} />
        </mesh>
      ))}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* The six clusters: hover, select and screen-space labels              */
function Hubs({ g, hovered, labelRefs, onHover, onSelect, timeRef, dragRef, textEdge }: { textEdge: number; g: NeuralGraph; hovered: string | null; labelRefs: NeuralSceneProps["labelRefs"]; onHover: NeuralSceneProps["onHover"]; onSelect: NeuralSceneProps["onSelect"]; timeRef: React.RefObject<number>; dragRef: React.RefObject<number> }) {
  const groups = useRef<(THREE.Group | null)[]>([]);
  const v = useMemo(() => new THREE.Vector3(), []);
  const core = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera, size }) => {
    const t = timeRef.current ?? 0;
    const cam = camera as THREE.PerspectiveCamera;
    const parent = groups.current[0]?.parent;
    if (parent) { parent.getWorldPosition(core); core.project(camera); }
    const cx = (core.x * 0.5 + 0.5) * size.width, cy = (-core.y * 0.5 + 0.5) * size.height;
    const appear = THREE.MathUtils.smoothstep(t, TIMELINE.identity + 0.4, TIMELINE.live);
    groups.current.forEach((grp, i) => {
      const el = labelRefs.current?.[i];
      if (!grp || !el) return;
      grp.getWorldPosition(v);
      const dist = v.distanceTo(camera.position);
      v.project(camera);
      let x = (v.x * 0.5 + 0.5) * size.width, y = (-v.y * 0.5 + 0.5) * size.height;
      // Place the label on the outer edge of its cluster (away from the core), so nodes never cover it
      const rPx = (2.4 / (dist * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)))) * (size.height / 2);
      const dx = x - cx, dy = y - cy, len = Math.hypot(dx, dy) || 1;
      const ox = x + (dx / len) * rPx, oy = y + (dy / len) * rPx * 0.8;
      // if the outer side falls into the headline column, label the inner side instead
      if (textEdge > 0 && ox / size.width < textEdge + 0.05) { x -= (dx / len) * rPx * 0.55; y -= (dy / len) * rPx * 0.45; } else { x = ox; y = oy; }
      x = Math.min(size.width - 70, Math.max(70, x)); y = Math.min(size.height - 24, Math.max(90, y));
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%)`;
      // labels that drift behind the headline column fade out
      const clear = textEdge > 0 ? THREE.MathUtils.smoothstep(x / size.width, textEdge - 0.02, textEdge + 0.05) : 1;
      el.style.opacity = v.z < 1 ? (appear * clear).toFixed(2) : "0";
    });
  });
  return (
    <>
      {NODES.map((n, i) => (
        <group key={n.key} position={g.hubs[i + 1]} ref={(el) => { groups.current[i] = el; }}>
          <mesh
            onPointerOver={(e) => { if ((timeRef.current ?? 0) < TIMELINE.identity) return; e.stopPropagation(); onHover(n.key); document.body.style.cursor = "pointer"; }}
            onPointerOut={() => { onHover(null); document.body.style.cursor = ""; }}
            onClick={(e) => { if ((dragRef.current ?? 0) > 6 || (timeRef.current ?? 0) < TIMELINE.identity) return; e.stopPropagation(); onSelect(n); }}
          >
            <sphereGeometry args={[hovered === n.key ? 2.4 : 2, 12, 12]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
          </mesh>
        </group>
      ))}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Timeline, camera, pointer and drag                                   */
function Director(props: NeuralSceneProps & { g: NeuralGraph; shared: Shared; timeRef: React.RefObject<number>; world: React.RefObject<THREE.Group | null>; dragRef: React.RefObject<number> }) {
  const { shared, timeRef, world, scrollRef, skipRef, onStage, hovered, dragRef, onPulse } = props;
  const { camera, gl, raycaster, pointer } = useThree();
  const stage = useRef(-1);
  const rot = useRef({ yaw: 0, pitch: 0, tYaw: 0, tPitch: 0, vYaw: 0 });
  const plane = useMemo(() => new THREE.Plane(), []);
  const hit = useMemo(() => new THREE.Vector3(), []);
  const camDir = useMemo(() => new THREE.Vector3(), []);
  const pointerInside = useRef(false);
  // cues before the start time are already in the past (e.g. returning to Home): never fire them
  const cueIdx = useRef(Math.max(0, CUES.findIndex((c) => c.t > props.startAt)) + (CUES.every((c) => c.t <= props.startAt) ? CUES.length : 0));

  useEffect(() => {
    const el = gl.domElement;
    let down: { x: number; y: number; yaw: number; pitch: number } | null = null;
    const onDown = (e: PointerEvent) => {
      dragRef.current = 0;
      if (e.pointerType !== "mouse") return; // touch keeps scrolling the page
      down = { x: e.clientX, y: e.clientY, yaw: rot.current.tYaw, pitch: rot.current.tPitch };
    };
    const onMove = (e: PointerEvent) => {
      pointerInside.current = true;
      if (!down) return;
      const dx = e.clientX - down.x, dy = e.clientY - down.y;
      dragRef.current = Math.hypot(dx, dy);
      rot.current.tYaw = down.yaw + dx * 0.005;
      rot.current.tPitch = THREE.MathUtils.clamp(down.pitch + dy * 0.003, -0.5, 0.5);
      el.style.cursor = "grabbing";
    };
    const onUp = () => { down = null; el.style.cursor = ""; };
    const onLeave = () => { pointerInside.current = false; };
    el.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    el.addEventListener("pointerleave", onLeave);
    el.style.touchAction = "pan-y";
    return () => { el.removeEventListener("pointerdown", onDown); window.removeEventListener("pointermove", onMove); window.removeEventListener("pointerup", onUp); el.removeEventListener("pointerleave", onLeave); };
  }, [gl, dragRef]);

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.25);
    const prev = timeRef.current ?? 0;
    let t = prev + dt * (prev < SKIP_TO ? INTRO_SPEED : 1); // the opening plays a little slower than real time
    if (props.holdRef.current && t > HOLD_AT && prev <= HOLD_AT) t = HOLD_AT;
    const skipped = skipRef.current && t < SKIP_TO;
    if (skipped) t = SKIP_TO;
    if (props.freezeAt != null) t = props.freezeAt;
    timeRef.current = t;
    shared.uTime.value = t;

    // Fire cues crossed this frame (a skip jumps past them silently)
    while (cueIdx.current < CUES.length && CUES[cueIdx.current].t <= t) {
      const c = CUES[cueIdx.current++];
      if (skipped || props.freezeAt != null) continue;
      props.onCue(c.name, c.i);
      if (c.name === "cluster" && c.i !== undefined) { const h = props.g.hubs[c.i + 1]; shared.uWave.value.set(h[0], h[1], h[2], t); shared.uWaveGain.value = 0.55; }
      if (c.name === "beat" && c.i === 5) { shared.uWave.value.set(0, 0, 0, t); shared.uWaveGain.value = 1; }
    }

    // Report story beats to the page (a handful of state updates in total)
    let s = 0;
    for (let i = 0; i < STAGES.length; i++) if (t >= STAGES[i]) s = i;
    if (s !== stage.current) { stage.current = s; onStage(s); }

    // Camera: intro dolly, then scroll pulls further back and lifts over the network
    const sc = scrollRef.current ?? 0;
    const aspect = state.size.width / Math.max(1, state.size.height);
    const fr = props.frame;
    const dist = introDistance(t, fitDistance(aspect, fr.zone)) + sc * 9;
    // Move the image (not the scene) so the network sits in its own zone beside the headline
    const cam = camera as THREE.PerspectiveCamera;
    const shift = introShift(t, fr.center - 0.5);
    const film = -shift * cam.getFilmWidth() * 2 * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * aspect;
    if (Math.abs(cam.filmOffset - film) > 1e-4) { cam.filmOffset = film; cam.updateProjectionMatrix(); }
    const settled = THREE.MathUtils.smoothstep(t, TIMELINE.identity, TIMELINE.live);
    const px = state.pointer.x * settled, py = state.pointer.y * settled;
    const target = new THREE.Vector3(px * 0.9, 0.6 * settled + sc * 7 + py * 0.6, dist);
    if (t < TIMELINE.live + 0.5) camera.position.copy(target);
    else camera.position.lerp(target, 1 - Math.exp(-dt * 3));
    camera.lookAt(0, sc * -0.8, 0);

    // World rotation: drag with inertia, gentle drift once settled
    const r = rot.current;
    if (settled > 0.99 && !hovered && (dragRef.current ?? 0) < 1) r.tYaw += dt * 0.025;
    r.yaw = THREE.MathUtils.damp(r.yaw, r.tYaw, 4, dt);
    r.pitch = THREE.MathUtils.damp(r.pitch, r.tPitch, 4, dt);
    // Cinematic swing: the network turns into view as the camera pulls back
    const sw = 1 - THREE.MathUtils.smootherstep(t, TIMELINE.expand - 0.4, TIMELINE.live + 0.3);
    if (world.current) world.current.rotation.set(r.pitch + sw * 0.3, r.yaw - sw * 0.95, sw * 0.08);

    // After the opening, a gentle heartbeat ripples through the network
    if (t > TIMELINE.settled && t - shared.uWave.value.w > 7.5) { shared.uWave.value.set(0, 0, 0, t); shared.uWaveGain.value = 0.5; }

    // Pointer in network space (plane through the core facing the camera)
    if (pointerInside.current && world.current) {
      raycaster.setFromCamera(pointer, camera);
      camera.getWorldDirection(camDir);
      plane.setFromNormalAndCoplanarPoint(camDir.negate(), new THREE.Vector3(0, 0, 0));
      if (raycaster.ray.intersectPlane(plane, hit)) {
        world.current.worldToLocal(hit);
        shared.uPointer.value.lerp(hit, 1 - Math.exp(-dt * 12));
      }
      shared.uPointerOn.value = THREE.MathUtils.damp(shared.uPointerOn.value, settled, 5, dt);
    } else shared.uPointerOn.value = THREE.MathUtils.damp(shared.uPointerOn.value, 0, 3, dt);

    shared.uHover.value = hovered ? NODES.findIndex((n) => n.key === hovered) + 1 : -1;
  });

  // A click on empty space sends a wave of energy through the network
  useEffect(() => {
    const el = gl.domElement;
    const onClick = () => {
      if ((dragRef.current ?? 0) > 6 || (timeRef.current ?? 0) < TIMELINE.identity) return;
      const p = shared.uPointer.value;
      shared.uWave.value.set(p.x, p.y, p.z, timeRef.current ?? 0);
      shared.uWaveGain.value = 1;
      onPulse?.();
    };
    el.addEventListener("click", onClick);
    return () => el.removeEventListener("click", onClick);
  }, [gl, shared, timeRef, dragRef, onPulse]);
  return null;
}

function Scene(props: NeuralSceneProps) {
  const { quality, startAt } = props;
  const g = useMemo(() => buildNeuralGraph(quality === "high" ? SIZES.high : SIZES.low), [quality]);
  const shared = useShared();
  const timeRef = useRef(startAt);
  const dragRef = useRef(0);
  const world = useRef<THREE.Group>(null);
  const hoveredCluster = props.hovered ? NODES.findIndex((n) => n.key === props.hovered) + 1 : 0;
  return (
    <>
      <Director {...props} g={g} shared={shared} timeRef={timeRef} world={world} dragRef={dragRef} />
      <Dust count={quality === "high" ? 2400 : 900} shared={shared} />
      <group ref={world}>
        <Core shared={shared} count={quality === "high" ? 520 : 260} timeRef={timeRef} />
        <PulseRing timeRef={timeRef} />
        <Edges g={g} shared={shared} />
        {g.axons.map((a, i) => <AxonMesh key={i} a={a} shared={shared} hoveredCluster={hoveredCluster} />)}
        <Nodes g={g} shared={shared} />
        <Pulses g={g} shared={shared} count={quality === "high" ? 260 : 110} />
        <ClusterGlows g={g} shared={shared} timeRef={timeRef} hovered={props.hovered} />
        <Hubs g={g} textEdge={props.frame.textEdge} hovered={props.hovered} labelRefs={props.labelRefs} onHover={props.onHover} onSelect={props.onSelect} timeRef={timeRef} dragRef={dragRef} />
      </group>
    </>
  );
}

export default function NeuralScene(props: NeuralSceneProps) {
  const navigating = useNavigating();
  return (
    <Canvas
      dpr={props.quality === "high" ? [1, 1.75] : [1, 1.25]}
      camera={{ position: [0, 0, 2.4], fov: 50, near: 0.05, far: 120 }}
      gl={{ antialias: props.quality === "high", alpha: true, powerPreference: "high-performance" }}
      frameloop={props.paused || navigating ? "never" : "always"}
      onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
      aria-hidden
    >
      <Scene {...props} />
    </Canvas>
  );
}
