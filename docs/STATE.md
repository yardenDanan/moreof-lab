# Project state · 2026-12-21

## Resume here

The [first evidence review](../research/YT-001-results.md) and [offline analysis](../research/replication/README.md) are complete. A strong average change coexists with frequent increases in controls. Next verify the source labels, quantify control variation and repeat with alternative inclusion thresholds. Preserve separate Home and Up Next metrics. No live YouTube activity.

The private dashboard is deployed on Workers. Cloudflare Access checks account membership for all traffic. The Worker also validates the application JWT and exact owner email. Previews are disabled. Verified signed-out redirects, owner sign-in and D1 persistence across reload. [Dashboard operations](../dashboard/README.md) explains local testing and rollback. The UI includes study comparisons, source links, a task queue and stored budget settings.

The Research Lead remains offline. No execution is scheduled. Codex discovery and rate-limit reads worked locally. Next build a tightly scoped outbound Mac worker connection with separate machine identity. Do not grant the runner access to owner credentials. Prove cancellation, crash recovery, stale heartbeat and quota enforcement before enabling any schedule. See [source reviews](REUSE.md).

## Decisions and rationale

| Decision | Why it matters |
| --- | --- |
| MoreOf, public source from day one, personal GitHub namespace, repository moreof-lab | Enable scrutiny and reproducibility while retaining control over private findings. An organization can wait. |
| Dedicated MoreOf Cloudflare account under the existing login | Isolate resources and quotas. Leave default and unrelated accounts alone. |
| Cloudflare-first dashboard with local Mac execution | Keep results and controls available on a phone while compute sleeps. Minimize recurring costs. |
| One event-driven Research Lead | A week of observation should consume model time only when judgment is useful. |
| YouTube Home first | Narrow the outcome enough to compare evidence. Keep cross-platform questions visible without building multiple integrations. |
| Preserve native use across devices | A browser-only improvement cannot establish account-level impact. Family use is a possible later market. No child study is planned. |

Earlier local-only dashboard, paid VPS and paid API suggestions were superseded. Example schedules, quotas, target percentages, experiment durations and charts were illustrative. No technology shortlist is binding.

## Delivery sequence

1. Establish public repository hygiene, choose a source license and review dependencies. Keep the checkout free of private material. Verify target ownership before publishing.
2. Produce the first evidence comparison and reuse review. Use real evidence records to design the smallest useful dashboard.
3. Ship an authenticated phone view backed by durable private storage. Verify unauthenticated denial, offline-worker visibility and retrieval of a finding after restart.
4. Run one bounded research job end to end. Verify duplicate delivery, crash recovery, budget exhaustion, unknown quota, cancellation, offline stop and rollback before enabling a schedule.
5. Validate observation and classification offline. Decide whether a permitted baseline is justified. Defer interventions until measurement and experimental design pass review against the research brief.

## Decisions still open

Select a project license before granting reuse rights. Set an actual daily allocation and reserve before unattended runs. Confirm identity protection and free-tier constraints in the target environment before deployment. Define a minimum useful change and duration using baseline uncertainty before testing influence. None blocks the evidence review.
