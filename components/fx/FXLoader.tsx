"use client";

import dynamic from "next/dynamic";

/** The interaction layer is decorative: load it as its own chunk, after hydration. */
const NexusFX = dynamic(() => import("./NexusFX").then((m) => m.NexusFX), { ssr: false });

export function FXLoader() {
  return <NexusFX />;
}
