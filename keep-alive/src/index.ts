type Env = {
    SUPABASE_URL: string;
    SUPABASE_PUBLISHABLE_KEY: string;
};

type ExecutionContext = {
    waitUntil(promise: Promise<unknown>): void;
};

async function ping(env: Env) {
    const res = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/keep_alive`, {
        method: "POST",
        headers: {
            apikey: env.SUPABASE_PUBLISHABLE_KEY,
            "Content-Type": "application/json",
        },
        body: "{}",
    });
    const body = await res.text();
    if (!res.ok) {
        throw new Error(`keep_alive failed (${res.status}): ${body}`);
    }
    console.log(`keep_alive ok: ${body}`);
}

export default {
    async scheduled(_event: unknown, env: Env, ctx: ExecutionContext) {
        ctx.waitUntil(ping(env));
    },
};
