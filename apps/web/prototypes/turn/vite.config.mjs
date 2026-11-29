// Gate R2 prototype (redesign spec §8.6): not an app route, not shipped. Run: pnpm -C apps/web proto:turn
import { fileURLToPath } from "node:url";
// Plain object on purpose: vite is only present as vitest's dependency, so it is not imported here.
const config = {
  root: fileURLToPath(new URL(".", import.meta.url)),
  resolve: { alias: { "@": fileURLToPath(new URL("../../src", import.meta.url)) } },
  esbuild: { jsx: "automatic" },
  server: { host: "127.0.0.1", port: 5180, strictPort: true, fs: { allow: [fileURLToPath(new URL("../..", import.meta.url))] } },
};

export default config;
