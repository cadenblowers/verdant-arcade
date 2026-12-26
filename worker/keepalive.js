// Runs next to the static site. Its only job is to keep the free Supabase
// project awake: Supabase pauses projects that get too few database requests
// in a week. Cloudflare runs scheduled() on the cron in wrangler.jsonc.

// Tables anyone may read (see supabase/schema.sql). Nothing is ever written.
const TABLES = ["revenue_months", "payouts"];

export default {
  async scheduled(controller, env) {
    const results = await Promise.all(TABLES.map((table) => readOne(env, table)));
    const failed = results.filter((r) => !r.ok);
    // Throwing marks the run as failed in Cloudflare's Cron Events list.
    if (failed.length) throw new Error("Supabase keep-alive failed: " + JSON.stringify(failed));
    console.log("Supabase keep-alive ok");
  },

  // Cloudflare serves the site's files itself. Only addresses that match no
  // file reach this handler, and they get the same empty 404 as before.
  fetch() {
    return new Response(null, { status: 404 });
  }
};

async function readOne(env, table) {
  try {
    const res = await fetch(`${env.SUPABASE_URL}/rest/v1/${table}?select=*&limit=1`, {
      headers: { apikey: env.SUPABASE_ANON_KEY, Authorization: `Bearer ${env.SUPABASE_ANON_KEY}` }
    });
    await res.text();
    return { table, ok: res.ok, status: res.status };
  } catch (err) {
    return { table, ok: false, error: String(err) };
  }
}
