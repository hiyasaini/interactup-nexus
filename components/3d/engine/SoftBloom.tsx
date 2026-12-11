"use client";

import { Bloom, EffectComposer } from "@react-three/postprocessing";

/**
 * Selective bloom: the threshold sits near full brightness, so only emissive details
 * (filaments, status lights, crystal cores) glow — surfaces and text stay crisp.
 */
export function SoftBloom({ intensity = 0.7, threshold = 0.9 }: { intensity?: number; threshold?: number }) {
  return (
    <EffectComposer multisampling={4}>
      <Bloom mipmapBlur intensity={intensity} luminanceThreshold={threshold} luminanceSmoothing={0.15} radius={0.6} />
    </EffectComposer>
  );
}
