// Bannière d'en-tête : le hero de theofabiano.com, en clair (cream) ou sombre (ink).
import { header as H } from "../content.mjs";
import { Type } from "../lib/type.mjs";
import { THEMES, glow, grainFilter, svgDoc, REDUCED_MOTION } from "../lib/svg.mjs";

const W = 1200;
const P = 64;

export function renderHeader(themeName) {
  const t = THEMES[themeName];
  const T = new Type();
  const parts = [];

  // — Ligne du haut : signature mono + pastille de disponibilité.
  const topY = 78;
  parts.push(
    T.text("monoBold", H.label.toUpperCase(), {
      x: P, y: topY, size: 13, tracking: 0.14, fill: t.muted,
    }),
  );

  const bSize = 15;
  const badgeW1 = T.measure("sansBold", H.badge, bSize);
  const badgeW2 = T.measure("sans", H.badgeAside, bSize);
  const badgeW = 10 + 28 + 12 + badgeW1 + 16 + 1 + 16 + badgeW2 + 22;
  const bx = W - P - badgeW;
  const by = topY - 26;
  const dotX = bx + 10 + 14;
  const dotY = by + 20;
  parts.push(
    `<g class="fade">`,
    `<rect x="${bx}" y="${by}" width="${badgeW.toFixed(1)}" height="40" rx="20" fill="${t.badgeBg}" stroke="${t.border}"/>`,
    `<circle cx="${dotX}" cy="${dotY}" r="14" fill="${t.sage}" fill-opacity="0.15"/>`,
    `<circle class="pulse" cx="${dotX}" cy="${dotY}" r="4" fill="${t.sage}"/>`,
    `<circle cx="${dotX}" cy="${dotY}" r="4" fill="${t.sage}"/>`,
    T.text("sansBold", H.badge, { x: bx + 50, y: by + 25.5, size: bSize, fill: t.fg }),
    `<rect x="${(bx + 50 + badgeW1 + 16).toFixed(1)}" y="${by + 12}" width="1" height="16" fill="${t.line}"/>`,
    T.text("sans", H.badgeAside, { x: bx + 50 + badgeW1 + 33, y: by + 25.5, size: bSize, fill: t.muted }),
    `</g>`,
  );

  // — Titre : trois lignes qui remontent depuis un masque, comme sur le site.
  const size = 100;
  const lead = 94;
  const tracking = -0.035;
  const firstBase = 214;
  const clips = [];
  H.title.forEach((line, i) => {
    const y = firstBase + i * lead;
    const runs = line.map((r) => ({
      key: r.em ? "serifItalic" : "serif",
      text: r.text,
      fill: r.em ? t.italic : t.fg,
    }));
    clips.push(
      `<clipPath id="l${i}"><rect x="0" y="${y - size * 0.98}" width="${W}" height="${size * 1.26}"/></clipPath>`,
    );
    parts.push(
      `<g clip-path="url(#l${i})"><g class="rise d${i}">`,
      T.runs(runs, { x: P - 4, y, size, tracking }),
      `</g></g>`,
    );
  });

  // — Filet, puis texte d'intro à gauche et domaines + site à droite.
  const ruleY = firstBase + 2 * lead + 52;
  parts.push(`<rect x="${P}" y="${ruleY}" width="${W - 2 * P}" height="1" fill="${t.line}"/>`);

  const introSize = 19;
  const introLines = T.wrap("sans", H.intro, introSize, 620);
  const introTop = ruleY + 44;
  const introLead = 30;
  parts.push(`<g class="fade">`);
  introLines.forEach((l, i) =>
    parts.push(T.text("sans", l, { x: P, y: introTop + i * introLead, size: introSize, fill: t.muted })),
  );
  parts.push(
    T.text("monoBold", H.domains.toUpperCase(), {
      x: W - P, y: introTop - 1, size: 12.5, tracking: 0.12, fill: t.muted, anchor: "end",
    }),
    T.runs(
      [
        { key: "monoBold", text: "theofabiano.com ", fill: t.accentText },
        { key: "monoBold", text: "↗", fill: t.accentText },
      ],
      { x: W - P, y: introTop + introLead, size: 17, anchor: "end" },
    ),
    `</g>`,
  );

  const HEIGHT = introTop + (introLines.length - 1) * introLead + 58;

  // — Fond : carte arrondie, lumières chaudes statiques, grain papier.
  const warm = glow("gw", { cx: W * 0.85, cy: HEIGHT * 0.08, rx: W * 0.6, ry: HEIGHT * 0.62, color: t.lightWarm });
  const cool = glow("gc", { cx: 0, cy: HEIGHT, rx: W * 0.45, ry: HEIGHT * 0.5, color: t.lightCool });
  const background = [
    `<g clip-path="url(#card)">`,
    `<rect width="${W}" height="${HEIGHT}" fill="${t.bg}"/>`,
    warm.shape,
    cool.shape,
    `<rect width="${W}" height="${HEIGHT}" filter="url(#grain)" opacity="${t.grain}"/>`,
    `</g>`,
    `<rect x="0.75" y="0.75" width="${W - 1.5}" height="${HEIGHT - 1.5}" rx="27.25" fill="none" stroke="${t.border}" stroke-width="1.5"/>`,
  ].join("");

  const style = [
    ".rise{animation:rise 1.15s cubic-bezier(.16,1,.3,1) both}",
    ".d1{animation-delay:.09s}.d2{animation-delay:.18s}",
    "@keyframes rise{from{transform:translateY(118px)}to{transform:none}}",
    ".fade{animation:fade .9s .45s ease-out both}",
    "@keyframes fade{from{opacity:0}}",
    ".pulse{transform-box:fill-box;transform-origin:center;animation:pulse 2.4s ease-out infinite}",
    "@keyframes pulse{from{transform:scale(1);opacity:.6}to{transform:scale(3.2);opacity:0}}",
    REDUCED_MOTION,
  ].join("");

  return svgDoc({
    width: W,
    height: HEIGHT,
    title: "Théo Fabiano — Développeur freelance",
    desc: `Votre idée, réalisée de A à Z par une seule personne. ${H.intro}`,
    style,
    defs: [
      `<clipPath id="card"><rect width="${W}" height="${HEIGHT}" rx="28"/></clipPath>`,
      ...clips,
      warm.def,
      cool.def,
      grainFilter(),
      T.defs(),
    ].join(""),
    body: background + parts.join(""),
  });
}
