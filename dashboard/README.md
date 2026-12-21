# Private dashboard

A Cloudflare Worker serves the interface and same-origin API. The study aggregates in client.js are curated from YT-001 and do not refresh automatically. D1 stores the task list, proposed budget and latest 50 change descriptions. There is a 100-task limit including completed tasks. A revision check prevents conflicting writes. A separate authenticated relay records bounded reviews. The Mac initiates all work.

## Validate in isolation

Use a recent Node.js with npm and Chrome installed. Run `npm ci`, `npm run lint` and `npm test`. Tests build the same Worker and use Miniflare with an isolated D1, synthetic signing keys and a mock public key endpoint. The browser exercises three viewport widths, exact-value drilldown, task changes and persisted limits. This requires no production credentials. Unauthenticated local requests are denied by design.

## Deploy

1. Verify the account with `npx cf auth whoami` and set CLOUDFLARE_ACCOUNT_ID explicitly. Ensure the existing moreof-lab D1 is in that account. Initialize once with `npx cf d1 query "$DB_ID" --sql "$(cat dashboard/schema.sql)"`. Repeating this only seeds an absent row.
2. Protect all Worker traffic with Cloudflare Access. Keep preview URLs off. Store ACCESS_ISSUER (HTTPS team origin), ACCESS_AUD (application audience) and OWNER_EMAIL (exact email) in a private JSON file outside Git with owner-only permissions. Configure a Cloudflare account membership policy for the intended account. The Worker verifies both signed identity and exact owner.
3. Run `node build.js && npx cf deploy --secrets-file "$ACCESS_FILE"`. Confirm the expected D1 binding and verify both / and /api/state redirect signed-out clients to Access. Verify the owner can open Overview and reload Queue.
4. To roll back, redeploy the previous verified Access-protected commit with the same settings. Keep Access in place. Do not revert to the temporary login implementation. If no verified build is available, disable the Worker route until corrected. Back up private data before schema changes.

## Machine relay

Use a separate JSON secrets file containing only MACHINE_KEY. With the dedicated account selected, deploy via `MOREOF_TARGET=machine npx cf deploy --secrets-file "$RELAY_FILE"`. Never use the Access secrets file for this target. Keep MOREOF_TARGET unset for the dashboard. The relay accepts only authenticated POST /run requests and returns job status and lease information. Verify missing and incorrect keys fail, and an unknown allowance blocks a claim. The relay shares the D1 revision guard with owner controls. See [worker instructions](../runner/README.md) before dispatch. Only the owner dashboard uses Access. Its client polls every ten seconds while visible. Research shows the persisted reviews and optional sample sensitivity analysis.

## Read-only Google connector

The dashboard and relay remain separate deployments. Only the owner Worker receives OAuth secrets. Do not enable this integration on an unprotected deployment. Apply dashboard/grant.sql to the dashboard D1 before configuring the client. It creates one separate grant table. Never include a token in the lab state, browser JavaScript, logs or test output. The relay has no route that reads the grant and does not receive the key. Disable owner Worker observability to avoid recording callback URLs. Check other logging destinations separately.

Use a dedicated Google Cloud project with the YouTube Data API v3 enabled and a web client. Limit testing to the owner. Use the exact HTTPS origin from the dashboard and append /api/youtube/callback for the authorized redirect URI. Supply GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET alongside the Access settings, YT_ORIGIN (no trailing slash) and YT_KEY (32 random bytes encoded base64url) via a private deployment secrets file. Keep preview URLs off. Do not paste credentials in chat or commit secrets. Preserve the same encryption key for future releases. Disconnect before rotation.

The [OAuth web flow](https://developers.google.com/identity/protocols/oauth2/web-server) requests only youtube.readonly and uses PKCE, a ten-minute encrypted state cookie and the owner access check. A refresh grant is encrypted separately with a 30-day application lifetime. Google may expire it earlier. A stored grant is not proof of a successful read. Disconnect removes the local grant and attempts Google revocation. If expired or unavailable, remove access through Google account connections. No periodic account polling or background actions. The owner requests a live first-page view of their channel, subscriptions and liked videos. Closing it discards the rendered items. No API-derived metrics, model prompts or stored lists.

For live verification check the selected owner identity, deny consent once, connect, verify a single account read, disconnect and confirm no stored grant. Never enable account writes through this connector. For rollback revoke and disconnect first, then restore the previous protected deployment. No destructive table migrations are required.
