import "@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "@supabase/server";
import { Database } from '../_shared/database.types.ts';
import { loadCsv } from '../_shared/rebrickableCsv.ts';

const BATCH_SIZE = 1000;

const toNumber = (value: string) => {
  const n = Number(value);
  return value !== "" && Number.isFinite(n) ? n : null;
};

export default {
  fetch: withSupabase<Database>({ auth: "secret:*" }, async (_req, ctx) => {
    try {
      const [themeRows, setRows] = await Promise.all([loadCsv("themes"), loadCsv("sets")]);

      const themesById = new Map(themeRows.map((t) => [Number(t.id), t]));
      const topThemeOf = (themeId: number) => {
        let theme = themesById.get(themeId);
        while (theme?.parent_id) theme = themesById.get(Number(theme.parent_id));
        return theme ? { id: Number(theme.id), name: theme.name } : null;
      };

      const topThemes = themeRows
        .filter((t) => !t.parent_id)
        .map((t) => ({ id: Number(t.id), name: t.name }));

      const { error: themesError } = await ctx.supabaseAdmin.from("themes").upsert(topThemes, { onConflict: "id" });
      if (themesError) throw themesError;

      const syncedAt = new Date().toISOString();
      const sets = setRows.map((s) => {
        const top = topThemeOf(Number(s.theme_id));
        return {
          id: s.set_num,
          name: s.name,
          year_released: toNumber(s.year),
          piece_count: toNumber(s.num_parts),
          image_url: s.img_url || null,
          theme: top?.name ?? null,
          theme_id: top?.id ?? null,
          last_synced: syncedAt,
        };
      });

      for (let i = 0; i < sets.length; i += BATCH_SIZE) {
        const { error } = await ctx.supabaseAdmin
          .from("sets")
          .upsert(sets.slice(i, i + BATCH_SIZE), { onConflict: "id" });
        if (error) throw error;
      }

      return Response.json({ themes: topThemes.length, sets: sets.length, synced_at: syncedAt });
    } catch (err) {
      console.error(err);
      return Response.json({ error: String((err as Error)?.message ?? err) }, { status: 500 });
    }
  })
};
