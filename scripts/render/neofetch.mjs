// Carte « neofetch » : fiche d'identité façon terminal, chiffres GitHub à jour
// et sphère ray-tracée en ASCII dont la lumière tourne (24 images en CSS).
import { neofetch as N } from "../content.mjs";
import { Type, esc, monoAdvance } from "../lib/type.mjs";
import { C, THEMES, svgDoc, REDUCED_MOTION } from "../lib/svg.mjs";
import { traceSphere } from "../lib/sphere.mjs";

const W = 1200;
const PAD = 56;
const BAR = 46;

// Sphère : texte à chasse fixe du système (trop de caractères pour des
// contours), largeur verrouillée par textLength pour rester alignée partout.
const S = { rows: 22, cols: 44, frames: 24, cellW: 8.4, cellH: 16, size: 14, period: 4.8 };
const SPHERE_FONT = `"JetBrains Mono","Cascadia Mono",Consolas,Menlo,"DejaVu Sans Mono",monospace`;

const NBSP = " ";
const fr = new Intl.NumberFormat("fr-FR");
const frNumber = (n) => fr.format(n).replace(/[  ]/g, " ");

const WINDOW = {
  light: { bg: C.cream, bar: C.panel, tones: ["rgba(43,39,35,0.3)", C.terracotta, C.terracottaDeep] },
  dark: { bg: C.inkDeep, bar: C.ink, tones: ["rgba(251,246,238,0.26)", C.terracottaLight, C.gold] },
};

const LANG_COLORS = {
  light: [C.terracotta, C.gold, C.sage, C.brown, C.olive, "#B8AFA3"],
  dark: [C.terracottaLight, C.gold, C.sageLight, "#C08360", "#9AA38F", "#6E665D"],
};

/** Lignes de la sphère pour une image : segments par tonalité, espaces insécables. */
function sphereRows(frame, x0, y0) {
  return frame
    .map((line, r) => {
      const first = line.findIndex((c) => c.char !== " ");
      if (first === -1) return "";
      let last = line.length - 1;
      while (line[last].char === " ") last--;
      const cells = line.slice(first, last + 1);
      const spans = [];
      for (const cell of cells) {
        const ch = cell.char === " " ? NBSP : esc(cell.char);
        const prev = spans.at(-1);
        // Un espace prolonge le segment courant (moins de <tspan>).
        if (prev && (cell.char === " " || prev.tone === cell.tone)) prev.text += ch;
        else spans.push({ tone: cell.tone, text: ch });
      }
      const x = (x0 + first * S.cellW).toFixed(1);
      const y = (y0 + r * S.cellH).toFixed(1);
      const len = (cells.length * S.cellW).toFixed(1);
      return `<text x="${x}" y="${y}" textLength="${len}" lengthAdjust="spacing">${spans
        .map((s) => `<tspan class="t${s.tone}">${s.text}</tspan>`)
        .join("")}</text>`;
    })
    .join("");
}

/**
 * @param {"light"|"dark"} themeName
 * @param {{repos:number, contributions:number, createdAt:Date, languages:{name:string,pct:number}[]}} stats
 * @param {{now?: Date, still?: boolean}} [opts] still : une seule image fixe (aperçus raster)
 */
export function renderNeofetch(themeName, stats, opts = {}) {
  const t = THEMES[themeName];
  const win = WINDOW[themeName];
  const now = opts.now ?? new Date();
  const T = new Type();
  const parts = [];
  const size = 17;
  const adv = monoAdvance(size);
  const rowH = 27;

  // — Invite de commande.
  const prompt = (y, cmd) =>
    T.runs(
      [
        { key: "monoBold", text: `${N.user}@${N.host}`, fill: t.accentText },
        { key: "mono", text: ":", fill: t.fg },
        { key: "monoBold", text: "~", fill: t.sage },
        { key: "mono", text: `$ ${cmd}`, fill: t.fg },
      ],
      { x: PAD, y, size },
    );
  const promptY = BAR + 52;
  parts.push(prompt(promptY, "neofetch"));

  // — Colonne d'infos.
  const infoX = PAD + S.cols * S.cellW + 54;
  const keyCols = 17;
  const valueX = infoX + keyCols * adv;
  let y = promptY + 58;

  const ident = `${N.user}@${N.host}`;
  parts.push(
    T.runs(
      [
        { key: "monoBold", text: N.user, fill: t.accentText },
        { key: "monoBold", text: "@", fill: t.fg },
        { key: "monoBold", text: N.host, fill: t.accentText },
      ],
      { x: infoX, y, size },
    ),
  );
  y += rowH;
  parts.push(T.text("mono", "─".repeat(ident.length), { x: infoX, y, size, fill: t.faint }));
  y += rowH;

  const row = (key, value) => {
    const dots = ".".repeat(Math.max(2, keyCols - key.length - 2));
    parts.push(
      T.text("monoBold", key, { x: infoX, y, size, fill: t.accentText }),
      T.text("mono", dots, { x: infoX + (key.length + 1) * adv, y, size, fill: t.faint }),
    );
    if (value) parts.push(T.text("mono", value, { x: valueX, y, size, fill: t.fg }));
    y += rowH;
  };
  N.about.forEach(([k, v]) => row(k, v));

  // — Bloc GitHub, relu à chaque build.
  y += rowH * 0.45;
  const ghLabelW = T.measure("monoBold", "GitHub", 13, 0.12);
  parts.push(
    T.text("monoBold", "GITHUB", { x: infoX, y: y - 5, size: 13, tracking: 0.12, fill: t.muted }),
    `<rect x="${(infoX + ghLabelW + 14).toFixed(1)}" y="${y - 10}" width="${(W - PAD - infoX - ghLabelW - 14).toFixed(1)}" height="1" fill="${t.line}"/>`,
  );
  y += rowH;

  const since = new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" }).format(stats.createdAt);
  row("Dépôts", `${stats.repos} publics`);
  row("Contributions", `${frNumber(stats.contributions)} sur les 12 derniers mois`);
  row("Membre depuis", since);

  // Langages : barre empilée + légende.
  const barW = W - PAD - valueX;
  const barY = y - 11;
  const colors = LANG_COLORS[themeName];
  let bx = valueX;
  const segs = stats.languages.map((l, i) => {
    const w = (l.pct / 100) * barW;
    const seg = `<rect x="${bx.toFixed(1)}" y="${barY}" width="${Math.max(0, w - 3).toFixed(1)}" height="11" fill="${colors[i % colors.length]}"/>`;
    bx += w;
    return seg;
  });
  row("Langages", "");
  parts.push(
    `<clipPath id="bar"><rect x="${valueX.toFixed(1)}" y="${barY}" width="${barW.toFixed(1)}" height="11" rx="5.5"/></clipPath>`,
    `<g clip-path="url(#bar)">${segs.join("")}</g>`,
  );

  // Légende sur une ou deux lignes.
  const legendSize = 15;
  let lx = valueX;
  stats.languages.forEach((l, i) => {
    const label = `${l.name} ${l.pct}${NBSP}%`;
    const w = 16 + T.measure("mono", label, legendSize) + 22;
    if (lx + w - 22 > W - PAD) {
      lx = valueX;
      y += rowH - 3;
    }
    parts.push(
      `<rect x="${lx.toFixed(1)}" y="${y - 10}" width="10" height="10" rx="2" fill="${colors[i % colors.length]}"/>`,
      T.runs(
        [
          { key: "mono", text: `${l.name} `, fill: t.muted },
          { key: "monoBold", text: `${l.pct}${NBSP}%`, fill: t.fg },
        ],
        { x: lx + 16, y, size: legendSize },
      ),
    );
    lx += w;
  });
  y += rowH * 1.45;

  // Pastilles de couleurs, signature de neofetch — ici la palette du site.
  const swatches = [C.ink, C.terracotta, C.sage, C.gold, C.brown, C.olive, C.panel, C.cream];
  swatches.forEach((c, i) => {
    parts.push(
      `<rect x="${infoX + i * 40}" y="${y - 16}" width="34" height="18" rx="3" fill="${c}" stroke="${t.border}"/>`,
    );
  });
  const infoBottom = y;

  // — Dernière invite avec curseur clignotant.
  const endY = infoBottom + 62;
  parts.push(prompt(endY, ""));
  const cursorX = PAD + T.measure("monoBold", ident, size) + T.measure("mono", ":", size) + T.measure("monoBold", "~", size) + T.measure("mono", "$ ", size) + adv * 0.15;
  parts.push(`<rect class="blink" x="${cursorX.toFixed(1)}" y="${endY - 15}" width="${(adv * 0.95).toFixed(1)}" height="19" fill="${t.accent}"/>`);

  const HEIGHT = endY + 40;

  // — Sphère, centrée verticalement sur la colonne d'infos.
  const sphereH = S.rows * S.cellH;
  const sphereTop = Math.round((promptY + 58 + infoBottom) / 2 - sphereH / 2 - 18);
  const frames = traceSphere(S);
  const shown = opts.still ? [frames[0]] : frames;
  const step = S.period / S.frames;
  const sphere = shown
    .map(
      (f, i) =>
        `<g class="f${opts.still ? " still" : ""}"${i ? ` style="animation-delay:${(i * step).toFixed(2)}s"` : ""}>${sphereRows(f, PAD, sphereTop + S.size)}</g>`,
    )
    .join("");
  const captionY = sphereTop + sphereH + 30;
  const date = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Paris" }).format(now);
  const sphereMid = PAD + (S.cols * S.cellW) / 2;
  parts.push(
    // Ligatures coupées : JetBrains Mono fusionnerait sinon « == » ou « != ».
    `<g font-family='${SPHERE_FONT}' font-size="${S.size}" style="font-variant-ligatures:none;font-feature-settings:'liga' 0,'calt' 0">${sphere}</g>`,
    T.text("mono", "sphère ray-tracée en ASCII", { x: sphereMid, y: captionY, size: 12.5, fill: t.faint, anchor: "middle" }),
    T.text("mono", `rendu le ${date}`, { x: sphereMid, y: captionY + 19, size: 12.5, fill: t.faint, anchor: "middle" }),
  );

  // — Fenêtre de terminal.
  const titleText = `${ident}: ~ — neofetch`;
  const chrome = [
    `<g clip-path="url(#win)">`,
    `<rect width="${W}" height="${HEIGHT}" fill="${win.bg}"/>`,
    `<rect width="${W}" height="${BAR}" fill="${win.bar}"/>`,
    `<rect y="${BAR}" width="${W}" height="1" fill="${t.border}"/>`,
    `</g>`,
    `<rect x="0.75" y="0.75" width="${W - 1.5}" height="${HEIGHT - 1.5}" rx="17.25" fill="none" stroke="${t.border}" stroke-width="1.5"/>`,
    ...[C.terracotta, C.gold, C.sage].map(
      (c, i) => `<circle cx="${26 + i * 20}" cy="${BAR / 2}" r="6" fill="${c}"/>`,
    ),
    T.text("mono", titleText, { x: W / 2, y: BAR / 2 + 5, size: 13.5, fill: t.muted, anchor: "middle" }),
  ].join("");

  const pct = (100 / S.frames).toFixed(3);
  const style = [
    `.t0{fill:${win.tones[0]}}.t1{fill:${win.tones[1]}}.t2{fill:${win.tones[2]}}`,
    `.f{opacity:0;animation:f ${S.period}s step-end infinite}`,
    `@keyframes f{0%{opacity:1}${pct}%{opacity:0}100%{opacity:0}}`,
    ".blink{animation:blink 1.1s step-end infinite}",
    "@keyframes blink{50%{opacity:0}}",
    REDUCED_MOTION,
    // Sans animation : on garde la première image (lumière en haut à gauche).
    "@media (prefers-reduced-motion: reduce){.f:first-child{opacity:1}}",
    ".still{opacity:1;animation:none}",
  ].join("");

  const langs = stats.languages.map((l) => `${l.name} ${l.pct} %`).join(", ");
  return svgDoc({
    width: W,
    height: HEIGHT,
    title: "neofetch — Théo Fabiano",
    desc: [
      ...N.about.map(([k, v]) => `${k} : ${v}.`),
      `GitHub : ${stats.repos} dépôts publics, ${frNumber(stats.contributions)} contributions sur les 12 derniers mois, membre depuis ${since}.`,
      `Langages : ${langs}.`,
    ].join(" "),
    style,
    defs: `<clipPath id="win"><rect width="${W}" height="${HEIGHT}" rx="18"/></clipPath>${T.defs()}`,
    body: chrome + parts.join(""),
  });
}
