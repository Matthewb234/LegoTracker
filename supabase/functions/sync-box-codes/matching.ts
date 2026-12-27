export type CatalogSet = {
  id: string;
  name: string;
  year_released: number | null;
};

export type SourceFigure = {
  name: string;
  codes: { code: string; factory: string | null }[];
};

export type SourceSeries = {
  source: string;
  key: string;
  displayName: string;
  releaseYear: number | null;
  baseSet: string | null;
  figures: SourceFigure[];
};

const STOP_WORDS = new Set(["suit", "costume", "fan", "the", "series", "and", "of"]);
const PACKAGING = /random box|complete|sealed box|tower box/i;

export const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

const tokens = (s: string) =>
  s.toLowerCase().match(/[a-z0-9]+/g)?.filter((t) => !STOP_WORDS.has(t)) ?? [];

function editDistance(a: string, b: string): number {
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0];
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const above = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
      diag = above;
    }
  }
  return prev[b.length];
}

const tokensMatch = (a: string, b: string) =>
  a === b || (a.length >= 5 && b.length >= 5 && editDistance(a, b) <= Math.max(1, Math.floor(Math.min(a.length, b.length) / 4)));

function overlap(a: string, b: string): number {
  const bt = tokens(b);
  return tokens(a).filter((t) => bt.some((u) => tokensMatch(t, u))).length;
}

const baseOf = (setId: string) => setId.split("-")[0];

export function figureSets(catalog: CatalogSet[], base: string): CatalogSet[] {
  return catalog.filter((s) => {
    const [b, suffix] = s.id.split("-");
    return b === base && Number(suffix) >= 1 && !PACKAGING.test(s.name);
  });
}

export function detectBase(series: SourceSeries, catalog: CatalogSet[]): { base: string; detectedBy: string } | null {
  if (series.baseSet && figureSets(catalog, series.baseSet).length > 0) {
    return { base: series.baseSet, detectedBy: "source" };
  }

  const wanted = normalize(series.displayName);
  const byName = catalog.filter(
    (s) => s.id.endsWith("-0") && / - Random Box$/i.test(s.name) && normalize(s.name.replace(/ - Random Box$/i, "")) === wanted,
  );
  if (byName.length === 1) return { base: baseOf(byName[0].id), detectedBy: "series_name" };

  const byNormName = new Map<string, CatalogSet[]>();
  for (const s of catalog) {
    if (!/^\d+-\d+$/.test(s.id)) continue;
    const key = normalize(s.name);
    byNormName.set(key, [...(byNormName.get(key) ?? []), s]);
  }
  const votes = new Map<string, number>();
  for (const fig of series.figures) {
    const bases = new Set(
      (byNormName.get(normalize(fig.name)) ?? [])
        .filter((s) => series.releaseYear === null || s.year_released === null || Math.abs(s.year_released - series.releaseYear) <= 1)
        .map((s) => baseOf(s.id)),
    );
    for (const b of bases) votes.set(b, (votes.get(b) ?? 0) + 1);
  }
  const ranked = [...votes.entries()].sort((a, b) => b[1] - a[1]);
  const [top, runnerUp] = ranked;
  if (top && top[1] >= Math.ceil(series.figures.length / 2) && (!runnerUp || runnerUp[1] < top[1])) {
    return { base: top[0], detectedBy: "figure_vote" };
  }
  return null;
}

export function matchFigures(figures: SourceFigure[], candidates: CatalogSet[]): Map<string, string> {
  const matched = new Map<string, string>();
  const claimed = new Set<string>();
  const open = () => figures.filter((f) => !matched.has(f.name));
  const free = () => candidates.filter((c) => !claimed.has(c.id));

  const assignUnique = (pick: (fig: SourceFigure, pool: CatalogSet[]) => CatalogSet | null) => {
    const proposals = new Map<string, SourceFigure[]>();
    for (const fig of open()) {
      const choice = pick(fig, free());
      if (choice) proposals.set(choice.id, [...(proposals.get(choice.id) ?? []), fig]);
    }
    for (const [setId, figs] of proposals) {
      if (figs.length !== 1) continue;
      matched.set(figs[0].name, setId);
      claimed.add(setId);
    }
  };

  assignUnique((fig, pool) => {
    const hits = pool.filter((c) => normalize(c.name) === normalize(fig.name));
    return hits.length === 1 ? hits[0] : null;
  });

  assignUnique((fig, pool) => {
    const scored = pool.map((c) => ({ c, score: overlap(fig.name, c.name) })).filter((x) => x.score > 0);
    scored.sort((a, b) => b.score - a.score);
    if (scored.length === 0 || (scored[1] && scored[1].score === scored[0].score)) return null;
    return scored[0].c;
  });

  const leftFigures = open();
  const leftSets = free();
  if (leftFigures.length === 1 && leftSets.length === 1) {
    matched.set(leftFigures[0].name, leftSets[0].id);
  }

  return matched;
}
