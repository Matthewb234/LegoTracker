const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;

if (!url || !key) {
    console.error("Set SUPABASE_URL and SUPABASE_SECRET_KEY before running.");
    process.exit(1);
}

console.log("Syncing Rebrickable minifigures, this can take a minute...");
const res = await fetch(`${url}/functions/v1/sync-minifigs`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: key },
    body: "{}",
});

const body = await res.text();
if (!res.ok) {
    console.error(`Sync failed (${res.status}): ${body}`);
    process.exit(1);
}
console.log(body);
