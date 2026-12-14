// Titres de section : numéro, filet, surtitre mono puis titre serif — le
// composant SectionHeading du site. Fond transparent (posé sur la page GitHub).
import { Type } from "../lib/type.mjs";
import { THEMES, svgDoc } from "../lib/svg.mjs";

const W = 1200;

/** Ligne « 01 —— SURTITRE » (réutilisée par le footer). */
export function eyebrowRow(T, { index, eyebrow, x, y, accent, line, muted }) {
  const size = 14;
  const track = 0.13;
  const idxW = T.measure("monoBold", index, size, track);
  return [
    T.text("monoBold", index, { x, y, size, tracking: track, fill: accent }),
    `<rect x="${(x + idxW + 14).toFixed(1)}" y="${y - 5}" width="36" height="1.2" fill="${line}"/>`,
    T.text("monoBold", eyebrow.toUpperCase(), { x: x + idxW + 64, y, size, tracking: track, fill: muted }),
  ].join("");
}

export function renderHeading(themeName, h) {
  const t = THEMES[themeName];
  const T = new Type();
  const size = 66;
  const titleY = 116;

  const body = [
    eyebrowRow(T, {
      index: h.index, eyebrow: h.eyebrow, x: 2, y: 30,
      accent: t.accentText, line: themeName === "dark" ? "rgba(251,246,238,0.25)" : "rgba(43,39,35,0.2)", muted: t.muted,
    }),
    T.runs(
      h.title.map((r) => ({ key: r.em ? "serifItalic" : "serif", text: r.text, fill: r.em ? t.italic : t.fg })),
      { x: 0, y: titleY, size, tracking: -0.03 },
    ),
  ].join("");

  const plain = h.title.map((r) => r.text).join("");
  return svgDoc({
    width: W,
    height: 140,
    title: `${h.index} — ${h.eyebrow} : ${plain}`,
    desc: plain,
    defs: T.defs(),
    body,
  });
}
