/**
 * Deterministic generator for the homepage's living neural network.
 *
 * One central cluster (the NEXUS core) and six satellite clusters (the six
 * nodes of InteractUp). Each cluster grows like a dendrite: new nodes branch
 * off recent tips, so the structure is organic rather than a random cloud.
 * Every node and connection carries a birth time, which drives the opening
 * animation in both the WebGL scene and the lightweight 2D canvas.
 */
import { NODES } from "@/data/navigation";

/**
 * Timeline of the opening, in seconds (~12 s). Shared by the 3D scene, the 2D canvas and the hero.
 *   Scene 1  0–2    the first signal: darkness, one cyan point, a pulse expands outward
 *   Scene 2  2–5    the network awakens: particles emerge, connect, light travels, depth appears
 *   Scene 3  5–8    the network forms: six clusters in sequence, the NEXUS core, the camera pulls back
 *   Scene 4  9–17   identity: INTERACTUP → NEXUS — THE LIVING NETWORK → the headline, line by line → the line
 */
export const TIMELINE = {
  seed: 0, //        one luminous point
  pulse: 0.7, //     the first pulse expands outward
  particles: 2.0, // surrounding particles emerge
  connect: 2.8, //   connections form; light travels
  expand: 3.6, //    the core network branches outward
  axons: 5.0, //     filaments reach out, one cluster after another
  clusters: 5.4,
  formed: 8.0, //    every cluster has formed
  identity: 9.4, //  INTERACTUP appears; the camera moves aside for the words
  live: 10.8, //      network fully interactive, labels shown
  settled: 16.8, //  the whole opening is complete (identity lines are given time to be read)
} as const;

/** Seconds between successive clusters appearing. */
export const CLUSTER_STEP = 0.36;
/** Skip jumps straight to the finished homepage. */
export const SKIP_TO = TIMELINE.settled;
/** While waiting for the visitor's sound choice the story holds on the single point of light. */
/** The opening's story clock runs at this speed (0.85 → about 20 s, unhurried, every narrated line read in full). */
export const INTRO_SPEED = 0.85;
export const HOLD_AT = 0.55;

export interface Cue { t: number; name: "bed" | "pulse" | "sparkle" | "connect" | "swell" | "cluster" | "cap" | "beat" | "done"; i?: number }
/**
 * The cue sheet: every visual beat that has a sound or a text event. Renderers fire these from the
 * same clock that draws the network, so sound, words and picture stay in sync even on slow devices.
 * beat i: 1 INTERACTUP · 2 NEXUS — THE LIVING NETWORK · 3–5 headline lines · 6–8 "Discover · Connect · Create" · 9 actions
 */
export const CUES: Cue[] = ([
  { t: 0.6, name: "bed" },
  { t: TIMELINE.pulse, name: "pulse" },
  { t: 0.9, name: "cap", i: 0 },
  { t: 2.0, name: "sparkle" }, { t: 2.45, name: "sparkle" },
  { t: 2.85, name: "connect" },
  { t: 2.9, name: "cap", i: 1 },
  { t: 3.45, name: "connect" },
  { t: 3.9, name: "swell" },
  { t: 5.5, name: "cap", i: 2 },
  ...Array.from({ length: 6 }, (_, i) => ({ t: TIMELINE.axons + i * CLUSTER_STEP + 0.7, name: "cluster" as const, i })),
  { t: 7.35, name: "cap", i: 3 },
  { t: 9.3, name: "cap", i: -1 },
  // identity reveal — each line has time to be read (and its own sound)
  { t: 9.4, name: "beat", i: 1 },   // INTERACTUP
  { t: 10.2, name: "beat", i: 2 },   // NEXUS — THE LIVING NETWORK
  { t: 11.1, name: "beat", i: 3 },   // THE FUTURE
  { t: 11.95, name: "beat", i: 4 }, // IS NOT BUILT
  { t: 12.9, name: "beat", i: 5 },  // ALONE.
  { t: 14.1, name: "beat", i: 6 },  // Discover people.
  { t: 14.8, name: "beat", i: 7 },  // Connect ideas.
  { t: 15.5, name: "beat", i: 8 },  // Create impact.
  { t: 16.3, name: "beat", i: 9 },  // description + actions
  { t: TIMELINE.settled, name: "done" },
] as Cue[]).sort((a, b) => a.t - b.t);

export type Vec3 = [number, number, number];

export interface Axon {
  p0: Vec3; p1: Vec3; p2: Vec3; // quadratic bezier
  birth: number; dur: number;
  from: number; to: number; // cluster indices (0 = core)
  width: number;
}

export interface NeuralGraph {
  count: number;
  pos: Float32Array; //      xyz
  birth: Float32Array;
  size: Float32Array;
  cluster: Float32Array; //  0 = core, 1..6 = satellites
  color: Float32Array; //    rgb 0–1
  rand: Float32Array;
  edges: number[]; //        flat pairs [parent, child, ...]
  edgeBirth: number[];
  edgeDur: number[];
  axons: Axon[];
  hubs: Vec3[]; //           index 0 = core, 1..6 = satellites (same order as NODES)
}

export interface GraphSize { core: number; perCluster: number }

export const SIZES = {
  high: { core: 360, perCluster: 220 },
  low: { core: 150, perCluster: 80 },
  lite: { core: 80, perCluster: 34 },
} satisfies Record<string, GraphSize>;

function rng(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

function hex(h: string): Vec3 {
  const n = parseInt(h.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}
const mix = (a: Vec3, b: Vec3, t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

export const PALETTE = {
  cyan: hex("#38D9F5"),
  ice: hex("#CFF6FF"),
  violet: hex("#895BFF"),
  lilac: hex("#B48CFF"),
  solar: hex("#FF914D"),
};

/** Satellite hub positions: a loose ring with depth, so pulling back reveals real parallax. */
export function hubPositions(): Vec3[] {
  return NODES.map((_, i) => {
    // A ring tilted away on the left, so the clusters nearest the headline recede into depth.
    const a = (i / NODES.length) * Math.PI * 2 + 0.35;
    return [Math.cos(a) * 6.8, Math.sin(a) * 5.0, -Math.cos(a) * 3.2 + Math.sin(a * 2 + 0.6) * 1.6 - 1.0] as Vec3;
  });
}

/** Each cluster grows with its own character, so the six read as different communities. */
interface Personality { tipBias: number; straight: number; radial: number; snap: boolean; step: number; cross: number; density: number; reach: number }
const DEFAULT_PERSONALITY: Personality = { tipBias: 0.72, straight: 0.9, radial: 0, snap: false, step: 1, cross: 0.55, density: 1, reach: 1 };
const PERSONALITIES: Record<string, Personality> = {
  origin: { ...DEFAULT_PERSONALITY, reach: 0.8, density: 0.85, step: 0.85 }, // tight, foundational
  voice: { ...DEFAULT_PERSONALITY, radial: 1.1, straight: 1.2, tipBias: 0.85, cross: 0.25, reach: 1.15 }, // radiating bursts
  people: { ...DEFAULT_PERSONALITY, tipBias: 0.45, cross: 0.95, density: 1.15 }, // dense, many relationships
  mind: { ...DEFAULT_PERSONALITY, step: 0.7, straight: 0.5, cross: 0.8, reach: 0.85 }, // compact, crystalline
  build: { ...DEFAULT_PERSONALITY, snap: true, step: 1.2, cross: 0.35 }, // architectural, right-angled
  impact: { ...DEFAULT_PERSONALITY, step: 1.3, tipBias: 0.8, reach: 1.2, density: 1.05 }, // wide, sprawling reach
};

export function buildNeuralGraph(size: GraphSize, seed = 11): NeuralGraph {
  const r = rng(seed);
  const unit = (): Vec3 => {
    const u = r() * 2 - 1, t = r() * Math.PI * 2, s = Math.sqrt(1 - u * u);
    return [s * Math.cos(t), u, s * Math.sin(t)];
  };
  const sats = hubPositions();
  const hubs: Vec3[] = [[0, 0, 0], ...sats];
  const satColors = NODES.map((n) => hex(n.color));

  const P: Vec3[] = [], B: number[] = [], S: number[] = [], C: number[] = [], COL: Vec3[] = [], R: number[] = [], D: Vec3[] = [];
  const edges: number[] = [], edgeBirth: number[] = [], edgeDur: number[] = [];
  const addEdge = (a: number, b: number, birth: number, dur: number) => { edges.push(a, b); edgeBirth.push(birth); edgeDur.push(dur); };

  const nodeColor = (cluster: number): Vec3 => {
    const k = r();
    if (k < 0.045) return PALETTE.solar; // subtle warm accents
    if (cluster === 0) return k < 0.6 ? mix(PALETTE.cyan, PALETTE.ice, r() * 0.7) : k < 0.85 ? PALETTE.lilac : PALETTE.ice;
    // satellites: their own identity colour, softened toward ice so nothing screams
    return mix(satColors[cluster - 1], k < 0.75 ? PALETTE.ice : PALETTE.cyan, 0.25 + r() * 0.3);
  };

  /** Grow one cluster as a branching structure from `root`. */
  const grow = (cluster: number, root: number, count: number, spread: number, maxR: number, baseBirth: number, step: number, end: number, ps: Personality = DEFAULT_PERSONALITY) => {
    const center = P[root];
    const firstEdge = edgeBirth.length;
    const members = [root];
    const depth = new Map<number, number>([[root, 0]]);
    for (let k = 0; k < count; k++) {
      // Prefer recent tips → long dendrites; sometimes branch from older nodes → bushiness.
      const n = members.length;
      const parent = members[r() < ps.tipBias ? n - 1 - Math.floor(Math.pow(r(), 2.4) * Math.min(n, 18)) : Math.floor(r() * n)];
      const pd = D[parent];
      const u = unit();
      let dir: Vec3 = [pd[0] * ps.straight + u[0] * 0.75, pd[1] * ps.straight + u[1] * 0.75, pd[2] * ps.straight + u[2] * 0.75];
      if (ps.radial > 0) { // grow away from the hub: bursts, like sound leaving a speaker
        const o = [P[parent][0] - center[0], P[parent][1] - center[1], P[parent][2] - center[2]];
        const ol = Math.hypot(o[0], o[1], o[2]) || 1;
        dir = [dir[0] + (o[0] / ol) * ps.radial, dir[1] + (o[1] / ol) * ps.radial, dir[2] + (o[2] / ol) * ps.radial];
      }
      if (ps.snap) { // architectural: snap to the dominant axis
        const ax = [Math.abs(dir[0]), Math.abs(dir[1]), Math.abs(dir[2])];
        const k = ax.indexOf(Math.max(...ax));
        dir = [k === 0 ? Math.sign(dir[0]) : dir[0] * 0.12, k === 1 ? Math.sign(dir[1]) : dir[1] * 0.12, k === 2 ? Math.sign(dir[2]) : dir[2] * 0.12];
      }
      const len = Math.hypot(...dir) || 1;
      dir = [dir[0] / len, dir[1] / len, dir[2] / len];
      const stepLen = spread * ps.step * (0.22 + r() * 0.3);
      let p: Vec3 = [P[parent][0] + dir[0] * stepLen, P[parent][1] + dir[1] * stepLen * 0.85, P[parent][2] + dir[2] * stepLen];
      const off: Vec3 = [p[0] - center[0], p[1] - center[1], p[2] - center[2]];
      const dist = Math.hypot(...off);
      if (dist > maxR) {
        // fold back inside the cluster's soft boundary
        const f = (maxR * (0.75 + r() * 0.2)) / dist;
        p = [center[0] + off[0] * f, center[1] + off[1] * f, center[2] + off[2] * f];
        dir = [-dir[0] * 0.3 + u[0], -dir[1] * 0.3 + u[1], -dir[2] * 0.3 + u[2]];
      }
      const d = (depth.get(parent) ?? 0) + 1;
      const birth = Math.max(B[parent] + 0.12, baseBirth + d * step + r() * step * 0.7);
      const i = P.length;
      P.push(p); B.push(birth); S.push(0.55 + r() * 0.75 - Math.min(0.3, d * 0.02)); C.push(cluster); COL.push(nodeColor(cluster)); R.push(r()); D.push(dir);
      depth.set(i, d); members.push(i);
      addEdge(parent, i, birth - 0.32, 0.32);
    }
    // Squeeze the growth into its slot of the timeline, however deep the branches went.
    let maxB = baseBirth;
    for (const m of members) if (m !== root) maxB = Math.max(maxB, B[m]);
    const k = maxB > end ? (end - baseBirth) / (maxB - baseBirth) : 1;
    for (const m of members) if (m !== root) B[m] = baseBirth + (B[m] - baseBirth) * k;
    for (let e = firstEdge; e < edgeBirth.length; e++) edgeBirth[e] = B[edges[e * 2 + 1]] - 0.32;
    // Cross-links turn the tree into a network (synapses between neighbouring branches).
    for (const a of members) {
      if (r() > ps.cross) continue;
      let best = -1, bd = spread * 0.9;
      for (const b of members) {
        if (b === a) continue;
        const dd = Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1], P[a][2] - P[b][2]);
        if (dd < bd && dd > spread * 0.12) { bd = dd; best = b; }
      }
      if (best >= 0) addEdge(a, best, Math.max(B[a], B[best]) + 0.15 + r() * 0.6, 0.45);
    }
    return members;
  };

  /* 1 — the seed: one glowing particle at the origin (becomes the NEXUS core) */
  P.push([0, 0, 0]); B.push(0); S.push(2.2); C.push(0); COL.push(PALETTE.ice); R.push(0.5); D.push([1, 0, 0]);

  /* 2 — surrounding particles drift into view before any connection exists */
  const ring = Math.max(10, Math.round(size.core * 0.1));
  const ringIdx: number[] = [];
  for (let k = 0; k < ring; k++) {
    const u = unit();
    const rad = 0.55 + r() * 0.85;
    const i = P.length;
    P.push([u[0] * rad, u[1] * rad * 0.8, u[2] * rad]);
    B.push(TIMELINE.particles + (k / ring) * 0.75 + r() * 0.15);
    S.push(0.7 + r() * 0.6); C.push(0); COL.push(nodeColor(0)); R.push(r()); D.push(u);
    ringIdx.push(i);
  }
  /* 3 — connections form: seed ↔ ring, then ring ↔ ring */
  ringIdx.forEach((i, k) => {
    addEdge(0, i, TIMELINE.connect + (k / ring) * 0.55, 0.4);
    const j = ringIdx[(k + 1 + Math.floor(r() * 3)) % ring];
    addEdge(i, j, TIMELINE.connect + 0.35 + r() * 0.6, 0.45);
  });

  /* 4 — the core cluster branches outward from the ring */
  const coreMembers = [0, ...ringIdx];
  const perRoot = Math.floor((size.core - ring) / ring);
  ringIdx.forEach((root) => {
    const m = grow(0, root, perRoot, 1.1, 3.4, TIMELINE.expand, 0.16, TIMELINE.axons + 0.6);
    coreMembers.push(...m.slice(1));
  });

  /* 5 — axons reach out to the six clusters; each cluster then grows from its hub */
  const axons: Axon[] = [];
  sats.forEach((h, i) => {
    const birth = TIMELINE.axons + i * CLUSTER_STEP;
    const dur = 0.7;
    const mid: Vec3 = [h[0] * 0.5, h[1] * 0.5, h[2] * 0.5];
    const bend: Vec3 = [-h[1] * 0.18 + (r() - 0.5), h[0] * 0.14 + (r() - 0.5), 1.6 + r() * 1.6];
    axons.push({ p0: [0, 0, 0], p1: [mid[0] + bend[0], mid[1] + bend[1], mid[2] + bend[2]], p2: h, birth, dur, from: 0, to: i + 1, width: 1 });
    const hub = P.length;
    P.push(h); B.push(birth + dur); S.push(3.2); C.push(i + 1); COL.push(mix(satColors[i], PALETTE.ice, 0.35)); R.push(r()); D.push(unit());
    const ps = PERSONALITIES[NODES[i].key] ?? DEFAULT_PERSONALITY;
    grow(i + 1, hub, Math.round(size.perCluster * ps.density), 1.15, 3.2 * ps.reach, birth + dur + 0.05, 0.13, Math.min(TIMELINE.formed, birth + dur + 1.6), ps);
  });
  // Neighbouring clusters link to each other a little later: the network closes its loops.
  sats.forEach((h, i) => {
    const n = sats[(i + 1) % sats.length];
    const mid: Vec3 = [(h[0] + n[0]) / 2, (h[1] + n[1]) / 2, (h[2] + n[2]) / 2];
    // bend inward, through the space between core and ring: a web, not an orbit
    axons.push({ p0: h, p1: [mid[0] * 0.5, mid[1] * 0.5, mid[2] + 1.5], p2: n, birth: TIMELINE.formed - 1.0 + i * 0.1, dur: 0.9, from: i + 1, to: ((i + 1) % sats.length) + 1, width: 0.55 });
  });

  const count = P.length;
  const pos = new Float32Array(count * 3), birth = new Float32Array(count), sz = new Float32Array(count), cl = new Float32Array(count), col = new Float32Array(count * 3), rand = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    pos.set(P[i], i * 3); col.set(COL[i], i * 3);
    birth[i] = B[i]; sz[i] = S[i]; cl[i] = C[i]; rand[i] = R[i];
  }
  return { count, pos, birth, size: sz, cluster: cl, color: col, rand, edges, edgeBirth, edgeDur, axons, hubs };
}

/** Point on a quadratic bezier. */
export function bezier(a: Axon, t: number): Vec3 {
  const u = 1 - t;
  return [
    u * u * a.p0[0] + 2 * u * t * a.p1[0] + t * t * a.p2[0],
    u * u * a.p0[1] + 2 * u * t * a.p1[1] + t * t * a.p2[1],
    u * u * a.p0[2] + 2 * u * t * a.p1[2] + t * t * a.p2[2],
  ];
}

/** Half-extents of the formed network (ring + cluster radius + room for labels), in world units. */
export const NETWORK_EXTENT = { x: 10.6, y: 9.2 };
const TAN_HALF_FOV = Math.tan((50 * Math.PI) / 360);

/**
 * How far back the camera must be for the whole network to fit a zone of the viewport.
 * zone = fraction of the viewport width given to the network (1 on phones, ~0.56 in the desktop split).
 */
export function fitDistance(aspect: number, zone: number) {
  const byWidth = NETWORK_EXTENT.x / (TAN_HALF_FOV * aspect * zone);
  const byHeight = NETWORK_EXTENT.y / TAN_HALF_FOV;
  return Math.max(19, byWidth, byHeight);
}

/** Camera distance over the opening: close on the seed, then pulling back until the network fits its zone. */
export function introDistance(t: number, final = 19) {
  const ease = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
  const a = ease((t - 0.2) / (TIMELINE.expand + 0.2)); // 2.4 → 5.5 while connections form
  const b = ease((t - TIMELINE.expand) / (TIMELINE.formed + 1.0 - TIMELINE.expand)); // 5.5 → final as clusters appear
  return 2.4 + a * 3.1 + b * (final - 5.5);
}

/** Horizontal framing: centred during the story; at the identity the camera moves aside for the words. */
export function introShift(t: number, target: number) {
  const x = (t - (TIMELINE.identity - 0.6)) / 1.8;
  const e = x <= 0 ? 0 : x >= 1 ? 1 : x * x * x * (x * (x * 6 - 15) + 10);
  return target * e;
}
