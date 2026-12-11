/**
 * Decides how much 3D a device should get. Shared by every scene.
 *   "2d"   — no WebGL, software (CPU) WebGL, or prefers-reduced-motion → SVG/HTML fallback
 *   "low"  — phones, low core count / memory, data saver → fewer particles, lower DPR
 *   "high" — everything else
 */
export type RenderMode = "2d" | "low" | "high";

let cached: RenderMode | null = null;

export function detectRenderMode(): RenderMode {
  if (cached) return cached;
  if (typeof window === "undefined") return "2d";
  // Manual override for demos and testing: ?render=3d | ?render=2d (remembered for the tab)
  try {
    const q = new URLSearchParams(window.location.search).get("render");
    if (q === "3d" || q === "2d") sessionStorage.setItem("nexus:render", q);
    const forced = sessionStorage.getItem("nexus:render");
    if (forced === "2d") return (cached = "2d");
    if (forced === "3d") return (cached = window.innerWidth < 768 ? "low" : "high");
  } catch {}
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return (cached = "2d");
  let integrated = false;
  try {
    const c = document.createElement("canvas");
    const gl = (c.getContext("webgl2") || c.getContext("webgl")) as WebGLRenderingContext | null;
    if (!gl) return (cached = "2d");
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    const renderer = String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    if (/swiftshader|llvmpipe|software|basic render/i.test(renderer)) return (cached = "2d");
    // Integrated laptop graphics (Intel Iris/UHD/HD, AMD Radeon "Graphics" APUs) share memory with the CPU:
    // they run the scenes smoothly at the lighter setting (lower resolution, no bloom pass, no shadows).
    integrated = /intel|iris|uhd graphics|hd graphics|radeon\(tm\) graphics|radeon graphics|vega \d+ graphics/i.test(renderer)
      && !/nvidia|geforce|rtx|quadro|radeon rx|radeon pro|arc a\d/i.test(renderer);
  } catch {
    return (cached = "2d");
  }
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  const weak = (nav.hardwareConcurrency ?? 8) <= 4 || (nav.deviceMemory ?? 8) <= 4 || nav.connection?.saveData;
  return (cached = window.innerWidth < 768 || weak || integrated ? "low" : "high");
}
