# YT-001 · Evidence review 1

Reviewed 2026-12-21. **Proceed with offline measurement research.** The strongest evidence concerns changes in direction for specific topics. We still lack a calibrated way to reach a requested mix under ordinary use. No MoreOf account intervention was run.

## Which outcomes changed?

### E01 · Positive exposure in a field study

[Yu et al., PNAS Nexus, 2024](https://pmc.ncbi.nlm.nih.gov/articles/PMC11604067/) randomized 2,142 frequent users. Their main analysis retained 1,188 active participants. A browser extension recorded one baseline week, two treatment weeks and one subsequent week. The treatment introduced news viewing into watch history. Other groups received reminders or no change.

In the section on recommendations and consumption, news recommendations in the algorithmic arm averaged 7.90% before, 16.42% during and 19.02% afterward. Control averaged 7.69% during treatment. These are reported averages covering Home and Up Next. The last week is evidence of short persistence. Further user choices may reinforce the effect. The experiment does not isolate passive decay, native mobile transfer or precision across arbitrary topics.

**Confidence** High for the direction within this setting. Low for generalization to user-selected goals. A research intervention is not permission to implement it.

### E02 · Surface matters

[Liu, Wu and Resnick, 2024, Table 1](https://arxiv.org/pdf/2307.14551#page=6) report 139 successful simulated runs out of 140, using 35 accounts and four topics. They measured the first ten recommendations at each checkpoint. Home topic shares rose from 2–11% to 20–37% across topics after concentrated viewing. The initial phase was a before/after comparison. The later phase compared seven strategies including no action.

Repeated “Not interested” feedback reduced on-topic Home recommendations by 88% on average relative to their pre-feedback level. The equivalent video-page figure was 9%. These are relative changes. Five runs per strategy per topic, reused accounts, narrow topics and short observation limit transfer to established users. Confidence is moderate for the surface distinction and low for an everyday effect size.

### E03 · Negative feedback in everyday use

[Mozilla, 2022, pp. 23–29](https://www.mozillafoundation.org/documents/264/Mozilla-Report-YouTube-User-Controls.pdf#page=23) compared randomized feedback assignments among volunteers. The project had 22,722 data donors. Its outcome concerned similarity between rejected videos and later recommendations. Compared with control, the estimated proportions of unwanted recommendations prevented were approximately 43% for channel suppression, 29% for history removal, 12% for dislike and 11% for “Not interested.”

The 11% and 88% figures answer different questions. The former measures avoided similar recommendations relative to controls. The latter measures within-strategy topic reduction after repeated feedback on deliberately conditioned accounts. Pooling them would obscure differences in dose, denominator, surface and population. Neither tells us which topic fills a vacated slot.

## Priorities

| Order | Candidate | Evidence and next decision |
| --- | --- | --- |
| 1 | Watch history | E01 and E02 justify separate Home analysis. Estimate individual variation and how often change exceeds control fluctuations. |
| 2 | Channel suppression and history removal | E03 motivates a separate unwanted-content metric. Track replacement topics and diversity. |
| 3 | Explicit disinterest and dislike | E02 and E03 suggest sensitivity to dose and context. Avoid using them as interchangeable labels. |
| 4 | Subscriptions, positive ratings, searches and preferences | [YouTube describes signals](https://support.google.com/youtube/answer/9962575?hl=en). Comparable controlled Home effects remain unverified here. |

The [official activities endpoint](https://developers.google.com/youtube/v3/docs/activities/list) documents an empty result for its deprecated Home filter. A channel activity list cannot validate personal Home exposure. Live collection remains out of scope pending a permitted measurement path. Start with independently labeled offline fixtures and measure classification error against observed variation. Test a second platform only after defining comparable outcomes.

## E04 · Independent reanalysis of published data

The [reproduction instructions](replication/README.md) describe an independent descriptive check, separate from Yu et al.'s adjusted analysis. Both OSF file hashes matched. We processed all 5,896,318 recommendation records, matching the paper's total. All IDs matched survey assignments. There were 4,455,801 rows coded h and 1,440,517 coded u. We provisionally interpret those codes as Home and Up Next respectively. The letter mapping needs explicit confirmation.

Participants required data in each of the three phases on the relevant surface. Of 2,142 assigned participants, 750 qualified when pooling surfaces, 740 for h and 493 for u. Percentages below are equally weighted participant means for h.

| Arm | People | Baseline | During | Week after |
| --- | ---: | ---: | ---: | ---: |
| News viewing intervention | 251 | 5.02% | 20.50% | 22.63% |
| Reminder banner | 269 | 5.11% | 5.93% | 6.57% |
| Control | 220 | 5.62% | 6.79% | 6.76% |

After subtracting the control group's change, the intervention group's share rose **14.31 percentage points** during treatment (approximate 95% interval 12.54 to 16.08) and **16.47 points** relative to baseline in the following week (14.18 to 18.75). The reminder group's corresponding change during treatment was −0.35 points (−1.39 to 0.68). For the 484 people with both sources in all phases, intervention versus control changes during treatment were +14.64 points for h and +9.50 for u.

A naive before/after test would mark 55.5% of h controls as improving, compared with 89.2% in the intervention group. This makes “share increased” a poor individual success criterion. Estimate the size of ordinary changes before setting a threshold.

Only about a third of assigned participants had complete h observations. Selection after assignment, uneven observation counts, unrestricted behavior and one topic limit interpretation. The intervals reflect sampling variability within the selected sample. They cannot correct selection bias. We cannot infer how long the change would last beyond one week or whether an individual could reliably reach a chosen target.

### E05 · Adaptation depends on where we look

[Hosseinmardi et al., PNAS, 2024](https://doi.org/10.1073/pnas.2313377121) compared simulated viewing paths. In the switch to moderate content, sidebar recommendations adjusted sooner than the homepage. The [authors' summary](https://arxiv.org/abs/2308.10398) places the sidebar response around 30 videos. This result concerns a partisan preference under a specific protocol. It cannot establish the dose needed for an unrelated topic. Confidence is moderate for treating surfaces separately and low for predicting a personal timeline. Use it to justify separate timing contrasts.

### E06 · What a feed change establishes

[Liu et al., PNAS, 2025](https://pmc.ncbi.nlm.nih.gov/articles/PMC11874454/) tested political recommendations in a research interface across four experiments. They found little short-term attitude change. This does not test steering on a participant's native account. Confidence is moderate for keeping exposure, viewing and subjective outcomes separate. MoreOf should ask whether a closer mix helps the user, even if it succeeds technically.
