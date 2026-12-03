/**
 * Gera public/favicon.svg a partir do componente Bloomie (o mascote do app).
 * Uso: node scripts/generate-favicon.mjs
 */
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

const root = fileURLToPath(new URL("..", import.meta.url));
const server = await createServer({
  root,
  configFile: false,
  logLevel: "error",
  server: { middlewareMode: true, hmr: false },
  resolve: { alias: { "@": `${root}src` } },
  esbuild: { jsx: "automatic" },
  oxc: { jsx: { runtime: "automatic" } },
});
try {
  const { faviconSvg } = await server.ssrLoadModule("/scripts/favicon-entry.tsx");
  // o componente embrulha o SVG em um <span>; o favicon precisa só do <svg>
  const raw = faviconSvg();
  let svg = raw.slice(raw.indexOf("<svg"), raw.lastIndexOf("</svg>") + "</svg>".length);
  if (!svg.includes('xmlns="http://www.w3.org/2000/svg"'))
    svg = svg.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"');
  writeFileSync(`${root}public/favicon.svg`, svg + "\n");
  console.log(`public/favicon.svg (${svg.length} bytes)`);
} finally {
  await server.close();
}
