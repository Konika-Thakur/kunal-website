import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const config = [
  ...nextVitals,
  ...nextTs,
  // mount flags and reduced-motion shortcuts set state in an effect on purpose; report, don't block
  { rules: { "react-hooks/set-state-in-effect": "warn" } },
  { ignores: [".next/**", "node_modules/**", "next-env.d.ts", "scripts/**", "data/**", "public/**"] },
];

export default config;
