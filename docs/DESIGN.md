# How the lab should work

## Two separate decisions

The lab chooses what to investigate next. A future product might choose how to move a user's recommendations toward their goal. The first needs scientific judgment today. The second needs evidence that multiple validated strategies exist and that choosing between them beats simple rules.

For the future product, preserve three responsibilities. A controller compares observed and desired distributions. A platform adapter exposes available capabilities, prerequisites and limits. An executor performs only supported, authorized operations. Keep strategies replaceable. API access, browser access, user consent and platform permission are separate questions.

## First working version

Evaluate Cloudflare Workers with static assets, D1 and Access for the private dashboard and API. Add object storage or separate scheduling infrastructure only when required. Check current pricing, limits, authentication coverage and alternative routes before committing. Protect both UI and API, including preview and direct endpoints. Keep secrets and raw datasets out of the web client.

The Mac initiates authenticated outbound requests for eligible work. It runs subscription-backed Codex, heavy analysis and any later permitted browser workloads. Store durable job state and summaries remotely. Give each job an ID, a time-limited claim and an idempotent completion record. A lost heartbeat marks results stale. Reconcile before retrying any work with side effects.

A new objective, enough evidence, a failed check or a completed experiment can trigger review. Ordinary code checks permissions, schedule, daily time, run count, concurrency, per-run timeout and provider reserve before dispatch and during work. Show unknown allowance explicitly. Pause unattended work when required budget information is unavailable.

Record responsibilities, model, reasoning effort, tool permissions, limits and configuration version per run. Apply edits to future runs by default. Pause prevents dispatch. Resume rechecks limits. Emergency stop cancels active work and prevents restart until explicitly cleared. Use local timeouts and expiring permission to run during disconnects. Show requested and acknowledged stops separately.

## Two-minute mobile check

Lead with today's change, strongest finding and confidence, current work, next question, budget used and anything requiring attention. Show last synchronization and worker health. When the Mac is offline, users should still be able to read stored results and queue work through the hosted dashboard.

Drill down into objectives, papers, contradictory evidence, experiments, trends, classification quality, agent configuration, run history, failures and private artifacts. Test on a narrow phone screen with an empty lab, a stale worker, a failed run and an exhausted budget. Distinguish missing measurements from zero effects.
