# Funnel Copilot AI

[Open the demo](https://btwitsdhruuv.github.io/funnel-copilot-ai/)

Run `node server.mjs` with Node 24 from this folder and visit http://127.0.0.1:4173/. Run `node --test` for the parser and arithmetic checks. No packages required.

Load the synthetic sample or upload fixtures/split.csv. The first transition loses the most people, while the second loses the highest percentage. Try fixtures/invalid.csv to see a validation error.

Use stage,users with 2–20 ordered rows, unique stage names and non-increasing whole counts for one cohort and time window. Maximum 16 KB. No multiline fields. Only use synthetic data. The app reads files in memory. Counts alone cannot establish cause or verify cohort consistency.

docs/metrics.mjs calculates completion (last / first), step conversion (next / previous) and drop-off (lost / previous). Zero denominators show N/A. Ties appear together. The optional AI workflow investigates the first highest-rate loss.

GitHub Pages sends explicit AI requests to the Worker. The Cloudflare deployment uses the same static files with a Worker at /api/analyse. Deploy wrangler.jsonc only to Workers Free after authentication. Run node smoke.mjs https://funnel-copilot-ai.unnel--opilot.workers.dev to test all three stages with synthetic input. No browser model, client API key or paid fallback.

On explicit analysis the Worker receives synthetic stage counts and labels, then optional synthetic feedback. It recalculates the funnel and asks @cf/meta/llama-3.3-70b-instruct-fp8-fast for an investigation, hypotheses, then a plan after user selection. No application database. Requests are processed by Cloudflare. Limits are nine per minute per IP per Cloudflare location, 8 KB per request, five comments, 480 output tokens and a 25 second response deadline. No automatic retries. CORS is not authentication. Free quota exhaustion disables suggestions.

Review evidence and edit the plan before exporting. ID checks cannot guarantee relevance or prevent all prompt injection. Tests use simulated AI outputs, not evidence of live model performance. No experiment is launched.

## Live check · 24 December 2026

Synthetic fixture in smoke.mjs. The initial Llama 3.1 8B run repeated the same hypothesis and the experiment output failed validation (HTTP 502). Switching to Llama 3.3 70B improved structure but confused status with security. We passed selected evidence to the planner and clarified the task. On the final recorded run, all three requests returned HTTP 200 in 1493, 1858 and 1989 ms respectively. The first hypothesis cited F1, the second used none, and the treatment proposed a clear payment success indicator. The wording was too certain. These are draft hypotheses, not established findings. A single fixture does not establish accuracy or time savings.
