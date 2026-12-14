// Palette « terracotta » de theofabiano.com et briques SVG communes.
import { esc } from "./type.mjs";

export const C = {
  cream: "#FBF6EE",
  ink: "#2B2723",
  inkDeep: "#211E1B",
  terracotta: "#D9694A",
  terracottaDeep: "#B04A2F",
  terracottaLight: "#E8805F",
  sage: "#658B6A",
  sageLight: "#8DB08F",
  gold: "#D9A441",
  brown: "#A86B47",
  olive: "#4F5A4A",
  muted: "#5B5349",
  panel: "#F4ECDD",
};

const inkA = (a) => `rgba(43,39,35,${a})`;
const creamA = (a) => `rgba(251,246,238,${a})`;

/**
 * Jetons par thème. `light` : visuels posés sur fond cream (GitHub clair) ;
 * `dark` : fond ink (GitHub sombre). Les titres de section sont transparents
 * et reprennent seulement les couleurs de texte.
 */
export const THEMES = {
  light: {
    name: "light",
    bg: C.cream,
    fg: C.ink,
    muted: C.muted,
    faint: inkA(0.42),
    line: inkA(0.14),
    border: inkA(0.08),
    accent: C.terracotta,
    accentText: C.terracottaDeep,
    italic: C.terracotta,
    sage: C.sage,
    badgeBg: "rgba(255,255,255,0.8)",
    lightWarm: "rgba(232,154,111,0.28)",
    lightCool: "rgba(147,181,138,0.18)",
    grain: 0.05,
    inkA,
  },
  dark: {
    name: "dark",
    bg: C.ink,
    fg: C.cream,
    muted: creamA(0.62),
    faint: creamA(0.4),
    line: creamA(0.12),
    border: creamA(0.08),
    accent: C.terracottaLight,
    accentText: C.terracottaLight,
    italic: C.terracottaLight,
    sage: C.sageLight,
    badgeBg: creamA(0.06),
    lightWarm: "rgba(232,154,111,0.16)",
    lightCool: "rgba(147,181,138,0.09)",
    grain: 0.07,
    inkA: creamA,
  },
};

/** Grain papier léger (bruit fractal désaturé). */
export const grainFilter = (id = "grain") =>
  `<filter id="${id}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter>`;

/** Lumière radiale statique (ellipse fondue). */
export function glow(id, { cx, cy, rx, ry, color }) {
  return {
    def: `<radialGradient id="${id}"><stop offset="0" stop-color="${color}"/><stop offset="0.7" stop-color="${color}" stop-opacity="0"/></radialGradient>`,
    shape: `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#${id})"/>`,
  };
}

/** Enveloppe un document SVG accessible (role img + title/desc). */
export function svgDoc({ width, height, title, desc, defs = "", style = "", body }) {
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="t d">`,
    `<title id="t">${esc(title)}</title>`,
    `<desc id="d">${esc(desc)}</desc>`,
    style ? `<style>${style}</style>` : "",
    `<defs>${defs}</defs>`,
    body,
    `</svg>`,
  ].join("\n");
}

/** Désactive toute animation si le visiteur a demandé moins de mouvement. */
export const REDUCED_MOTION =
  "@media (prefers-reduced-motion: reduce){*{animation:none!important}}";
