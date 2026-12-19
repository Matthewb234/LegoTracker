import "@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "@supabase/server";
import { Database } from '../_shared/database.types.ts';
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

type RebrickableTheme = { id: number; parent_id: number | null; name: string };

class RebrickableError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function rebrickable<T>(path: string): Promise<T> {
  const res = await fetch(`https://rebrickable.com/api/v3/lego/${path}`, {
    headers: {
      Authorization: `key ${Deno.env.get('REBRICKABLE_KEY')}`
    }
  });
  if (!res.ok) {
    throw new RebrickableError(res.status, res.statusText);
  }
  return await res.json();
}

async function resolveTopTheme(admin: SupabaseClient<Database>, themeId: number) {
  const { data: known, error } = await admin.from('themes').select('id, name').eq('id', themeId).maybeSingle();
  if (error) {
    throw error
  }
  if (known) {
    return known;
  }

  let theme = await rebrickable<RebrickableTheme>(`themes/${themeId}/`);
  while (theme.parent_id !== null) {
    theme = await rebrickable<RebrickableTheme>(`themes/${theme.parent_id}/`);
  }

  const { data: inserted, error: insertError } = await admin.from('themes').upsert(
    { id: theme.id, name: theme.name },
    { onConflict: 'id' }
  ).select('id, name').single();
  if (insertError) {
    throw insertError
  }
  return inserted;
}

async function fetchAndStoreSet(normalizedSetNum: string) {
  const setData = await rebrickable<Record<string, unknown>>(`sets/${normalizedSetNum}/`);

  const SUPABASE_SECRET_KEYS = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')!)
  const supabaseAdmin = createClient<Database>(
    Deno.env.get('SUPABASE_URL')!,
    SUPABASE_SECRET_KEYS['default']
  )

  const topTheme = await resolveTopTheme(supabaseAdmin, Number(setData['theme_id']));

  const { data: insertedData, error: insertError} = await supabaseAdmin.from('sets').upsert(
  {
    id: normalizedSetNum,
    name: setData['name'] as string,
    theme: topTheme.name,
    theme_id: topTheme.id,
    piece_count: setData['num_parts'] as number,
    year_released: setData['year'] as number,
    image_url: setData['set_img_url'] as string | null
  },
  {
    onConflict: 'id'
  }).select('*').single();
  if (insertError) {
    throw insertError
  }
  return Response.json({
    data: insertedData
  });
}

export default {
  fetch: withSupabase<Database>({ auth: ["user"] }, async (req, ctx) => {
    try {
      const { setNum } = await req.json();
      if (!setNum) return Response.json({ error: 'setNum is required' }, { status: 400 });
      const normalizedSetNum = String(setNum).includes('-') ? String(setNum) : `${setNum}-1`;
      const { data, error } = await ctx.supabase.from('sets').select('*').eq('id', normalizedSetNum).maybeSingle();
      if (error) {
        throw error
      }

      if (data && data.theme_id !== null) {
        return Response.json({
          data
        });
      }

      try {
        return await fetchAndStoreSet(normalizedSetNum);
      } catch (err) {
        if (data) {
          return Response.json({
            data
          });
        }
        throw err;
      }
    } catch (err) {
      if (err instanceof RebrickableError) {
        return Response.json({ error: err.message }, { status: err.status })
      }
      return Response.json({ error: String(err) }, { status: 500 })
    }
  })
};
