// The site's Worker. Cloudflare serves the static files itself; this handles
// what is left: the Supabase keep-alive cron, and Emberglyph's shared world.
import keepalive from "./keepalive.js";
import { realmFetch } from "./realm.js";
export { Realm } from "./realm.js";

export default {
  scheduled: keepalive.scheduled,
  // /realm is the game's live connection. Everything else gets the usual empty 404.
  fetch: (req, env) => realmFetch(req, env) || keepalive.fetch()
};
