const deny = (status) => new Response(null, { status });
import { dispatch } from "./dispatch.js";
export default {
  async fetch(req, env) {
    if (
      req.method !== "POST" ||
      new URL(req.url).pathname !== "/run" ||
      !env.MACHINE_KEY ||
      Number(req.headers.get("Content-Length") ?? Infinity) > 6000
    ) {
      return deny(403);
    }
    const bytes = new TextEncoder();
    const key = bytes.encode(env.MACHINE_KEY),
      given = bytes.encode(req.headers.get("Authorization") || "");
    if (
      key.length !== given.length ||
      !crypto.subtle.timingSafeEqual(key, given)
    ) {
      return deny(403);
    }
    const row = await env.DB.prepare(
      "SELECT revision,state FROM lab WHERE id=1",
    ).first();
    const s = JSON.parse(row.state);
    let answer;
    try {
      answer = dispatch(s, await req.json(), Date.now());
    } catch {
      return deny(400);
    }
    const saved = JSON.stringify(s);
    if (row.state !== saved) {
      const change = await env.DB.prepare(
        "UPDATE lab SET state=?,revision=revision+1 WHERE id=1 AND revision=?",
      )
        .bind(saved, row.revision)
        .run();
      if (change.meta.changes !== 1) {
        return deny(409);
      }
    }
    return Response.json(answer, { headers: { "cache-control": "no-store" } });
  },
};
