# Offline follow-up batch v1

Use Python 3.13 with the packages in requirements.txt in an isolated environment. Keep the inputs and outputs in an owner-only directory outside Git. Use the two [verified study tables](../replication/README.md) and train.jsonl, validation.jsonl and test.jsonl from [AdamLucek's title dataset](https://huggingface.co/datasets/AdamLucek/youtube-titles/tree/763e1e5d37a604a89239c414f12e1736fa2e9a93). The script checks hashes before selecting titles and channel names. Do not distribute creator data or model weights.

Run from the repository root with DATA pointing to the private directory.

```sh
umask 077
python -B -m unittest discover -s research/lab
python -B research/lab/batch.py "$DATA" --refresh
python -B research/lab/audit.py "$DATA"
```

The refresh option sends a fixed topical query to Europe PMC. Without it the batch reads cached papers.json. One page of up to 100 records is filtered to title matches with a restricted DOI format, excluding two known versions of the initial paper. A simple title score ranks candidates. The service underrepresents computing research. Candidates require review before they become evidence. Never send titles to a tool-enabled model as instructions. The batch itself does not invoke any model or access social accounts.

The local report.json contains aggregates and paper metadata only. Inspect before importing. The first snapshot was deployed using a revision-guarded update to the report field in private D1, retaining a local backup. No automatic write path from analysis code. Rerunning the batch replaces the local snapshot only. The dashboard keeps the original three review receipts separate from this computation.

## Finding and testing a timing hypothesis

The analysis uses days 0–6 for baseline, 7–13 and 14–20 for treatment and 21–27 for follow-up. Exclude disagreements with recorded stage and report the count. Use a fixed hash of participant ID to split people before scoring. Generate the three pairwise contrasts among the two treatment weeks and follow-up on h, u and the within-person h minus u difference. Require at least ten rows in each included source-week and 25 people per arm. Calculate later minus earlier share per person and subtract the control mean from the viewing mean. Rank absolute estimates divided by their independent-arm standard errors. Skip zero-variance contrasts.

Evaluate only the winning question in the other split. Resample whole participant changes independently by arm 5,000 times with a fixed seed. Report a percentile interval and whether it lies entirely on the discovery side of zero. Only then repeat the selected question at four secondary thresholds. This is exploratory. Both splits come from one previously analyzed dataset. Selection by activity, time-varying participation and label errors can bias results. This is neither independent replication nor a personal prediction.

## Title measurement

The benchmark uses four channels each for food, computing and science. These are provisional channel categories. Normalize and deduplicate titles. Leave out each entire channel once, fitting TF-IDF on the remaining channels with word or character features. Multinomial Naive Bayes uses uniform class priors. Report macro F1, match, confusion counts and score-based abstention. A match is agreement with the assigned channel, not the truth of a video's subject. Scores are uncalibrated. Models cannot detect unsupported categories.

The audit creates two independent presentation orders for the same 100 titles without channel, prediction or proxy labels. These are for a private annotation rehearsal. They overlap the exploratory benchmark and cannot certify an independently tested model. Without viewing a video, label its primary topic Food, Science, Computing, Other or Unknown. Mark unclear or ambiguous examples Unknown. Keep forms separate until both are complete. Use `audit.py "$DATA" --score` for agreement, Cohen's kappa and unknown frequency. Agreement measures consistency, not correctness. Before any live study use a separate permitted sample, validate against content-level judgments and assess per-topic precision, recall and unknown bounds.

## Simulation

The scalar state starts at 0.10. Each step adds Gaussian noise with standard deviation 0.015 to 0.10 plus retained deviation from 0.10 plus gain times input. Clip to [0,1]. Retention and gain pairs are (0.85,0), (0.55,0.06), and (0.94,0.06). One variant adds 0.10 observation bias to the persistent case. All policies share 1,000 random paths per scenario. The simulated observer samples 20 slots and smooths with weight 0.30 on the latest sample. Feedback uses 0.5 plus four times the gap from 0.30, bounded to [0,1]. Fixed input is 0.5 and the comparator uses zero. All input stops after day 21. Compare mean absolute error over days 15–21, total input and day 28 share. The strategies have different effort budgets. These invented dynamics test implementation behavior only.
