import { youtube } from "./youtube.js";
import notices from "../dist/notices.txt?raw";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { apply } from "./actions.js";
import app from "../dist/client.txt?raw";
import style from "../dist/style.txt?raw";
const keySets = new Map();
const common = {
  "cache-control": "private, no-store",
  "x-content-type-options": "nosniff",
  "referrer-policy": "same-origin",
  "x-frame-options": "DENY",
};
const reply = (body, status = 200, headers = {}) =>
  new Response(body, { status, headers: { ...common, ...headers } });
const json = (data) =>
  reply(JSON.stringify(data), 200, { "content-type": "application/json" });
function page(content, script = "", status = 200) {
  const nonce = crypto.randomUUID().replaceAll("-", "");
  return reply(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>MoreOf Lab</title><style>${style}</style></head><body>${content}<script nonce="${nonce}">${script}</script></body></html>`,
    status,
    {
      "content-type": "text/html;charset=utf-8",
      "content-security-policy": `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'unsafe-inline'; font-src data:; img-src data:; connect-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'`,
    },
  );
}
async function authorized(req, env) {
  const {
    ACCESS_ISSUER: issuer,
    ACCESS_AUD: audience,
    OWNER_EMAIL: owner,
  } = env;
  const token = req.headers.get("Cf-Access-Jwt-Assertion");
  if (!issuer || !audience || !owner || !token) {
    return false;
  }
  if (!keySets.has(issuer)) {
    keySets.set(
      issuer,
      createRemoteJWKSet(new URL("/cdn-cgi/access/certs", issuer)),
    );
  }
  try {
    const { payload } = await jwtVerify(token, keySets.get(issuer), {
      issuer,
      audience,
      algorithms: ["RS256"],
      requiredClaims: ["exp", "email", "sub"],
    });
    return payload.email === owner;
  } catch {
    return false;
  }
}
export default {
  async fetch(req, env) {
    if (!(await authorized(req, env))) {
      return reply("Owner access required", 403);
    }
    const { pathname, origin } = new URL(req.url);
    const post = req.method === "POST";
    if (!post && req.method !== "GET") {
      return reply("", 405);
    }
    if (
      post &&
      (req.headers.get("Origin") !== origin ||
        Number(req.headers.get("Content-Length") ?? Infinity) > 2048)
    ) {
      return reply("", 403);
    }
    if (pathname.startsWith("/api/youtube/")) {
      return youtube(req, env);
    }
    if (pathname === "/notices" && !post) {
      return reply(notices, 200, {
        "content-type": "text/plain;charset=utf-8",
      });
    }
    if (pathname === "/" && !post) {
      return page(
        '<div id="root"></div><dialog></dialog><div role="status" id="toast"></div>',
        app,
      );
    }
    if (pathname !== "/api/state") {
      return reply("", 404);
    }
    const row = await env.DB.prepare(
      "SELECT revision,state FROM lab WHERE id=1",
    ).first();
    const state = JSON.parse(row.state);
    if (!post) {
      return json({ ...state, revision: row.revision });
    }
    if (req.headers.get("content-type") !== "application/json") {
      return reply("", 415);
    }
    let action;
    try {
      action = await req.json();
      if (action.type !== "stop" && action.revision !== row.revision) {
        return reply("", 409);
      }
      apply(state, action, crypto.randomUUID(), new Date().toISOString());
    } catch {
      return reply("", 400);
    }
    const result = await env.DB.prepare(
      "UPDATE lab SET state=?, revision=revision+1 WHERE id=1 AND revision=?",
    )
      .bind(JSON.stringify(state), row.revision)
      .run();
    return result.meta.changes === 1
      ? json({ ...state, revision: row.revision + 1 })
      : reply("", 409);
  },
};
