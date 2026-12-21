# Independent analysis of the Yu et al. recommendation data

Question: How does the share of news recommendations change by source, during and after treatment, relative to the control group's change?

Use Python 3.9+ with no third-party packages. Download the public [OSF study files](https://osf.io/t5gwn/) to a private directory outside Git. Only the identifier and assignment columns of the survey enter the calculation. Do not publish participant-level data. The script verifies both file hashes against OSF metadata before parsing.

```sh
data_dir=$(mktemp -d)
curl -fL https://osf.io/download/u5gqe/ -o "$data_dir/survey_data.csv"
curl -fL https://osf.io/download/ec8n9/ -o "$data_dir/dat_recommendations_02.csv"
python3 -B -m unittest discover -s research/replication
python3 -B research/replication/news.py "$data_dir"
```

Each output row gives source, arm, participant count and mean participant news percentages in PRE, MID and POST. The first week precedes treatment, the middle two weeks contain the intervention and the final week follows it. We interpret h as Home and u as Up Next based on the two surfaces described in the [paper](https://pmc.ncbi.nlm.nih.gov/articles/PMC11604067/). The file uses abbreviated labels. Validate this mapping against an explicit codebook before relying on it operationally.

For each source, include people observed in all three phases on that source. The pooled analysis requires some observations per phase across either source. The paired analysis requires both sources in every phase. Weight each person equally after computing their fraction of rows labeled Y. Rows represent recommendations, including potential repeats. They do not establish attention or actual viewing.

For each arm subtract the participant's baseline from their later share, then compare mean changes against control. Approximate 95% intervals use the independent arms' sample variances of participant changes divided by their respective counts, summed under the square root and multiplied by 1.96. Intervals are exploratory, without multiplicity adjustment. Median change and fraction improving are unadjusted within-arm descriptions. A positive change for one person cannot establish that treatment caused it.

This analysis intentionally differs from the [authors' models](https://github.com/ercexpo/Nudging_YT_Algorithms/tree/d37032be1f4dab2969847de7a1136097df020e91/code). It uses complete recommendation histories by phase, without their watch-activity threshold or demographic adjustment. Conditioning on later activity may bias results. Differences across sources in the paired subset are descriptive. A formal comparison would need to account for the shared participants.

### Offline checks v1

Run `python3 -B research/replication/checks.py "$data_dir"` after obtaining the same two files. Keep the output private. The code recomputes source-specific complete cases three times. The thresholds are at least 1, 50 and 200 recommendation rows in each of PRE, MID and POST on that source. The sensitivity comparison reports the difference in mean changes between background viewing and control for h during treatment. Selection by activity can introduce bias. These cutoffs do not identify a dose response.

For the least restrictive cohort, summarize individual changes in h with inclusive, linearly interpolated control quantiles. Compare the fraction in each arm strictly above the unrounded control 90th percentile. The benchmark is estimated in-sample. Ties may affect the control fraction. It describes a distribution across people and cannot identify an individual causal effect. Persistence compares each surface separately against PRE, subtracting the same-phase control change. One follow-up week cannot establish durability or a decay rate. Sample counts on the dashboard list control first and viewing second. The reminder arm is excluded from these contrasts.
