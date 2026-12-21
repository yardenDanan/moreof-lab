# Reuse registry

These leads came from design discussions. All await source review at a pinned revision. No dependency has been selected.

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
