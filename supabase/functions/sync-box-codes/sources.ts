import type { SourceFigure, SourceSeries } from "./matching.ts";

const LSCAN_LIST = "https://api.github.com/repos/le0pard/lego-scanner/contents/src/lib/data";
const LSCAN_RAW = "https://raw.githubusercontent.com/le0pard/lego-scanner/main/src/lib/data/";
const MINIFIG_SCANNER_RAW = "https://raw.githubusercontent.com/littleGex/minifig-scanner/main/series.js";

const HEADERS = { "User-Agent": "box-code-sync", Accept: "application/json" };
const CODE = /^\d{7}$/;
const FACTORY = /^[A-Z]$/;

export type SourceResult = {
  source: string;
  series: SourceSeries[];
  skipped: string[];
};

async function fetchText(url: string): Promise<string> {
  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) throw new Error(`${url}: ${res.status} ${res.statusText}`);
  return await res.text();
}

const isString = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0;

function dropDuplicateCodes(series: SourceSeries, skipped: string[]): SourceSeries {
  const owners = new Map<string, Set<string>>();
  for (const fig of series.figures) {
    for (const { code } of fig.codes) owners.set(code, (owners.get(code) ?? new Set()).add(fig.name));
  }
  const clashing = new Set([...owners].filter(([, names]) => names.size > 1).map(([code]) => code));
  for (const code of clashing) skipped.push(`${series.source}/${series.key}: code ${code} is given to more than one figure`);
  return {
    ...series,
    figures: series.figures.map((f) => ({ ...f, codes: f.codes.filter((c) => !clashing.has(c.code)) })),
  };
}

function parseLScanFile(key: string, raw: unknown, skipped: string[]): SourceSeries | null {
  const data = raw as Record<string, unknown>;
  if (!data || !isString(data.displayName) || !Array.isArray(data.minifigures)) {
    skipped.push(`lscan/${key}: unexpected file shape`);
    return null;
  }
  const figures: SourceFigure[] = [];
  for (const m of data.minifigures as Record<string, unknown>[]) {
    if (!m || !isString(m.name) || !Array.isArray(m.identifiers)) {
      skipped.push(`lscan/${key}: figure with unexpected shape`);
      continue;
    }
    const codes = (m.identifiers as Record<string, unknown>[])
      .filter((i) => i && typeof i.code === "string" && CODE.test(i.code))
      .map((i) => ({
        code: i.code as string,
        factory: typeof i.factory === "string" && FACTORY.test(i.factory) ? i.factory : null,
      }));
    if (codes.length !== m.identifiers.length) skipped.push(`lscan/${key}: ${m.name} has malformed codes`);
    figures.push({ name: m.name.trim(), codes });
  }
  return {
    source: "lscan",
    key,
    displayName: data.displayName.trim(),
    releaseYear: typeof data.releaseYear === "number" ? data.releaseYear : null,
    baseSet: null,
    figures,
  };
}

export async function loadLScan(): Promise<SourceResult> {
  const skipped: string[] = [];
  const listing = JSON.parse(await fetchText(LSCAN_LIST)) as { name?: unknown; type?: unknown }[];
  if (!Array.isArray(listing)) throw new Error("lscan: unexpected directory listing");

  const files = listing
    .map((f) => f.name)
    .filter((name): name is string => typeof name === "string" && /^[a-z0-9-]+\.json$/.test(name));

  const series: SourceSeries[] = [];
  for (const file of files) {
    const key = file.replace(/\.json$/, "");
    try {
      const parsed = parseLScanFile(key, JSON.parse(await fetchText(LSCAN_RAW + file)), skipped);
      if (parsed) series.push(dropDuplicateCodes(parsed, skipped));
    } catch (err) {
      skipped.push(`lscan/${key}: ${(err as Error).message}`);
    }
  }
  return { source: "lscan", series, skipped };
}

const SERIES_START = /\{\s*key:\s*"([a-z0-9-]+)",\s*name:\s*"([^"\\]+)",\s*set:\s*"(\d+)"/g;
const FIGURE = /\{\s*id:\s*"[^"\\]+",\s*name:\s*"([^"\\]+)",(?:\s*extra:\s*"[^"\\]*",)?\s*codes:\s*\[([^\]]*)\]\s*\}/g;

export async function loadMinifigScanner(): Promise<SourceResult> {
  const skipped: string[] = [];
  const text = await fetchText(MINIFIG_SCANNER_RAW);

  const starts = [...text.matchAll(SERIES_START)];
  const series: SourceSeries[] = [];
  starts.forEach((start, i) => {
    const block = text.slice(start.index, starts[i + 1]?.index ?? text.length);
    const figures: SourceFigure[] = [...block.matchAll(FIGURE)].map((f) => {
      const raw = [...f[2].matchAll(/"([^"]*)"/g)].map((c) => c[1]);
      const codes = raw.filter((c) => CODE.test(c)).map((code) => ({ code, factory: null }));
      if (codes.length !== raw.length) skipped.push(`minifig-scanner/${start[1]}: ${f[1]} has malformed codes`);
      return { name: f[1].trim(), codes };
    });
    if (figures.length === 0) {
      skipped.push(`minifig-scanner/${start[1]}: no figures found`);
      return;
    }
    series.push(dropDuplicateCodes({
      source: "minifig-scanner",
      key: start[1],
      displayName: start[2].trim(),
      releaseYear: null,
      baseSet: start[3],
      figures,
    }, skipped));
  });

  if (series.length === 0) throw new Error("minifig-scanner: no series found");
  return { source: "minifig-scanner", series, skipped };
}
