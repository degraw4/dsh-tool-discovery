# Recorded evaluation

## Result

Across four spreadsheet tasks and 40 successful executions per strategy, selective tool documentation used **6.5% less estimated model cost**, **3.1% fewer model requests** and **12.1% fewer non-cached input tokens**. Mean elapsed time was essentially unchanged.

| Metric | Full PTC | Selective PTC with frequent tools inline | Change |
| --- | ---: | ---: | ---: |
| Successful executions | 40 | 40 | — |
| Estimated cost | ¥6.70841040 | ¥6.27175200 | −6.5% |
| Model requests | 416 | 403 | −3.1% |
| Mean elapsed time | 63.92s | 63.83s | −0.1% |
| Non-cached input tokens | 1,385,262 | 1,217,760 | −12.1% |
| Cache-read tokens | 13,794,560 | 11,846,400 | −14.1% |
| Output tokens, including reasoning | 423,263 | 420,297 | −0.7% |

Input accounts for most of the estimated saving; output totals are close. Per-task cost changes are +1.3% for data transformation, −14.3% for market research, −1.8% for the chart report, and −10.5% for the validation report. Selective documentation was therefore not cheaper on every task.

## Configuration

| Setting | Both strategies |
| --- | --- |
| Model | `deepseek-flash`, thinking enabled, reasoning effort `high` |
| DSH revision | `d743267388641bc76f17c45ce8b4c231aed1d32c` |
| Toolathlon revision | `9be8d8fe07a497b18ee61e3f2ae694e9797f39eb` |
| Tool inventory | 14 filesystem, 46 Excel, 9 PDF, 9 memory: 78 tools plus `tool_help` |
| Execution | Native TypeScript PTC; fresh process, Session and isolated workspace per attempt |
| Maximum output | 65,536 tokens per model request |
| Other limits | 80 model requests, 400 tool calls and 30 minutes per attempt |
| Spill | Native tool-result spill threshold of 12,500 tokens |
| Shared compatibility | Documented MCP output metadata and Excel inspection patch |
| Presentation | `full` versus `selective`; schema threshold 1,024 UTF-8 bytes |
| Complete frequent-tool inputs | `mcp__excel__format_range`, `mcp__excel__set_sheet_layout` |

Full PTC exposes all input schemas. The candidate keeps complete inputs for 69 tools and top-level signatures for nine tools. Tool access, implementations, task prompts and graders are shared; documentation instructions follow each presentation strategy. No grader feedback is added to the model prompt. Both arms use the same per-attempt allowance, reserved before admission.

## Tasks and deterministic acceptance

| Task | Origin | Required output | Acceptance |
| --- | --- | --- | --- |
| `excel-market-research` | Public Toolathlon adaptation | Segment growth-rate workbook | Upstream checker plus required-column and row-count validation |
| `excel-data-transformation` | Public Toolathlon adaptation | Structured spreadsheet matching the supplied source and template | Upstream checker and original ground truth |
| `market-chart-report` | Derived from public market data | Three-series chart with prescribed values and layout | Numeric values, chart references, labels, formatting, frozen cells and source hash |
| `market-validation-report` | Derived from public market data | Growth audit table with validation and conditional formatting | Growth values, table and validation rules, formatting and source hash |

Task prompts and criteria are in [`bench/tasks.json`](../bench/tasks.json). Public source files and graders are fetched at a fixed revision and verified using [`bench/dataset-manifest.json`](../bench/dataset-manifest.json). All four tasks were used during development, and three share the market dataset. These are not held-out tasks or an official Toolathlon leaderboard submission. Workbook structure checks do not establish rendered visual quality.

## Measurement

For each task and strategy, ten repeat positions use the first recorded execution that finishes normally and passes its artifact grader. Selection follows execution order, producing 80 successful executions. [`bench/report.py`](../bench/report.py) calculates the table from its `successfulExecutions` population and retains the underlying records for reproducibility.

DSH's normalized `inputTokens` is non-cached input. The frozen analysis rates, in CNY per million tokens, are:

```text
estimated cost = (2 × non-cached input
                + 0.04 × cache-read input
                + 2 × cache-write input
                + 8 × output) / 1,000,000
```

The candidate used 167,502 fewer non-cached input tokens, 1,948,160 fewer cache-read tokens and 2,966 fewer output tokens. At these rates, the respective cost differences are ¥0.335004, ¥0.0779264 and ¥0.023728. Cache-write usage is zero. Output includes reasoning, and elapsed time includes process and tool-server startup.

Offline SDK size is 92,682 → 72,587 UTF-8 bytes, a 21.7% reduction. SDK bytes are not model tokens: the complete request also includes instructions, conversation history, documentation and tool results. A stable SDK permits prefix reuse but does not guarantee provider cache hits.

## Reproducibility and scope

Each public execution record has an immutable source-record hash and per-request usage. The release includes numerical evidence, without conversations, Session logs or generated workbooks. It can reproduce the accounting and selection, while a new run creates its own artifacts and grader evidence.

The observations used a frozen experimental build. Release tests and a zero-model real-tool preflight check portable packaging; the recorded batch is not a live check of later model or dependency versions. Model aliases, server caches and host conditions can change later runs. Four development tasks do not establish general cost superiority or quality equivalence. Costs use frozen analysis rates rather than a reconciled invoice, and exclude tool hosting, storage and operations.

```bash
python3 bench/report.py --check
python3 bench/report.py --output /tmp/dsh-tool-report.json
```

These commands verify recorded usage and recompute the report without API calls. The headline table is available under `successfulExecutions` in the report.
