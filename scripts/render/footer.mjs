// Pied de profil : appel au contact et signature géante coupée par le bas,
// comme le footer du site. Toujours sur fond ink (identique en clair/sombre).
import { footer as F } from "../content.mjs";
import { Type } from "../lib/type.mjs";
import { C, glow, grainFilter, svgDoc } from "../lib/svg.mjs";
import { eyebrowRow } from "./heading.mjs";

const W = 1200;
const H = 480;
const P = 64;

export function renderFooter() {
  const T = new Type();
  const cream = (a) => `rgba(251,246,238,${a})`;

  // Signature : « Théo Fabiano » à la largeur de la carte, Fabiano en italique.
  const markRuns = [
    { key: "serif", text: "Théo " },
    { key: "serifItalic", text: "Fabiano" },
  ];
  const unit = markRuns.reduce((w, r) => w + T.measure(r.key, r.text, 100, -0.055), 0);
  const markSize = Math.floor(((W - 40) / unit) * 100);

  const warm = glow("fw", { cx: W * 0.1, cy: 0, rx: W * 0.55, ry: H * 0.7, color: "rgba(232,154,111,0.16)" });

  const btn = { x: W - P - 46, y: 170, r: 46 };
  const body = [
    `<g clip-path="url(#card)">`,
    `<rect width="${W}" height="${H}" fill="${C.ink}"/>`,
    warm.shape,
    `<rect width="${W}" height="${H}" filter="url(#grain)" opacity="0.07"/>`,
    eyebrowRow(T, {
      index: F.index, eyebrow: F.eyebrow, x: P, y: 84,
      accent: C.terracottaLight, line: cream(0.25), muted: cream(0.6),
    }),
    T.runs(
      F.title.map((r) => ({
        key: r.em ? "serifItalic" : "serif",
        text: r.text,
        fill: r.em ? C.terracottaLight : C.cream,
      })),
      { x: P - 3, y: 172, size: 74, tracking: -0.03 },
    ),
    T.text("sans", F.sub, { x: P, y: 222, size: 19, fill: cream(0.65) }),
    // Bouton rond terracotta avec flèche (toute l'image pointe vers le site).
    `<circle cx="${btn.x}" cy="${btn.y}" r="${btn.r}" fill="${C.terracotta}"/>`,
    `<path d="M${btn.x - 15} ${btn.y}h30m-11-11l11 11-11 11" fill="none" stroke="${C.cream}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`,
    `<rect x="${P}" y="262" width="${W - 2 * P}" height="1" fill="${cream(0.1)}"/>`,
    T.text("monoBold", F.left.toUpperCase(), { x: P, y: 296, size: 12.5, tracking: 0.1, fill: cream(0.55) }),
    T.text("monoBold", F.right.toUpperCase(), { x: W - P, y: 296, size: 12.5, tracking: 0.1, fill: cream(0.55), anchor: "end" }),
    T.runs(
      markRuns.map((r) => ({ ...r, fill: C.cream, opacity: 0.075 })),
      { x: W / 2, y: H + markSize * 0.1, size: markSize, tracking: -0.055, anchor: "middle" },
    ),
    `</g>`,
  ].join("");

  return svgDoc({
    width: W,
    height: H,
    title: "Une idée à concrétiser ? Contactez Théo Fabiano",
    desc: `${F.sub} ${F.left}`,
    defs: [
      `<clipPath id="card"><rect width="${W}" height="${H}" rx="28"/></clipPath>`,
      warm.def,
      grainFilter(),
      T.defs(),
    ].join(""),
    body,
  });
}
