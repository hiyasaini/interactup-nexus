import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const config = [
  ...nextVitals,
  ...nextTs,
  {
    // React Three Fiber scenes are imperative by design: three.js objects are created once
    // (useMemo) and mutated every frame inside useFrame, exactly as the R3F docs recommend.
    // The React Compiler's purity/immutability rules don't model that, so they are scoped
    // off for the 3D folder only. All other rules (hooks, a11y, Next.js) still apply.
    files: ["src/components/3d/**/*.tsx"],
    rules: { "react-hooks/purity": "off", "react-hooks/immutability": "off" },
  },
  { ignores: [".next/**", "node_modules/**", "tests/**", "next-env.d.ts"] },
];
export default config;
