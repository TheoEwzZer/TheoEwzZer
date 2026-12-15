// Chiffres GitHub, relus à chaque build (API GraphQL).
//
// Deux jetons, deux rôles :
// - token (GITHUB_TOKEN du workflow) : vue publique du profil. Contributions
//   = exactement le calendrier affiché sur github.com/TheoEwzZer, langages du
//   code public (vérifiable par les visiteurs).
// - privateToken (secret PROFILE_TOKEN, lecture seule, optionnel) : sert
//   uniquement à compter les dépôts privés. Un jeton fine-grained ne voit pas
//   les contributions privées faites dans des organisations : on ne lui confie
//   donc pas le calendrier.
// Aucun nom de dépôt privé n'est jamais affiché, seulement des totaux.

/**
 * Langages calculés sur le code public seulement (vérifiable par les visiteurs).
 * Passer à true pour y inclure les dépôts privés visibles par privateToken.
 */
const LANGUAGES_INCLUDE_PRIVATE = false;

const PROFILE_QUERY = `query($login: String!) {
  user(login: $login) {
    createdAt
    contributionsCollection { contributionCalendar { totalContributions } }
    publicRepos: repositories(ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC) { totalCount }
  }
}`;

// Avec un jeton personnel, on interroge `viewer` (le propriétaire du jeton) :
// c'est la requête standard pour ses propres dépôts privés.
const PRIVATE_QUERY = `query {
  viewer {
    login
    privateRepos: repositories(ownerAffiliations: OWNER, isFork: false, privacy: PRIVATE) { totalCount }
  }
}`;

const LANGUAGES_QUERY = `query($login: String!, $after: String) {
  user(login: $login) {
    repositories(first: 100, after: $after, ownerAffiliations: OWNER, isFork: false${LANGUAGES_INCLUDE_PRIVATE ? "" : ", privacy: PUBLIC"}) {
      pageInfo { hasNextPage endCursor }
      nodes { languages(first: 20, orderBy: { field: SIZE, direction: DESC }) { edges { size node { name } } } }
    }
  }
}`;

/** Langages de balisage, de build ou générés : exclus du classement. */
const IGNORED = new Set([
  "HTML", "CSS", "SCSS", "Less", "Makefile", "CMake", "Shell", "PowerShell",
  "Batchfile", "Dockerfile", "Inno Setup", "Procfile", "Jupyter Notebook",
  "ShaderLab", "HLSL", "Nix", "MDX",
]);

/** Pourcentages entiers dont la somme fait 100 (méthode du plus fort reste). */
function percentages(values) {
  const total = values.reduce((a, b) => a + b, 0);
  const raw = values.map((v) => (v / total) * 100);
  const floored = raw.map(Math.floor);
  let rest = 100 - floored.reduce((a, b) => a + b, 0);
  raw
    .map((v, i) => ({ i, frac: v - Math.floor(v) }))
    .sort((a, b) => b.frac - a.frac)
    .forEach(({ i }) => {
      if (rest-- > 0) floored[i] += 1;
    });
  return floored;
}

async function gql(token, query, variables) {
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      Authorization: `bearer ${token}`,
      "Content-Type": "application/json",
      "User-Agent": "profile-readme-build",
    },
    body: JSON.stringify({ query, variables }),
  });
  if (!res.ok) throw new Error(`API GitHub : HTTP ${res.status}`);
  const json = await res.json();
  if (json.errors) throw new Error(`API GitHub : ${json.errors.map((e) => e.message).join(" ; ")}`);
  return json.data.user ?? json.data.viewer;
}

/**
 * Dépôts privés vus par le jeton personnel, avec un diagnostic lisible dans
 * les logs de la CI (jamais le jeton lui-même).
 */
async function countPrivate(login, privateToken) {
  if (!privateToken) {
    return { count: 0, note: "PROFILE_TOKEN absent : dépôts publics seulement" };
  }
  const viewer = await gql(privateToken, PRIVATE_QUERY, {});
  if (viewer.login.toLowerCase() !== login.toLowerCase()) {
    return { count: 0, note: `Le jeton personnel appartient à ${viewer.login}, pas à ${login} : ignoré` };
  }
  // REST d'abord : GET /user/repos est documenté pour les jetons fine-grained
  // (permission Metadata en lecture). GraphQL sert de second avis dans le log.
  const rest = await countPrivateRest(privateToken);
  const graphql = viewer.privateRepos.totalCount;
  const count = Math.max(rest, graphql);
  const detail = `REST ${rest}, GraphQL ${graphql}`;
  return {
    count,
    note:
      count > 0
        ? `Jeton personnel valide (${viewer.login}) : ${count} dépôts privés visibles (${detail})`
        : `Jeton personnel valide (${viewer.login}) mais 0 dépôt privé visible (${detail}) : régler « Repository access » sur « All repositories »`,
  };
}

/** Dépôts privés (hors forks) dont le propriétaire du jeton est le titulaire. */
async function countPrivateRest(token) {
  let count = 0;
  for (let page = 1; ; page++) {
    const res = await fetch(
      `https://api.github.com/user/repos?visibility=private&affiliation=owner&per_page=100&page=${page}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/vnd.github+json",
          "X-GitHub-Api-Version": "2022-11-28",
          "User-Agent": "profile-readme-build",
        },
      },
    );
    if (!res.ok) throw new Error(`API GitHub (REST) : HTTP ${res.status}`);
    const repos = await res.json();
    count += repos.filter((r) => !r.fork).length;
    if (repos.length < 100) return count;
  }
}

/**
 * @param {string} login
 * @param {{token?: string, privateToken?: string}} tokens
 */
export async function fetchStats(login, { token, privateToken } = {}) {
  if (!token) {
    throw new Error(
      "GITHUB_TOKEN manquant. En local : GITHUB_TOKEN=$(gh auth token) npm run build:live",
    );
  }
  const strongest = privateToken || token;

  const profile = await gql(token, PROFILE_QUERY, { login });
  // En local, GITHUB_TOKEN=$(gh auth token) est déjà un jeton personnel.
  const priv = await countPrivate(login, privateToken || (process.env.CI ? undefined : token));

  const nodes = [];
  const langToken = LANGUAGES_INCLUDE_PRIVATE ? strongest : token;
  let after = null;
  do {
    const { repositories } = await gql(langToken, LANGUAGES_QUERY, { login, after });
    nodes.push(...repositories.nodes);
    after = repositories.pageInfo.hasNextPage ? repositories.pageInfo.endCursor : null;
  } while (after);

  const bytes = new Map();
  for (const repo of nodes) {
    for (const { size, node } of repo.languages.edges) {
      if (!IGNORED.has(node.name)) bytes.set(node.name, (bytes.get(node.name) ?? 0) + size);
    }
  }
  const sorted = [...bytes].sort((a, b) => b[1] - a[1]);
  const top = sorted.slice(0, 5);
  const others = sorted.slice(5).reduce((sum, [, v]) => sum + v, 0);
  const entries = others > 0 ? [...top, ["Autres", others]] : top;
  const pcts = percentages(entries.map(([, v]) => v));

  return {
    repos: profile.publicRepos.totalCount,
    privateRepos: priv.count,
    privateNote: priv.note,
    contributions: profile.contributionsCollection.contributionCalendar.totalContributions,
    createdAt: new Date(profile.createdAt),
    languages: entries.map(([name], i) => ({ name, pct: pcts[i] })),
  };
}
