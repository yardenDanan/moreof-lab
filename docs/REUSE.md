# Reuse registry

These leads came from design discussions. See the dated reviews below for progress. Unreviewed candidates remain leads. No dependency has been selected.

| Capability | Candidates | First question |
| --- | --- | --- |
| Observation | [RegretsReporter](https://github.com/mozilla-extensions/regrets-reporter), [FeedMonitor](https://github.com/StanfordHCI/FeedMonitor), [YouTube.js](https://github.com/LuanRT/YouTube.js) | How do they distinguish Home impressions, positions, duplicates and sidebar items? Which methods are permitted and maintainable? |
| Integration | [Postiz](https://github.com/gitroomhq/postiz-app) | Which provider abstractions transfer from publishing to measurement? |
| Classification | [Bouncer](https://github.com/imbue-ai/bouncer), simple local classifiers | Can a small model match audited labels cheaply? Separate display filtering from evidence of influence. |
| Dashboard | [Tabler](https://github.com/tabler/tabler) and alternative accessible component libraries | Can the overview and controls work on a phone without a large bundle? |
| Agent control | [Codex App Server](https://github.com/openai/codex/tree/main/codex-rs/app-server), supported CLI or SDK | Which integration exposes model discovery, allowance, cancellation and lifecycle events with subscription authentication? |
| Infrastructure | [Workers SDK](https://github.com/cloudflare/workers-sdk) and deployment examples | Can the smallest deployment protect every route and recover from a failed release within budget? |
| Research | Replication packages from YT-001 and maintained statistical libraries | Can existing analyses reproduce published outcomes and account for repeated samples? |

For each review append the date, use case, alternatives, revision and file links, tests inspected and run, license obligations, maintenance evidence, operational risks, decision and reason to revisit. Include rejected options so the same work need not be repeated.

## First source review · 2026-12-21

These decisions cover investigation and offline analysis only. Inspect licenses again at the version used for any distribution. No upstream code was copied. Upstream tests listed here were read, not run.

| Candidate and pinned source | Findings and decision |
| --- | --- |
| [Yu et al. preparation, lines 291–304](https://github.com/ercexpo/Nudging_YT_Algorithms/blob/d37032be1f4dab2969847de7a1136097df020e91/code/01-data_preparation.R#L291-L304) and [models](https://github.com/ercexpo/Nudging_YT_Algorithms/blob/d37032be1f4dab2969847de7a1136097df020e91/code/04-analysis-main.R) | Research snapshot from 2024. The authors average binary labels per participant and stage across sources. No root license or automated test suite identified. Reference the method. Use standard Python CSV and statistics for an independent streaming check by source. Avoid importing survey covariates or adding an R runtime for this narrower question. |
| [RegretsReporter](https://github.com/mozilla-extensions/regrets-reporter/blob/e4777d09572b0266eefb42ca5a421f098919db83/source/content/page.ts#L113-L145) | Separate Home and sidebar batches are useful precedent. Internal renderer fields and selectors can silently drop items. Last push in 2023, unclear reuse license. Reference only. Validate coverage on licensed fixtures before choosing a capture method. |
| [YouTube.js](https://github.com/LuanRT/YouTube.js/blob/0868d70cb47d48029cdffa6bc3e2b314c8601676/src/parser/youtube/HomeFeed.ts) and [test](https://github.com/LuanRT/YouTube.js/blob/0868d70cb47d48029cdffa6bc3e2b314c8601676/tests/main.test.ts#L131-L140) | Active, MIT. Models grid and continuation responses. A nonempty feed test cannot establish equivalence to visible impressions. No live integration. |
| [Codex App Server](https://github.com/openai/codex/blob/b3155d33aebca26713c214d2211174b0dfddd357/codex-rs/app-server/src/request_processors/account_processor/usage.rs) and [tests](https://github.com/openai/codex/blob/b3155d33aebca26713c214d2211174b0dfddd357/codex-rs/app-server/tests/suite/v2/rate_limits.rs) | Active, Apache-2.0. Prefer supported local protocol over parsing terminal output. Auth errors and optional provider windows matter. A read-only CLI 0.177.1 smoke test returned model discovery and a primary usage window, with no secondary window populated. Test cancellation and version compatibility before scheduling. Never infer a missing window is unused. |
| [Tabler navigation](https://github.com/tabler/tabler/blob/897d0daddc0b45e31716f7c18a3e304fbc8cf98b/core/scss/layout/_navbar.scss) | Active MIT candidate. Breakpoints and folded rail styles are extensive. Compare with a small semantic layout using actual evidence cards at phone widths before adopting. No UI dependency selected. |
| [Cloudflare Workers SDK example](https://github.com/cloudflare/workers-sdk/blob/9edc37d27941d2fc636460dcff62e56f2580cd38/fixtures/vitest-plugin-examples/d1/src/index.ts) and [query tests](https://github.com/cloudflare/workers-sdk/blob/9edc37d27941d2fc636460dcff62e56f2580cd38/fixtures/vitest-plugin-examples/d1/test/queries.test.ts) | Active, Apache-2.0. Follow the separation of route and query tests with real local bindings. The example exposes writes without identity checks, unsuitable as a deployment template. |

### Hosting constraints

Use current [Workers limits](https://developers.cloudflare.com/workers/platform/limits/) and [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/) when sizing. Free ceilings reviewed were 100,000 Worker requests, five million D1 rows read and 100,000 rows written daily. Store summaries in D1. Keep large replication tables off the request path. Protect both [production and preview routes](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/) and verify anonymous denial before serving operational content.

## Dashboard implementation · 2026-12-21

- Chose Chart.js for categorical phases, tooltips, point markers and dashed lines. Reviewed the [line controller](https://github.com/chartjs/Chart.js/blob/d782e20da05b1caccb3038f8a537f16cb7400ee9/src/controllers/controller.line.js) and [tests](https://github.com/chartjs/Chart.js/blob/d782e20da05b1caccb3038f8a537f16cb7400ee9/test/specs/controller.line.spec.js). [uPlot](https://github.com/leeoniya/uPlot/blob/eee269fe6c2324892bcca715ab70cc677fc21a5e/src/uPlot.js) is an active MIT alternative best reconsidered for large numeric series. Both active at review. Use native navigation and dialogs with Lucide icons for this four-view layout. The Tabler sidebar adds unnecessary navigation states here.
- Use Cloudflare Access and [jose](https://github.com/panva/jose/blob/58bb92ae61193d83eb6cb7dc4a538b435d9eb822/src/jwt/verify.ts) for JWT validation per [Cloudflare guidance](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/). Active MIT implementation. Worker tests use a separate test issuer and local D1. Signed tokens for an unrelated audience or email must fail. No alternate password sign-in.
- Versions are locked in package-lock.json. Build includes notices for runtime packages and fonts at /notices. Review asset licensing before adding any new bundle inputs.
