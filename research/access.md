# YT-003 · Automatic access feasibility

**Decision: blocked for native Home measurement.** Account sign-in is useful only if the integration exposes the required outcome. Manual tallies and uploaded screenshots cannot meet the automatic operation requirement.

| Route | Observable | Decision |
|---|---|---|
| [Data API activities](https://developers.google.com/youtube/data/reference/rest/v3/activities/list) | The deprecated Home filter returns an empty response. The mine filter selects channel activity. | Reject as a source of personalized Home impressions. |
| [Ratings](https://developers.google.com/youtube/data/guides/implementation/ratings) and [subscriptions](https://developers.google.com/youtube/data/reference/rest/v3/subscriptions/list) | Explicitly rated videos and followed channels | These can inform preferences. They cannot show which items appeared and were ignored. Do not request access for this milestone. |
| [Data Portability](https://developers.google.com/data-portability/user-guide/scopes) | Export scopes include YouTube activity | No documented ranked Home impression stream established. |
| Website automation | A signed-in page may show the desired outcome | [YouTube terms](https://www.youtube.com/static?template=terms) restrict automated access, subject to exceptions. [API developer policies](https://developers.google.com/youtube/terms/developer-policies/) restrict scraping. No applicable permission verified. |
| [Research program](https://research.youtube/how-it-works/) | Potential route to assess eligibility and supported data access | Do not assume admission grants individual Home access. Verify scope and written conditions first. |

## Acceptance test

1. Establish a documented permission basis for the proposed client and use, including access duration, data handling and revocation. If the interface needs approval, verify that before attempting live access.
2. With a consenting adult test profile, demonstrate two separate normal Home visits following one authorization. No manual data entry, synthetic activity or injected viewing. Stop on missing permission, login challenge, stale identity, uncertain surface or unexpected playback.
3. Separate recommended video cards, paid placements, Shorts and other shelves. Confirm ordering and coverage on the intended device. Missing measurements must remain unknown. Store minimal aggregates privately and verify revocation prevents future access.
4. Only consider steering after repeatable measurement. Assess each proposed action separately for permission, measurable benefit and stopping rules. Never infer a right to automate feedback from read-only permission.

## Implementation checkpoint

The dashboard supports a separate read-only account view and a synthetic rehearsal. See [connector setup](../dashboard/README.md#read-only-google-connector). Neither is evidence of access to Home. The current automatic account-interest scorer is restricted to artificial title examples and user-defined topic names. No processing of live API results for topic scoring.

The experiment planner fixes two desired directions, 2–14 visits per phase and ten eligible positions per visit. The synthetic replay deliberately varies the mix. It excludes ads, mixes, Shorts and invisible cards, sorts by position and preserves repeat exposures. Duplicate sessions, ambiguous placement, incomplete windows, other surfaces and non-synthetic input fail closed. A missing or conflicting title is unknown. The displayed lower bound assigns ambiguous baseline cards to the topic, and the upper bound does the same for the later phase. These are descriptive uncertainty bounds, not confidence intervals. Keyword matching is a plumbing check only.

The separate local browser fixture checks fully visible geometric bounds in a single viewport on a test document. No YouTube selectors, network requests or real account controls are used. It does not establish real-world coverage, scrolling behavior, occlusion, attention or permission. Emergency stop prevents new rehearsals. The synchronous synthetic computation does not use research agent time.
