import "@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "@supabase/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Database } from "../_shared/database.types.ts";
import { type CatalogSet, detectBase, figureSets, matchFigures } from "./matching.ts";
import { loadLScan, loadMinifigScanner, type SourceResult } from "./sources.ts";

type Admin = SupabaseClient<Database>;
type SourceRow = Database["public"]["Tables"]["box_code_sources"]["Insert"];

const CATALOG_FROM_YEAR = 2022;
const PAGE = 1000;
const MIN_KEPT_SHARE = 0.5;

async function loadCatalog(db: Admin): Promise<CatalogSet[]> {
  const catalog: CatalogSet[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await db
      .from("sets")
      .select("id, name, year_released")
      .gte("year_released", CATALOG_FROM_YEAR)
      .order("id")
      .range(from, from + PAGE - 1);
    if (error) throw error;
    for (const s of data) {
      if (s.name) catalog.push({ id: s.id, name: s.name, year_released: s.year_released });
    }
    if (data.length < PAGE) return catalog;
  }
}

async function syncSource(db: Admin, result: SourceResult, catalog: CatalogSet[], now: string) {
  const report = { source: result.source, series: 0, codes: 0, unmatched: [] as string[], noSeries: [] as string[], skipped: result.skipped, applied: false };

  const { data: known, error: knownError } = await db
    .from("box_series")
    .select("series_key, base_set")
    .eq("source", result.source);
  if (knownError) throw knownError;
  const knownBase = new Map(known.map((k) => [k.series_key, k.base_set]));

  const rows: SourceRow[] = [];
  for (const series of result.series) {
    let base = knownBase.get(series.key) ?? null;
    if (!base) {
      const detected = detectBase(series, catalog);
      if (!detected) {
        report.noSeries.push(`${series.key} (${series.displayName})`);
        continue;
      }
      base = detected.base;
      const { error } = await db.from("box_series").upsert({
        source: result.source,
        series_key: series.key,
        base_set: base,
        display_name: series.displayName,
        detected_by: detected.detectedBy,
        updated_at: now,
      }, { onConflict: "source,series_key" });
      if (error) throw error;
    }

    const matches = matchFigures(series.figures, figureSets(catalog, base));
    for (const fig of series.figures) {
      const setId = matches.get(fig.name) ?? null;
      if (!setId) report.unmatched.push(`${series.key}: ${fig.name}`);
      for (const { code, factory } of fig.codes) {
        rows.push({ code, source: result.source, base_set: base, set_id: setId, source_name: fig.name, factory, updated_at: now });
      }
    }
    report.series++;
  }

  const { count: existing, error: countError } = await db
    .from("box_code_sources")
    .select("code", { count: "exact", head: true })
    .eq("source", result.source);
  if (countError) throw countError;

  report.codes = rows.length;
  if (existing && rows.length < existing * MIN_KEPT_SHARE) {
    report.skipped.push(`kept last good data: this run found ${rows.length} codes, down from ${existing}`);
    return report;
  }

  for (let i = 0; i < rows.length; i += PAGE) {
    const { error } = await db.from("box_code_sources").upsert(rows.slice(i, i + PAGE), { onConflict: "code,source" });
    if (error) throw error;
  }

  const { error: deleteError } = await db
    .from("box_code_sources")
    .delete()
    .eq("source", result.source)
    .lt("updated_at", now);
  if (deleteError) throw deleteError;

  report.applied = true;
  return report;
}

export default {
  fetch: withSupabase<Database>({ auth: "secret:*" }, async (_req, ctx) => {
    const db = ctx.supabaseAdmin;
    const now = new Date().toISOString();
    try {
      const catalog = await loadCatalog(db);
      const loaded = await Promise.allSettled([loadLScan(), loadMinifigScanner()]);

      const reports = [];
      const failures = [];
      for (const outcome of loaded) {
        if (outcome.status === "fulfilled") {
          reports.push(await syncSource(db, outcome.value, catalog, now));
        } else {
          failures.push(String(outcome.reason?.message ?? outcome.reason));
        }
      }

      const summary = { ran_at: now, catalog_sets: catalog.length, sources: reports, failed_sources: failures };
      const { error } = await db.from("box_code_sync_runs").insert({ summary });
      if (error) throw error;

      return Response.json(summary);
    } catch (err) {
      console.error(err);
      return Response.json({ error: String((err as Error)?.message ?? err) }, { status: 500 });
    }
  }),
};
