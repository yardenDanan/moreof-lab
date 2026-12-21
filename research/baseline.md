# YT-002 · Offline baseline rehearsal v1

**Hold live observation.** No account access, automated collection, playback or feedback. Before a personal baseline, verify a permitted observation method and authorized adult context. Stop on permission ambiguity, a login challenge, private information, unintended watch history changes or a changed layout.

## Question

Can a shift toward a chosen mix be distinguished from labeling error and normal session variation? The existing news study estimates differences across participants. It cannot estimate day-to-day fluctuation for one account.

## Candidate protocol for review

- Choose a primary device, one surface (Home), a fixed set of comparable time windows and a fixed number of eligible positions before looking at outcomes. Ten positions per session is a rehearsal setting only. Preserve rank order. Keep sidebar, Shorts shelves, ads, search and autoplay outside the denominator. Flag incomplete sessions and report their frequency. Keep repeats as exposures, recording a separate unique-item metric only if permitted.
- Define one primary category per item and a residual other category. Mark ambiguity unknown. Save only aggregate counts where possible. Validate the rules on synthetic or licensed examples with independent labels before accepting any classifier. Report per-topic precision, recall, disagreement and unknown share. Unknown bounds do not cover confidently wrong labels.
- Use equal-weight complete sessions. Report topic shares and half the sum of absolute deviations from target, in percentage points. Zero means the mix matches. The [offline scorer](replication/baseline.py) computes best and worst possible distances across assignments of unknown mass, allowing fractional allocations. Tests compare with exhaustive synthetic assignments and reject missing positions. No external package or data is needed.
- Estimate variation across matched days and time windows during baseline. Keep whole days together when estimating uncertainty. Reserve later days for validation. Set follow-up duration, minimum meaningful change and uncertainty tolerance in advance of any intervention. If noise or label uncertainty obscures the threshold, revise measurement first.
- For a later authorized test, compare against a concurrent control where feasible. Require the worst plausible later distance to beat the best plausible baseline distance by the chosen margin, with day-level uncertainty considered separately. Track diversity and replacement topics. A before/after difference alone cannot identify the cause. Keep cross-device transfer and persistence as separate outcomes.
