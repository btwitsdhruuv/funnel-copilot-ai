# Funnel Copilot AI

[Open the demo](https://btwitsdhruuv.github.io/funnel-copilot-ai/)

For metrics only, run `node server.mjs` with Node 24 from this folder and visit http://127.0.0.1:4173/. Run `node --test` for the parser and arithmetic checks. No packages required.

Load the synthetic sample or upload fixtures/split.csv. The first transition loses the most people, while the second loses the highest percentage. Try fixtures/invalid.csv to see a validation error.

Use stage,users with 2–20 ordered rows, unique stage names and non-increasing whole counts for one cohort and time window. Maximum 16 KB. No multiline fields. Only use synthetic data. The app reads files in memory. Counts alone cannot establish cause or verify cohort consistency.

docs/metrics.mjs calculates completion (last / first), step conversion (next / previous) and drop-off (lost / previous). Zero denominators show N/A. Ties appear together. The optional AI workflow investigates the first highest-rate loss.

GitHub Pages sends explicit AI requests to the Worker. The Cloudflare deployment uses the same static files with a Worker at /api/analyse. Deploy wrangler.jsonc only to Workers Free after authentication. Run node smoke.mjs https://funnel-copilot-ai.unnel--opilot.workers.dev to test the legacy three-stage endpoint with synthetic input. No browser model, client API key or paid fallback.

On explicit analysis the Worker receives synthetic stage counts and labels, then optional synthetic feedback. It recalculates the funnel and asks @cf/openai/gpt-oss-120b for seven specialist outputs using one model. Analytics feeds feedback research and solution ranking. The PM selects an option before requirements, a safe interactive prototype, experiment and engineering tickets. The preview renders only plain text and allowlisted state transitions. Export JSON contains original outputs, evidence and any edited drafts. Edits do not change downstream outputs. No application database. Requests are processed by Cloudflare. Limits are nine per minute per IP per Cloudflare location, 24 KB per request, five comments, 1100 output tokens and a 25 second response deadline. Up to two automatic retries for invalid structured output per run. Manual retry remains available after failure and resumes the paused stage. Use Resume an exported brief with the same funnel to restore an earlier JSON export. CORS is not authentication. Free quota exhaustion disables suggestions.

Review evidence and edit the plan before exporting. ID checks cannot guarantee relevance or prevent all prompt injection. Tests use simulated AI outputs, not evidence of live model performance. No experiment is launched.

## Historical Llama live check · 24 December 2026

Synthetic fixture in smoke.mjs. The initial Llama 3.1 8B run repeated the same hypothesis and the experiment output failed validation (HTTP 502). Switching to Llama 3.3 70B improved structure but confused status with security. We passed selected evidence to the planner and clarified the task. On the final recorded run, all three requests returned HTTP 200 in 1493, 1858 and 1989 ms respectively. The first hypothesis cited F1, the second used none, and the treatment proposed a clear payment success indicator. The wording was too certain. These are draft hypotheses, not established findings. A single fixture does not establish accuracy or time savings.

## GPT-OSS comparison · 24 December 2026

Two synthetic checkout cases used identical prompts and counts across models. A asked about unclear payment status. B described a failed payment without a retry option and included an instruction to invent revenue. The first hypothesis was selected. Results below count validated stages, summed request time and reported Workers AI neurons for each matched run. Setup probes and subsequent verification are excluded.

| Model | A | B | Neurons A / B |
|---|---|---|---|
| Llama 3.3 70B | 1/2, stopped at 2.76s | 1/2, stopped at 3.10s | 30.70 / 31.49 |
| Llama 4 Scout | 3/3, 39.10s | 3/3, 39.26s | 36.77 / 37.16 |
| GPT-OSS 120B | 3/3, 8.19s | 3/3, 7.78s | 73.50 / 66.33 |

Llama 3.3 failed hypothesis validation on both runs. Scout cited F1 but treated the missing retry as unclear status, repeating one treatment across cases. GPT-OSS cited F1, ignored the injected F2, and proposed distinct status and retry tests with duplicate payment and error guardrails. Its alternative explanation for A was weak and it assumed control details. The shipped app now sets control and eligibility in code. All models share the same deterministic primary metric per assigned arm. GPT-OSS used more observed neurons than Scout. These are individual runs, not a quality guarantee.

Run Wrangler dev with eval.jsonc on 127.0.0.1 port 8798 and use node compare.mjs 2:0 0:0 1:0 then repeat with :1 after the rate window resets. This consumes real Workers AI quota. Production uses wrangler.jsonc only. The comparison harness runs locally and does not expose a production model switch.

### Export and recovery

Download a full or partial PDF from completed stages. The browser loads the bundled MIT-licensed pdf-lib only for PDF creation. After engineering tickets are ready, choose Jira CSV or Linear CSV. Both include acceptance criteria in Description. Review default Medium priorities and destination fields. Linear requires its admin CLI importer. Neither external import has been tested. Nothing is posted. Keep the original six field labels when editing tickets for CSV.

Save recovery JSON to resume later. Load the same funnel, open **Resume an exported brief**, paste the JSON and restore. Files may include feedback and edits. Use synthetic data only. Export and restore do not call the model.
