// Chiffres GitHub publics, relus à chaque build (API GraphQL).

const QUERY = `query($login: String!, $after: String) {
  user(login: $login) {
    createdAt
    contributionsCollection { contributionCalendar { totalContributions } }
    repositories(first: 100, after: $after, ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC) {
      totalCount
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

export async function fetchStats(login, token) {
  if (!token) {
    throw new Error(
      "GITHUB_TOKEN manquant. En local : GITHUB_TOKEN=$(gh auth token) npm run build:live",
    );
  }
  const nodes = [];
  let user;
  let after = null;
  do {
    const res = await fetch("https://api.github.com/graphql", {
      method: "POST",
      headers: {
        Authorization: `bearer ${token}`,
        "Content-Type": "application/json",
        "User-Agent": "profile-readme-build",
      },
      body: JSON.stringify({ query: QUERY, variables: { login, after } }),
    });
    if (!res.ok) throw new Error(`API GitHub : HTTP ${res.status}`);
    const json = await res.json();
    if (json.errors) throw new Error(`API GitHub : ${json.errors.map((e) => e.message).join(" ; ")}`);
    user = json.data.user;
    nodes.push(...user.repositories.nodes);
    const page = user.repositories.pageInfo;
    after = page.hasNextPage ? page.endCursor : null;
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
    repos: user.repositories.totalCount,
    contributions: user.contributionsCollection.contributionCalendar.totalContributions,
    createdAt: new Date(user.createdAt),
    languages: entries.map(([name], i) => ({ name, pct: pcts[i] })),
  };
}
