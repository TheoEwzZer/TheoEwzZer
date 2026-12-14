// Texte → contours vectoriels. Chaque glyphe n'est décrit qu'une fois par
// document (<defs>) puis réutilisé via <use> : le SVG reste léger et s'affiche
// à l'identique partout, sans dépendre d'une police chargée par le navigateur.
import { readFileSync } from "node:fs";
import opentype from "opentype.js";

const FONT_DIR = new URL("../fonts/", import.meta.url);

/** Polices disponibles (voir scripts/fonts.py) et préfixe court de leurs glyphes. */
const FONTS = {
  serif: { file: "newsreader-500", id: "s" },
  serifItalic: { file: "newsreader-500-italic", id: "i" },
  sans: { file: "hanken-400", id: "h" },
  sansBold: { file: "hanken-600", id: "b" },
  mono: { file: "jetbrains-400", id: "m" },
  monoBold: { file: "jetbrains-600", id: "n" },
};

const loaded = new Map();

function load(key) {
  const def = FONTS[key];
  if (!def) throw new Error(`Police inconnue : ${key}`);
  if (!loaded.has(key)) {
    const buf = readFileSync(new URL(`${def.file}.ttf`, FONT_DIR));
    const font = opentype.parse(
      buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength),
    );
    loaded.set(key, { font, id: def.id, upm: font.unitsPerEm });
  }
  return loaded.get(key);
}

const round = (n, d = 2) => Number(n.toFixed(d));

/** Échappe une valeur d'attribut XML. */
export const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

/** Avance d'un caractère (en px) pour une police à chasse fixe. */
export function monoAdvance(size, key = "mono") {
  const { font, upm } = load(key);
  return (font.charToGlyph("0").advanceWidth / upm) * size;
}

export class Type {
  #defs = new Map();

  /** Positions des glyphes en unités de police (crénage + interlettrage). */
  #layout(key, text, tracking) {
    const { font, id, upm } = load(key);
    const glyphs = font.stringToGlyphs(text);
    const track = tracking * upm;
    const placed = [];
    let pen = 0;
    glyphs.forEach((g, i) => {
      placed.push({ g, x: pen });
      pen += g.advanceWidth + track;
      if (i < glyphs.length - 1) pen += font.getKerningValue(g, glyphs[i + 1]);
    });
    // L'interlettrage ne s'applique pas après le dernier glyphe.
    const width = glyphs.length ? pen - track : 0;
    return { placed, width, id, upm };
  }

  /** Largeur en px d'un texte. `tracking` en em (ex. -0.03). */
  measure(key, text, size, tracking = 0) {
    const { width, upm } = this.#layout(key, text, tracking);
    return (width / upm) * size;
  }

  /**
   * Un texte sur une ligne, rendu en contours.
   * @param {string} key  police (serif, serifItalic, sans, sansBold, mono, monoBold)
   * @param {object} o    { x, y (ligne de base), size, fill, tracking, anchor, opacity, attrs }
   */
  text(key, text, o) {
    const { size, fill = "currentColor", tracking = 0, anchor = "start" } = o;
    const { placed, width, id, upm } = this.#layout(key, text, tracking);
    const scale = size / upm;
    let x = o.x;
    if (anchor === "end") x -= width * scale;
    if (anchor === "middle") x -= (width * scale) / 2;

    const uses = [];
    for (const { g, x: gx } of placed) {
      const ref = `${id}${g.index}`;
      if (!this.#defs.has(ref)) {
        const d = g
          .getPath(0, 0, upm)
          .toPathData({ decimalPlaces: 0, flipY: false });
        // Espaces et glyphes vides : avance seule, rien à dessiner.
        this.#defs.set(ref, d || null);
      }
      if (this.#defs.get(ref)) uses.push(`<use href="#${ref}" x="${Math.round(gx)}"/>`);
    }
    const extra = [
      o.opacity != null ? ` fill-opacity="${o.opacity}"` : "",
      o.attrs ? ` ${o.attrs}` : "",
    ].join("");
    return `<g transform="translate(${round(x)} ${round(o.y)}) scale(${round(scale, 5)})" fill="${fill}"${extra}>${uses.join("")}</g>`;
  }

  /**
   * Plusieurs segments de styles différents sur une même ligne.
   * @param {{key: string, text: string, fill?: string, opacity?: number}[]} runs
   */
  runs(runs, o) {
    const { size, tracking = 0, anchor = "start" } = o;
    const widths = runs.map((r) => this.measure(r.key, r.text, size, tracking));
    const total = widths.reduce((a, b) => a + b, 0);
    let x = o.x;
    if (anchor === "end") x -= total;
    if (anchor === "middle") x -= total / 2;
    return runs
      .map((r, i) => {
        const out = this.text(r.key, r.text, {
          x,
          y: o.y,
          size,
          tracking,
          fill: r.fill ?? o.fill,
          opacity: r.opacity ?? o.opacity,
        });
        x += widths[i];
        return out;
      })
      .join("");
  }

  /** Découpe un paragraphe en lignes tenant dans `maxWidth` px. */
  wrap(key, text, size, maxWidth, tracking = 0) {
    const lines = [];
    let line = "";
    for (const word of text.split(" ")) {
      const next = line ? `${line} ${word}` : word;
      if (line && this.measure(key, next, size, tracking) > maxWidth) {
        lines.push(line);
        line = word;
      } else {
        line = next;
      }
    }
    if (line) lines.push(line);
    return lines;
  }

  /** Bloc <defs> des glyphes utilisés dans le document. */
  defs() {
    const paths = [...this.#defs]
      .filter(([, d]) => d)
      .map(([ref, d]) => `<path id="${ref}" d="${d}"/>`);
    return paths.join("");
  }
}
