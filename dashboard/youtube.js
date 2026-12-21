import {
  ClientSecretPost,
  authorizationCodeGrantRequest,
  calculatePKCECodeChallenge,
  generateRandomCodeVerifier,
  generateRandomState,
  processAuthorizationCodeResponse,
  processRefreshTokenResponse,
  refreshTokenGrantRequest,
  validateAuthResponse,
} from "oauth4webapi";
import { EncryptJWT, jwtDecrypt, base64url } from "jose";
const scope = "https://www.googleapis.com/auth/youtube.readonly";
const issuer = {
  issuer: "https://accounts.google.com",
  token_endpoint: "https://oauth2.googleapis.com/token",
};
const headers = {
  "cache-control": "no-store",
  "referrer-policy": "no-referrer",
};
const cookie = "__Host-moreof-flow";
const json = (body, status = 200, extra = {}) =>
  Response.json(body, { status, headers: { ...headers, ...extra } });
const flowCookie = (value, seconds) => ({
  "set-cookie":
    cookie +
    "=" +
    value +
    "; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=" +
    seconds,
});
const finish = (result) =>
  new Response(null, {
    status: 303,
    headers: {
      ...headers,
      ...flowCookie("", 0),
      location: "/?youtube=" + result + "#Overview",
    },
  });
const tokenRow = (db) =>
  db.prepare("SELECT sealed FROM youtube_grant WHERE id=1").first();
const endpoints = {
  channels: [
    "channels",
    { mine: "true", maxResults: "1", fields: "items(id,snippet/title)" },
  ],
  subscriptions: [
    "subscriptions",
    {
      mine: "true",
      maxResults: "25",
      fields: "items(snippet(title,resourceId/channelId))",
    },
  ],
  likes: [
    "videos",
    { myRating: "like", maxResults: "25", fields: "items(id,snippet/title)" },
  ],
};
export async function readAccount(token, key, transport = fetch) {
  if (!Object.hasOwn(endpoints, key)) {
    throw Error("Unsupported operation");
  }
  const [resource, params] = endpoints[key];
  const url = new URL("https://www.googleapis.com/youtube/v3/" + resource);
  url.search = new URLSearchParams({ part: "snippet", ...params });
  const r = await transport(url, {
    headers: { Authorization: "Bearer " + token },
    redirect: "error",
    signal: AbortSignal.timeout(10_000),
  });
  if (!r.ok) {
    throw Error("Account unavailable");
  }
  const data = await r.json();
  if (!Array.isArray(data.items)) {
    throw Error("Missing results");
  }
  return data.items.map((item) => {
    const id =
      key === "subscriptions" ? item.snippet.resourceId.channelId : item.id;
    if (
      typeof id !== "string" ||
      !/^[A-Za-z0-9_-]+$/.test(id) ||
      typeof item.snippet.title !== "string"
    ) {
      throw Error("Unexpected metadata");
    }
    return { id, title: item.snippet.title };
  });
}
function checkScope(t) {
  if (t.scope !== undefined && t.scope.trim() !== scope) {
    throw Error("Unexpected scope");
  }
}
export async function youtube(req, env) {
  const url = new URL(req.url),
    op = url.pathname.slice("/api/youtube/".length);
  const configured = Boolean(
    env.GOOGLE_CLIENT_ID &&
    env.GOOGLE_CLIENT_SECRET &&
    env.YT_KEY &&
    env.YT_ORIGIN === url.origin,
  );
  const callback = op === "callback" && req.method === "GET";
  if (req.method === "GET" && op === "status") {
    return json({
      configured,
      linked: configured && Boolean(await tokenRow(env.DB)),
    });
  }
  if (!configured) {
    return json({ error: "Setup required" }, 503);
  }
  if (
    !callback &&
    (req.method !== "POST" ||
      req.headers.get("origin") !== url.origin ||
      req.headers.get("content-type") !== "application/json")
  ) {
    return json({}, 403);
  }
  const client = { client_id: env.GOOGLE_CLIENT_ID },
    auth = ClientSecretPost(env.GOOGLE_CLIENT_SECRET);
  const redirect = env.YT_ORIGIN + "/api/youtube/callback";
  const key = base64url.decode(env.YT_KEY);
  const seal = (payload, purpose, expiry) =>
    new EncryptJWT(payload)
      .setProtectedHeader({ alg: "dir", enc: "A256GCM" })
      .setAudience(redirect)
      .setSubject(purpose)
      .setIssuedAt()
      .setExpirationTime(expiry)
      .encrypt(key);
  const open = async (value, purpose) =>
    (
      await jwtDecrypt(value, key, {
        audience: redirect,
        subject: purpose,
        keyManagementAlgorithms: ["dir"],
        contentEncryptionAlgorithms: ["A256GCM"],
      })
    ).payload;
  const options = { signal: AbortSignal.timeout(12_000) };
  try {
    if (op === "start") {
      if (await tokenRow(env.DB)) {
        return json({}, 409);
      }
      const verifier = generateRandomCodeVerifier(),
        state = generateRandomState();
      const query = new URLSearchParams({
        response_type: "code",
        client_id: client.client_id,
        redirect_uri: redirect,
        scope,
        access_type: "offline",
        prompt: "consent",
        state,
        code_challenge: await calculatePKCECodeChallenge(verifier),
        code_challenge_method: "S256",
      });
      return json(
        { url: "https://accounts.google.com/o/oauth2/v2/auth?" + query },
        200,
        flowCookie(await seal({ verifier, state }, "flow", "10m"), 600),
      );
    }
    if (callback) {
      const value = req.headers
        .get("cookie")
        ?.split(/;\s*/)
        .find((v) => v.startsWith(cookie + "="))
        ?.slice(cookie.length + 1);
      const flow = await open(value, "flow");
      const params = validateAuthResponse(issuer, client, url, flow.state);
      const res = await authorizationCodeGrantRequest(
        issuer,
        client,
        auth,
        params,
        redirect,
        flow.verifier,
        options,
      );
      const t = await processAuthorizationCodeResponse(issuer, client, res);
      checkScope(t);
      if (!t.refresh_token) {
        return finish("retry");
      }
      const sealed = await seal({ refresh: t.refresh_token }, "grant", "30d");
      const created = await env.DB.prepare(
        "INSERT OR IGNORE INTO youtube_grant(id,sealed) VALUES(1,?)",
      )
        .bind(sealed)
        .run();
      return finish(created.meta.changes === 1 ? "connected" : "retry");
    }
    if (!["account", "disconnect"].includes(op)) {
      return json({}, 404);
    }
    const row = await tokenRow(env.DB);
    if (!row) {
      return json({}, 409);
    }
    if (op === "disconnect") {
      let revoked = false;
      try {
        const { refresh } = await open(row.sealed, "grant");
        const response = await fetch("https://oauth2.googleapis.com/revoke", {
          method: "POST",
          body: new URLSearchParams({ token: refresh }),
          redirect: "error",
          ...options,
        });
        revoked = response.ok;
      } catch {
        revoked = false;
      }
      const removed = await env.DB.prepare(
        "DELETE FROM youtube_grant WHERE id=1 AND sealed=?",
      )
        .bind(row.sealed)
        .run();
      if (removed.meta.changes !== 1) {
        return json({}, 409);
      }
      return json({ revoked });
    }
    const { refresh } = await open(row.sealed, "grant");
    const response = await refreshTokenGrantRequest(
      issuer,
      client,
      auth,
      refresh,
      options,
    );
    const t = await processRefreshTokenResponse(issuer, client, response);
    checkScope(t);
    const result = {};
    for (const name of Object.keys(endpoints)) {
      result[name] = await readAccount(t.access_token, name);
    }
    return json(result);
  } catch {
    if (callback) {
      return finish("retry");
    }

    return json({ error: "Unable to read account" }, 502);
  }
}
