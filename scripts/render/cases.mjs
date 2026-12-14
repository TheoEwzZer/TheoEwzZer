// Captures des cas phares dans le cadre « faux navigateur » du site, cuites en
// WebP (une image intégrée à un SVG pourrait être bloquée par la CSP de GitHub).
import sharp from "sharp";
import { Type } from "../lib/type.mjs";
import { svgDoc } from "../lib/svg.mjs";

const W = 1200; // largeur de travail
const OUT_W = 960; // largeur finale (≈ 2,5× l'affichage dans le README)
const BAR = 50;
const R = 22;
const cream = (a) => `rgba(251,246,238,${a})`;

export async function renderCase({ slug, url }, srcFile, outFile) {
  const meta = await sharp(srcFile).metadata();
  const h = Math.round((meta.height * W) / meta.width);
  const H = BAR + h;
  const shot = await sharp(srcFile).resize(W, h).toBuffer();

  const T = new Type();
  const urlSize = 15;
  const urlW = T.measure("mono", url, urlSize) + 36;
  // Barre du haut : trois pastilles neutres et l'adresse, comme sur le site.
  const bar = [
    `<rect width="${W}" height="${H}" fill="#211E1B"/>`,
    ...[0, 1, 2].map((i) => `<circle cx="${28 + i * 19}" cy="${BAR / 2}" r="6" fill="${cream(0.15)}"/>`),
    `<rect x="${((W - urlW) / 2).toFixed(1)}" y="${BAR / 2 - 15}" width="${urlW.toFixed(1)}" height="30" rx="8" fill="${cream(0.06)}"/>`,
    T.text("mono", url, { x: W / 2, y: BAR / 2 + 5, size: urlSize, fill: cream(0.6), anchor: "middle" }),
  ].join("");
  const base = svgDoc({ width: W, height: H, title: url, desc: url, defs: T.defs(), body: bar });

  const overlay = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect y="${BAR - 1}" width="${W}" height="1" fill="${cream(0.08)}"/><rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="${R - 1}" fill="none" stroke="${cream(0.1)}" stroke-width="2"/></svg>`;
  const mask = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="${W}" height="${H}" rx="${R}"/></svg>`;

  const composed = await sharp(Buffer.from(base))
    .composite([
      { input: shot, top: BAR, left: 0 },
      { input: Buffer.from(overlay) },
      { input: Buffer.from(mask), blend: "dest-in" },
    ])
    .png()
    .toBuffer();

  await sharp(composed)
    .resize(OUT_W)
    .webp({ quality: 84, alphaQuality: 90, effort: 6, smartSubsample: true })
    .toFile(outFile);
  return slug;
}
