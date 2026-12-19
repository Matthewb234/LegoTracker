import "@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "@supabase/server";
import { Database } from '../_shared/database.types.ts';
import { rebrickable, RebrickableError } from '../_shared/rebrickable.ts';

type RebrickableSet = {
  set_num: string;
  name: string;
  year: number;
  num_parts: number;
  set_img_url: string | null;
};

const MAX_RESULTS = 5;

export default {
  fetch: withSupabase<Database>({ auth: ["user"] }, async (req) => {
    try {
      const { query } = await req.json();
      const term = String(query ?? '').trim();
      if (term.length < 3) {
        return Response.json({ data: [] });
      }

      const { results } = await rebrickable<{ results: RebrickableSet[] }>(
        `sets/?search=${encodeURIComponent(term)}&page_size=${MAX_RESULTS}`
      );

      return Response.json({
        data: results.map((set) => ({
          id: set.set_num,
          name: set.name,
          year_released: set.year,
          piece_count: set.num_parts,
          image_url: set.set_img_url
        }))
      });
    } catch (err) {
      if (err instanceof RebrickableError) {
        return Response.json({ error: err.message }, { status: err.status })
      }
      return Response.json({ error: String(err) }, { status: 500 })
    }
  })
};
