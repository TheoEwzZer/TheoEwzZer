// Génère les visuels du README de profil dans assets/.
//
//   npm run build:static   en-tête, titres, footer, captures (à relancer quand un texte change)
//   npm run build:live     carte neofetch avec les chiffres GitHub du jour
//   npm run build          les deux
//
// build:live lit l'API GitHub : en local, `GITHUB_TOKEN=$(gh auth token) npm run build:live`.
// En CI, le workflow .github/workflows/profile.yml le relance chaque nuit.
import { mkdir, writeFile, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { LOGIN, cases, headings } from "./content.mjs";
import { renderHeader } from "./render/header.mjs";
import { renderHeading } from "./render/heading.mjs";
import { renderFooter } from "./render/footer.mjs";
import { renderNeofetch } from "./render/neofetch.mjs";
import { fetchStats } from "./lib/github.mjs";

const ASSETS = new URL("../assets/", import.meta.url);
const THEMES = ["light", "dark"];
const mode = process.argv[2] ?? "all";

/** Écrit seulement si le contenu change (pas de commit vide en CI). */
async function write(name, content) {
  const url = new URL(name, ASSETS);
  const previous = await readFile(url, "utf8").catch(() => null);
  if (previous === content) return;
  await writeFile(url, content);
  console.log(`  ${name.padEnd(28)} ${(Buffer.byteLength(content) / 1024).toFixed(1)} Ko`);
}

async function buildStatic() {
  console.log("Visuels statiques");
  await mkdir(new URL("cases/", ASSETS), { recursive: true });
  for (const theme of THEMES) {
    await write(`header-${theme}.svg`, renderHeader(theme));
    for (const [key, h] of Object.entries(headings)) {
      await write(`heading-${key}-${theme}.svg`, renderHeading(theme, h));
    }
  }
  await write("footer.svg", renderFooter());

  // sharp n'est utile qu'ici : import différé pour que la CI (build:live) s'en passe.
  const { renderCase } = await import("./render/cases.mjs");
  for (const c of cases) {
    const src = fileURLToPath(new URL(`sources/${c.slug}.webp`, import.meta.url));
    const out = fileURLToPath(new URL(`cases/${c.slug}.webp`, ASSETS));
    await renderCase(c, src, out);
    console.log(`  cases/${c.slug}.webp`);
  }
}

async function buildLive() {
  console.log("Carte neofetch");
  const stats = await fetchStats(LOGIN, {
    token: process.env.GITHUB_TOKEN || process.env.GH_TOKEN,
    // Secret vide en CI quand PROFILE_TOKEN n'existe pas : on l'ignore.
    privateToken: process.env.PROFILE_TOKEN || undefined,
  });
  console.log(`  ${stats.privateNote}`);
  console.log(
    `  ${stats.repos} publics + ${stats.privateRepos} privés · ${stats.contributions} contributions · ${stats.languages.map((l) => `${l.name} ${l.pct}%`).join(", ")}`,
  );
  for (const theme of THEMES) {
    await write(`neofetch-${theme}.svg`, renderNeofetch(theme, stats));
  }
}

await mkdir(ASSETS, { recursive: true });
if (mode === "static" || mode === "all") await buildStatic();
if (mode === "live" || mode === "all") await buildLive();
