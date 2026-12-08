# DSH Tool Discovery

**Keep frequent tool inputs complete. Load complex parameter details only when needed.**

A plugin for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) and its TypeScript Programmatic Tool Calling (PTC) runtime. PTC lets an agent call several tools from one program. This plugin keeps useful signatures in the model's tool SDK and places detailed documentation in conversation history on demand.

[中文](README.zh.md) · [Design](docs/design.md) · [Evaluation](docs/evaluation.md) · [Reproduce](docs/reproduce.md)

## One-command install

With DSH `0.2.1-alpha.2` and pnpm on PATH, install the prebuilt bundle directly from GitHub:

```bash
dsh plugin --profile headless add https://raw.githubusercontent.com/degraw4/dsh-tool-discovery/bundle-v0.2.1/dist/degraw4-dsh-tool-discovery-0.2.1.tgz
```

The bundle enables TypeScript PTC with selective tool documentation in that
profile only. Do not combine it with a manual `tool-documentation` overlay or
another tool presentation plugin. No credentials are required to install.
Check the loaded layer with `dsh --profile headless --dump-config`; uninstall
with `dsh plugin --profile headless remove @degraw4/dsh-tool-discovery`.
Profiles other than headless have not been verified. The optional MCP adapter
is still available from a source build and is not included in this bundle.

## How it works

1. Small schemas and tools listed in `alwaysInline` keep complete parameters in the SDK.
2. Other large schemas retain the tool name, description, top-level argument names, types, required fields, and return type. Nested details are deferred.
3. The model calls `tool_help` with exact tool names or a configured group. Complete schemas return as tool results, without expanding the static SDK.
4. Execution still uses native tool registration, scope checks and full parameter validation. Documentation lookup grants no permissions.

```yaml
presentation: selective
deferSchemaBytes: 1024
alwaysInline:
  - mcp__excel__format_range
  - mcp__excel__set_sheet_layout
```

```ts
// The model reads the returned definition in its next step.
console.log(await tools.tool_help({ names: ['mcp__excel__create_chart'] }))
```

A fixed SDK avoids changing its prefix during documentation discovery. It does not guarantee provider cache hits. The host chooses frequent tools before execution; there is no query-keyword router.

## Recorded engineering result

Across four spreadsheet tasks and **40 successful executions per strategy**, selective documentation with two frequent tools kept inline used **6.5% less estimated model cost** and **3.1% fewer model requests**, with essentially unchanged mean elapsed time.

| Metric | Full PTC | Selective PTC with frequent tools inline | Change |
| --- | ---: | ---: | ---: |
| Successful executions | 40 | 40 | — |
| Usage-based estimated cost | ¥6.7084 | ¥6.2718 | **−6.5%** |
| Model requests | 416 | 403 | **−3.1%** |
| Mean elapsed time | 63.92s | 63.83s | −0.1% |
| Non-cached input tokens | 1,385,262 | 1,217,760 | **−12.1%** |

Both configurations use `deepseek-flash`, high reasoning, a 65,536-token output limit, and 78 real MCP tools. Nine complex tool inputs use deferred details in the candidate. Offline SDK size is 92,682 → 72,587 UTF-8 bytes (−21.7%); this is not a token measurement. Two tasks are adapted from public Toolathlon tasks; two are derived tasks using its public spreadsheet data.

Each task and strategy has ten repeat positions, using the first normally completed, artifact-verified execution at each position. The four tasks were used during development; they are not an official Toolathlon leaderboard submission. Costs use recorded API usage and frozen rates. See [method and results](docs/evaluation.md).

## Try it

To build from source instead, use a built DSH checkout at `d743267388641bc76f17c45ce8b4c231aed1d32c`:

```bash
node scripts/bootstrap.mjs /path/to/deepseek-harness
npm test
npm run typecheck
npm run build
```

Mount `lib/tool-docs.mjs` as a Cordis plugin using TypeScript PTC. See [configuration](examples/README.md) and [setup](docs/reproduce.md).

Recompute the recorded numbers without a model, credentials or data downloads:

```bash
python3 -m unittest discover -s bench -p 'test_*.py'
python3 bench/report.py --check
```

## Repository contents

| Location | Purpose |
| --- | --- |
| `src/` | Scoped documentation lookup, pagination, minimum signatures and SDK rendering |
| `tests/` | Lifecycle, scope, signature, schema and frequent-tool checks |
| `bench/` | Public task retrieval, real tool servers, deterministic graders and fixed-schedule runner |
| `results/` | Numerical execution records, per-request usage and a reproducible report |
| `patches/` | Shared MCP output metadata and spreadsheet inspection support |

Upstream workbooks and original evaluators are downloaded at pinned revisions. Credentials, private tool collections, full conversations and generated workbooks are not distributed.

## License

Project code is MIT. Upstream code and datasets retain their terms; see [third-party notices](THIRD_PARTY_NOTICES.md).
