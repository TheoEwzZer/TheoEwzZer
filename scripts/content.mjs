// Textes des visuels. Source de vérité : theofabiano.com (src/lib/data.ts) —
// uniquement des faits vérifiables, jamais de métrique inventée.

export const LOGIN = "TheoEwzZer";
export const SITE = "theofabiano.com";

export const header = {
  label: "Théo Fabiano — Développeur freelance",
  badge: "Disponible pour de nouveaux projets",
  badgeAside: "Réponse sous 24 h",
  // Le titre du hero du site, ligne par ligne. `em` = italique terracotta.
  title: [
    [{ text: "Votre idée," }],
    [{ text: "réalisée " }, { text: "de A à Z", em: true }],
    [{ text: "par une seule personne." }],
  ],
  intro:
    "Développeur freelance ultra-polyvalent. Du site web au jeu vidéo, de l'app mobile au logiciel sur mesure : je conçois et je construis.",
  domains: "Web · Mobile · Jeux vidéo · 3D · IA",
};

/** Titres de section (repris du système SectionHeading du site). */
export const headings = {
  cases: {
    index: "01",
    eyebrow: "Réalisations",
    title: [{ text: "Quatre projets, " }, { text: "quatre univers.", em: true }],
  },
  archive: {
    index: "02",
    eyebrow: "Et aussi, en open source",
    title: [{ text: "Le reste " }, { text: "de l'atelier.", em: true }],
  },
  journey: {
    index: "03",
    eyebrow: "Parcours",
    title: [{ text: "Le chemin, " }, { text: "jusqu'ici.", em: true }],
  },
};

export const footer = {
  index: "04",
  eyebrow: "Contact",
  title: [{ text: "Une idée à " }, { text: "concrétiser ?", em: true }],
  sub: "Écrivez-moi : je réponds sous 24 h, avec des mots simples.",
  left: SITE,
  right: "Conçu et développé de A à Z",
};

/** Fiche neofetch : lignes fixes (les chiffres GitHub sont ajoutés au build). */
export const neofetch = {
  user: "theo",
  host: "fabiano",
  about: [
    ["Rôle", "Développeur fullstack freelance"],
    ["Formation", "Epitech · Bac+5 · Ingénierie logicielle"],
    ["Échange", "Université Laval, Québec · 2025-2026"],
    ["En ce moment", "Base for Music · Full Stack (stage)"],
    ["Domaines", "Web · Mobile · Jeux vidéo · 3D · IA"],
    ["Stack", "Next.js · NestJS · FastAPI · Unreal · Unity"],
  ],
};

/** Cas phares : cadre « faux navigateur » comme sur le site. */
export const cases = [
  { slug: "calepio", url: "calepio.fr" },
  { slug: "conteo", url: "conteo.xyz" },
  { slug: "seizen", url: "seizen — client de jeu" },
  { slug: "scenelab", url: "github.com/TheoEwzZer/SceneLab" },
];
