# crabpot agent notes

- Keep this repo fixture-driven. Add plugins to `crabpot.config.json`; do not
  hardcode fixture lists in scripts.
- External plugin code lives under `plugins/` as git submodules. Do not vendor or
  rewrite external plugin source here.
- Default checks must stay cheap and credential-free. Live tests require explicit
  opt-in and secrets.
- Prefer seam labels over product categories: `dynamic-tool`, `llm-observer`,
  `gateway-service`, `provider-capability`, and similar.
- Treat `openclaw` package dependencies as host-linked inputs owned by the
  inspector/workspace plan, not as upstream plugin install findings.
- When plugin-inspector behavior or package versions change, update both the
  source ref and generated report/test expectations. After npm publish, update
  the package pin and run both source-mode and package-mode smoke checks.
- When adding a fixture, explain the unique seam it covers in `why`.

## Shared Maintainer Skills

Before Crabbox work, read [shared skill installation](.agents/skills/AGENTS.md).

## Pull requests

- Keep **Allow edits from maintainers** enabled for pull requests so maintainers
  can help update the branch when needed.

## Source comments

- Omit explanatory source comments by default. Use clear names, types and focused tests instead of prose.
- Do not add PR-history notes (`#12345`, "removed old code"), test step narration, regex restatements, or fake/detached `// SAFETY:` labels.
- Never add `@ts-ignore` or `@ts-nocheck` (use `@ts-expect-error` only for negative type tests). Lint disables must name explicit rule(s); never add blanket disables.
- Preserve legal notices, shebangs, consumer-verified machine directives, type tags and public API contract docs. External OS, vendor or protocol constraints that cannot be encoded in code or tests require reviewer verification — do not invent comment tag bypasses.
