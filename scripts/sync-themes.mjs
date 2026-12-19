import { createClient } from "@supabase/supabase-js";
import { gunzipSync } from "node:zlib";

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;
const dryRun = process.argv.includes("--dry-run");
const all = process.argv.includes("--all");

if (!url || !key) {
    console.error("Set SUPABASE_URL and SUPABASE_SECRET_KEY before running.");
    process.exit(1);
}

const supabase = createClient(url, key, { auth: { persistSession: false } });

function parseCsv(text) {
    const rows = [];
    let row = [];
    let field = "";
    let quoted = false;
    for (let i = 0; i < text.length; i++) {
        const c = text[i];
        if (quoted) {
            if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
            else if (c === '"') quoted = false;
            else field += c;
        } else if (c === '"') {
            quoted = true;
        } else if (c === ",") {
            row.push(field);
            field = "";
        } else if (c === "\n" || c === "\r") {
            if (c === "\r" && text[i + 1] === "\n") i++;
            row.push(field);
            rows.push(row);
            row = [];
            field = "";
        } else {
            field += c;
        }
    }
    if (field || row.length) {
        row.push(field);
        rows.push(row);
    }
    const [header, ...body] = rows;
    return body
        .filter((r) => r.length === header.length)
        .map((r) => Object.fromEntries(header.map((h, i) => [h, r[i]])));
}

async function loadCsv(name) {
    const res = await fetch(`https://cdn.rebrickable.com/media/downloads/${name}.csv.gz`);
    if (!res.ok) throw new Error(`Failed to download ${name}.csv.gz: ${res.status} ${res.statusText}`);
    return parseCsv(gunzipSync(Buffer.from(await res.arrayBuffer())).toString("utf8"));
}

async function selectAll(build) {
    const pageSize = 1000;
    const out = [];
    for (let from = 0; ; from += pageSize) {
        const { data, error } = await build().range(from, from + pageSize - 1);
        if (error) throw error;
        out.push(...data);
        if (data.length < pageSize) return out;
    }
}

const [themeRows, setRows] = await Promise.all([loadCsv("themes"), loadCsv("sets")]);

const themesById = new Map(themeRows.map((t) => [Number(t.id), t]));
const topThemeOf = (themeId) => {
    let theme = themesById.get(themeId);
    while (theme?.parent_id) theme = themesById.get(Number(theme.parent_id));
    return theme ? { id: Number(theme.id), name: theme.name } : null;
};
const themeIdBySet = new Map(setRows.map((s) => [s.set_num, Number(s.theme_id)]));

const topThemes = themeRows
    .filter((t) => !t.parent_id)
    .map((t) => ({ id: Number(t.id), name: t.name }));

console.log(`Rebrickable: ${themeRows.length} themes (${topThemes.length} top-level), ${setRows.length} sets`);

if (!dryRun) {
    const { error } = await supabase.from("themes").upsert(topThemes, { onConflict: "id" });
    if (error) throw error;
}
console.log(`${dryRun ? "Would upsert" : "Upserted"} ${topThemes.length} top-level themes`);

const sets = await selectAll(() => {
    const query = supabase.from("sets").select("id, theme, theme_id").order("id");
    return all ? query : query.is("theme_id", null);
});
console.log(`${sets.length} sets to check${all ? "" : " (missing theme_id)"}`);

const updatesByTheme = new Map();
const missing = [];
for (const set of sets) {
    const top = topThemeOf(themeIdBySet.get(set.id));
    if (!top) {
        missing.push(set.id);
        continue;
    }
    if (set.theme_id === top.id && set.theme === top.name) continue;
    if (!updatesByTheme.has(top.id)) updatesByTheme.set(top.id, { theme: top, ids: [] });
    updatesByTheme.get(top.id).ids.push(set.id);
}

let updated = 0;
for (const { theme, ids } of updatesByTheme.values()) {
    console.log(`  ${theme.name}: ${ids.length}`);
    if (!dryRun) {
        const { error } = await supabase
            .from("sets")
            .update({ theme_id: theme.id, theme: theme.name })
            .in("id", ids);
        if (error) throw error;
    }
    updated += ids.length;
}

console.log(`${dryRun ? "Would update" : "Updated"} ${updated} sets`);
if (missing.length) {
    console.log(`${missing.length} sets not found in Rebrickable's export: ${missing.join(", ")}`);
}
