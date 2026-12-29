import "@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "@supabase/server";
import { Database } from "../_shared/database.types.ts";
import { loadCsv } from "../_shared/rebrickableCsv.ts";
import { buildMinifigCatalog } from "./catalog.ts";

const BATCH_SIZE = 1000;

export default {
  fetch: withSupabase<Database>({ auth: "secret:*" }, async (_req, ctx) => {
    try {
      const [minifigRows, inventoryRows, inventoryMinifigRows] = await Promise.all([
        loadCsv("minifigs"),
        loadCsv("inventories"),
        loadCsv("inventory_minifigs"),
      ]);

      const { minifigs, setMinifigs } = buildMinifigCatalog(minifigRows, inventoryRows, inventoryMinifigRows);
      if (!minifigs.length || !setMinifigs.length) {
        throw new Error("Rebrickable returned no minifigure data");
      }

      const syncedAt = new Date().toISOString();

      for (let i = 0; i < minifigs.length; i += BATCH_SIZE) {
        const batch = minifigs.slice(i, i + BATCH_SIZE).map((m) => ({ ...m, last_synced: syncedAt }));
        const { error } = await ctx.supabaseAdmin.from("minifigs").upsert(batch, { onConflict: "id" });
        if (error) throw error;
      }

      for (let i = 0; i < setMinifigs.length; i += BATCH_SIZE) {
        const batch = setMinifigs.slice(i, i + BATCH_SIZE).map((m) => ({ ...m, last_synced: syncedAt }));
        const { error } = await ctx.supabaseAdmin
          .from("set_minifigs")
          .upsert(batch, { onConflict: "set_id,minifig_id" });
        if (error) throw error;
      }

      const { error: staleLinksError } = await ctx.supabaseAdmin
        .from("set_minifigs").delete().lt("last_synced", syncedAt);
      if (staleLinksError) throw staleLinksError;

      const { error: staleMinifigsError } = await ctx.supabaseAdmin
        .from("minifigs").delete().lt("last_synced", syncedAt);
      if (staleMinifigsError) throw staleMinifigsError;

      const { error: countsError } = await ctx.supabaseAdmin.rpc("refresh_minifig_counts");
      if (countsError) throw countsError;

      return Response.json({ minifigs: minifigs.length, set_minifigs: setMinifigs.length, synced_at: syncedAt });
    } catch (err) {
      console.error(err);
      return Response.json({ error: String((err as Error)?.message ?? err) }, { status: 500 });
    }
  }),
};
