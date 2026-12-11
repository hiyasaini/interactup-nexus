import * as THREE from "three";

/**
 * Screen-space label layout for DOM labels that follow 3D objects.
 * Labels are placed in priority order; a label that would overlap one already placed is
 * nudged below/above its anchor, and if it still collides it is hidden for that frame.
 * Result: labels never overlap, the most important ones always win.
 */
export interface LabelItem {
  el: HTMLElement | null;
  /** world position of the anchor */
  world: THREE.Vector3;
  /** higher = placed first */
  priority: number;
  /** pixel offset from the anchor (e.g. below an object) */
  dy?: number;
  /** horizontal pixel offset from the anchor */
  dx?: number;
  /** -1: label ends at the anchor (sits to its left), 1: label starts at it (sits to its right), 0: centred */
  alignX?: -1 | 0 | 1;
  visible?: boolean;
}

const tmp = new THREE.Vector3();

export function layoutLabels(items: LabelItem[], camera: THREE.Camera, size: { width: number; height: number; bottomInset?: number }, gap = 6) {
  const maxY = size.height - (size.bottomInset ?? 0); // labels stay above any overlay at the bottom
  const placed: { l: number; t: number; r: number; b: number }[] = [];
  const order = items.map((it, i) => ({ it, i })).sort((a, b) => b.it.priority - a.it.priority);
  for (const { it } of order) {
    const el = it.el;
    if (!el) continue;
    tmp.copy(it.world).project(camera);
    if (it.visible === false || tmp.z > 1) { el.style.opacity = "0"; continue; }
    const w = el.offsetWidth || 80, h = el.offsetHeight || 22;
    const ax = (tmp.x * 0.5 + 0.5) * size.width, ay = (-tmp.y * 0.5 + 0.5) * size.height + (it.dy ?? 0);
    let ok = false, x = ax, y = ay;
    // try the slot this label used last frame first (hysteresis: labels don't jump or flicker)
    const last = Number(el.dataset.off ?? 0);
    const slots = [0, h + gap, -(h + gap), 2 * (h + gap), -2 * (h + gap)];
    const ordered = [slots.find((o) => Math.abs(o - last) < 1) ?? 0, ...slots].filter((o, k, a) => a.indexOf(o) === k);
    for (const off of ordered) {
      x = Math.min(size.width - w / 2 - 4, Math.max(w / 2 + 4, ax + (it.dx ?? 0) + (it.alignX ?? 0) * (w / 2)));
      y = Math.min(maxY - h / 2 - 4, Math.max(h / 2 + 4, ay + off));
      const box = { l: x - w / 2 - gap / 2, t: y - h / 2 - gap / 2, r: x + w / 2 + gap / 2, b: y + h / 2 + gap / 2 };
      if (!placed.some((p) => box.l < p.r && box.r > p.l && box.t < p.b && box.b > p.t)) { placed.push(box); ok = true; el.dataset.off = String(off); break; }
    }
    el.style.transform = `translate3d(${(x - w / 2).toFixed(1)}px, ${(y - h / 2).toFixed(1)}px, 0)`;
    el.style.opacity = ok ? "1" : "0";
  }
}
