# ConnectPro

## Today’s OA Prep

Sign in, open **OA Prep** from the account menu, and create a plan from a job description and optional assessment invitation. Review the extracted sections, question counts, time allowances and supporting excerpts before confirming. With an unknown format, select **Use a provisional format**. Coding and aptitude are the default assumptions if no sections are selected.

### Run locally with tags

Use Node.js 22+ and npm. Run `npm ci` in both `backend` and `frontend`. Start a local MongoDB instance, then set the following in `backend/.env` for a development instance:

```dotenv
MONGODB_URI=mongodb://127.0.0.1:27017
PORT=4000
NODE_ENV=development
ACCESS_TOKEN_SECRET=replace-with-a-random-local-secret
ACCESS_TOKEN_EXPIRY=1d
REFRESH_TOKEN_SECRET=replace-with-a-different-random-local-secret
REFRESH_TOKEN_EXPIRY=7d
```

Run `npm start` from `backend` and `npm run dev` from `frontend`. Leave `VITE_BACKEND_URL` unset to use the Vite API proxy. Sign in with a local user account. The backend connects to the `ConnectPro` database. The app can run OA Prep using the bundled catalog and local invite parsing without a vector index, seed data or LLM credentials. Choose **Tags** in the form. If working in an existing checkout, replace any remote MongoDB URI and frontend API URL with local settings before starting.

Set `NVIDIA_API_KEY` or `LLM_API_KEY` on the server for Nemotron invitation extraction and grounded tips on today’s tasks. The preview remains editable and scheduler reasons are always present. Never put server keys in `VITE_*` variables. Invitation text is used for preview, and only confirmed supporting excerpts are retained with the plan. The embedding path uses the selected section, recognized practice topics, and a short weakness description with profile identifiers and common contact patterns removed.

### Atlas Vector Search

1. Set `MONGODB_URI` to a reachable Atlas URI with access to the `ConnectPro` database. Use a cluster that supports exact vector search. [MongoDB Vector Search compatibility](https://www.mongodb.com/docs/vector-search/query/aggregation-stages/vector-search-stage/)
2. Set `OA_EMBEDDING_API_KEY` for NVIDIA’s embedding endpoint, or use the existing `NVIDIA_API_KEY` or `LLM_API_KEY` if it has access. The adapter uses `nvidia/nemotron-3.5-embed-1b` and retains the first 1,024 dimensions for both passage and query embeddings. [NVIDIA model card](https://build.nvidia.com/nvidia/nemotron-3_5-embed-1b/modelcard)
3. From `backend`, run `npm run oa:seed`, then `npm run oa:backfill`. Seed upserts by stable resource ID. Backfill skips matching text hashes and model/dimension versions and resumes on rerun.
4. In Atlas, create a **Vector Search** index on `ConnectPro.oa_resources` named `oa_resources_vector` using [backend/config/oa-vector-index.json](backend/config/oa-vector-index.json). Set `OA_VECTOR_INDEX` server-side if using another name. Wait for the index to become queryable. Its filters cover stable catalog IDs, section, difficulty, estimated minutes and embedding model version.
5. Choose **Hybrid** in OA Prep or run the benchmark below. The server falls back to tags for an unavailable or partially populated index and shows the retrieval mode that served the plan. Development logs give a configuration or index diagnostic without query text.

Tags rank by matching normalized topic phrases and then stable ID. Hybrid uses reciprocal rank fusion with `k = 10` over Atlas semantic ranks and positive tag-match ranks. Both modes use the same section, difficulty and duration eligibility and the same bundled catalog IDs. Links come from that catalog. An index with incomplete eligible coverage triggers fallback so stale or missing embeddings cannot appear as a successful benchmark.

### Demo and evaluation

Run these from `backend`:

```sh
npm run oa:test
npm run oa:demo
npm run oa:evaluate -- --tags-only
npm run oa:evaluate
```

The demo starts seven days before a coding-and-aptitude OA with 90 minutes per day. It logs **Needed a Hint**, skips a day without logging outcomes, and verifies the timed retry moves to the return date while the completed attempt, deadline and minute limits are preserved. To try the interactive flow, choose **Fill synthetic example**, review the suggested format, confirm it, open a practice problem and log an outcome. Refresh to see the recorded result and upcoming retry.

The benchmark uses 12 fixed synthetic cases and manually labeled relevant resource IDs. Each case prints its top three IDs, relevance rank, served mode and time for each requested mode. The summary reports Hit@3, MRR@3, median retrieval latency and sample size. Hybrid latency includes the embedding request and Atlas query. If any case falls back, the command exits with status 2 and suppresses aggregate hybrid metrics. The tag-only run requires no credentials.

#### Observed live run

All 12 cases used the requested modes, with zero fallbacks.

| Mode | Samples | Hit@3 | MRR@3 | Median retrieval |
| --- | ---: | ---: | ---: | ---: |
| Tags | 12 | 58.3% | 0.528 | 0.087 ms |
| Atlas hybrid | 12 | 100% | 1.000 | 405.882 ms |

| Case | Tag top three | Hybrid top three |
| --- | --- | --- |
| prefix-hash | subarray-sum, longest-substring, pivot | subarray-sum, longest-substring, two-sum |
| brackets | binary-search, climbing-stairs, coin-change | valid-parentheses, binary-search, merge-intervals |
| halves | binary-search, climbing-stairs, pivot | binary-search, climbing-stairs, two-sum |
| grid | binary-search, climbing-stairs, coin-change | number-islands, climbing-stairs, coin-change |
| window | longest-substring, binary-search, climbing-stairs | longest-substring, subarray-sum, pivot |
| rates | blood-relations, number-series, percentage | time-work, speed-distance, ratio |
| percentage | percentage, profit-loss, blood-relations | percentage, profit-loss, number-series |
| trips | blood-relations, number-series, percentage | speed-distance, time-work, percentage |
| dice | probability, blood-relations, number-series | probability, percentage, number-series |
| join | networks, oop, os | sql-joins, sql-select, sql-aggregates |
| groups | sql-aggregates, networks, oop | sql-aggregates, sql-joins, networks |
| processes | networks, oop, os | os, oop, networks |

An assessment date without a start time includes that local day. An explicit start time caps that day’s practice by the minutes before the assessment. For an ambiguous clock time on a daylight-saving transition, the scheduler uses the earlier occurrence. A skipped task stays in the log, and an outcome submission for the same task returns the saved result. Plans, tasks and outcomes share one owner-scoped MongoDB document with optimistic concurrency for updates.

### Ask about my prep

Run the backend with `npm start` and the frontend with `npm run dev` in their respective directories. Sign in at `http://localhost:5173/oa-prep`, open a saved plan, and use **Ask about my prep** below **Today’s Plan**. The two question buttons submit immediately. Direct catalog questions also work with a new plan that has no attempts.

The assistant uses the existing server-side `NVIDIA_API_KEY` or `LLM_API_KEY` for native Nemotron function calls. It can read recent saved outcomes and today’s schedule or search the catalog using the selected plan’s retrieval mode. Asking leaves the plan and its history unchanged. The server writes factual answers from the tool evidence and resolves links against the catalog. The request allows three tool calls and a 20-second deadline. Keep verbose LangChain and LangSmith tracing disabled for this endpoint to keep question text and tool payloads out of diagnostic logs. [Nemotron function calling support](https://build.nvidia.com/nvidia/nemotron-3.5-lightning-30b-a3b)

From `backend`, run:

```sh
npm run oa:test
npm run oa:assistant:evaluate
npm run oa:assistant:evaluate -- --tags
npm run oa:assistant:evaluate -- --demo
```

`oa:test` runs the planner regressions and deterministic assistant tests with simulated model responses. The evaluation commands call the live model with fixed synthetic plans. The default uses the Atlas catalog and reports any tag fallbacks. `--tags` uses the real bundled catalog without an Atlas connection and still requires NVIDIA credentials. The evaluator prints the expected and actual tool sequences, required facts, forbidden claims, canonical resource links and separate pass counts for each metric.

For the interview demo, `--demo` runs two live questions:

1. **What did I struggle with last time?** Call `get_plan_progress` once. The fixture records **Needed a Hint** on **Two Sum**.
2. **What should I practise today?** Call `get_plan_progress` first. The fixture has a prefix-sums difficulty, 15 minutes available, and no task scheduled today. The model then calls `search_practice_resources` and selects **Find Pivot Index**, a 15-minute prefix-sums exercise.

The catalog’s SQL joins exercise is estimated at 20 minutes. The 15-minute SQL joins fixture expects an explicit no-match answer, and the 20-minute fixture expects the SQLBolt link.

In the verified live NVIDIA and Atlas run, tool selection passed **8/8**, saved-outcome accuracy **3/3**, resource grounding **3/3**, missing-evidence handling **3/3**, and overall answer facts **8/8**, with zero retrieval fallbacks. An earlier run returned the right scheduled exercise but unnecessarily searched the catalog after reading progress. That case passed answer accuracy and failed tool selection.
