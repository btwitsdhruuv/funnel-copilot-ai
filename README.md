# Funnel Copilot AI

[Open the demo](https://btwitsdhruuv.github.io/funnel-copilot-ai/)

Run `node server.mjs` with Node 24 from this folder and visit http://127.0.0.1:4173/. Run `node --test` for the parser and arithmetic checks. No packages required.

Load the synthetic sample or upload fixtures/split.csv. The first transition loses the most people, while the second loses the highest percentage. Try fixtures/invalid.csv to see a validation error.

Use stage,users with 2–20 ordered rows, unique stage names and non-increasing whole counts for one cohort and time window. Maximum 16 KB. No multiline fields. Only use synthetic data. The app reads files in memory. Counts alone cannot establish cause or verify cohort consistency.

docs/metrics.mjs calculates completion (last / first), step conversion (next / previous) and drop-off (lost / previous). Zero denominators show N/A. Ties appear together. The optional AI workflow investigates the first highest-rate loss.

docs/app.mjs uses the browser Prompt API when available. Use supported desktop Chrome with Gemini Nano enabled and enough storage for its optional model download. No API key, external inference service, analytics or database. The browser may retain model files. GitHub Pages serves static assets from docs on main.

Three sequential prompts produce an investigation, two hypotheses and a draft for the selected hypothesis. Each call has a timeout and no automatic retry. Outputs are constrained to JSON, source IDs are checked against supplied lines and generated prose with digits is rejected. Treat all model suggestions as unverified. ID matching cannot establish relevance or guarantee protection from malicious feedback. Review the draft before exporting. No test is launched.

The automated tests cover deterministic logic only. Live model quality, latency and reliability remain unevaluated.
