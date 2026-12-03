/**
 * Gera os ícones PNG/ICO a partir de public/favicon.svg (Chrome headless via Playwright).
 * Uso: node scripts/rasterize-icons.mjs  (depois de generate-favicon.mjs)
 */
import { readFileSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const svg = readFileSync("public/favicon.svg", "utf8");
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? "/usr/bin/google-chrome",
});
const page = await browser.newPage();
// "plain": só o mascote (fundo transparente); "tile": mascote sobre fundo rosa-claro (ícones de tela inicial)
const targets = [
  { file: "favicon-32.png", size: 32, tile: false },
  { file: "apple-touch-icon.png", size: 180, tile: true },
  { file: "icon-192.png", size: 192, tile: true },
  { file: "icon-512.png", size: 512, tile: true },
];
const pngs = {};
for (const t of targets) {
  await page.setViewportSize({ width: t.size, height: t.size });
  const pad = t.tile ? Math.round(t.size * 0.14) : 0;
  await page.setContent(
    `<html><body style="margin:0;background:transparent">
      <div style="width:${t.size}px;height:${t.size}px;display:flex;align-items:center;justify-content:center;${t.tile ? "background:#fce0e8;" : ""}">
        <div style="width:${t.size - pad * 2}px;height:${t.size - pad * 2}px">${svg.replace("<svg", '<svg width="100%" height="100%"')}</div>
      </div></body></html>`,
  );
  const buf = await page.screenshot({ omitBackground: !t.tile, type: "png" });
  writeFileSync(`public/${t.file}`, buf);
  pngs[t.size] = buf;
  console.log(`public/${t.file}`);
}
await browser.close();

// favicon.ico com uma imagem PNG de 32×32 (formato aceito por todos os navegadores atuais)
const png = pngs[32];
const header = Buffer.alloc(22);
header.writeUInt16LE(0, 0);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(1, 4);
header.writeUInt8(32, 6);
header.writeUInt8(32, 7);
header.writeUInt8(0, 8);
header.writeUInt8(0, 9);
header.writeUInt16LE(1, 10);
header.writeUInt16LE(32, 12);
header.writeUInt32LE(png.length, 14);
header.writeUInt32LE(22, 18);
writeFileSync("public/favicon.ico", Buffer.concat([header, png]));
console.log("public/favicon.ico");
