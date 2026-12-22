# Evidence and Reporting

How to label claims and write findings so another engineer can act on them without
re-doing the audit.

## Evidence labels

Use exactly one per claim.

| Label          | Meaning                                                               | Requirement                                                          |
| -------------- | --------------------------------------------------------------------- | -------------------------------------------------------------------- |
| **VERIFIED**   | Read directly in the working tree or the fetched authoritative source | Cite path + symbol (and line where useful), or the source + URL/date |
| **INFERRED**   | Deduced from VERIFIED facts                                           | State the deduction explicitly                                       |
| **UNRESOLVED** | Sources conflict or the claim could not be confirmed                  | Report both sides; never pick silently                               |
| **UNVERIFIED** | Assumed or not checked                                                | Say so; do not soften it to "probably fine"                          |

A README table, CHANGELOG entry or memory is not evidence. The code and the pinned
official Pulumi Cloud REST API reference are.

## Severity rubric

| Severity    | Use when                                                                                        |
| ----------- | ----------------------------------------------------------------------------------------------- |
| **blocker** | The operation cannot work at all for the documented use case, or leaks a secret.                |
| **high**    | A documented, common path produces a wrong request/response; data loss or security exposure.    |
| **medium**  | Edge case, missing validation, misleading UI, or maintainability risk with a realistic failure. |
| **low**     | Cosmetic, naming, docs, or a latent risk unlikely to fire.                                      |
| **info**    | Observation or question; no action required.                                                    |

Severity is about impact, not confidence. A confident cosmetic issue is still low; an
unproven security suspicion can still be high if the impact would be severe.

## Categories

| Category                 | Meaning                                                                                                       |
| ------------------------ | ------------------------------------------------------------------------------------------------------------- |
| **confirmed defect**     | A source proves the code wrong.                                                                               |
| **potential defect**     | Suspicious but unproven; needs a runtime check or a doc that is missing.                                      |
| **unverified behaviour** | Not checked; explicitly out of scope for this audit.                                                          |
| **accepted limitation**  | A deliberate, documented choice (for example, deprecated `secretsProvider` fields intentionally not exposed). |

## Finding template

```text
Severity:      blocker | high | medium | low | info
Category:      confirmed defect | potential defect | unverified behaviour | accepted limitation
Resource/op:   <resource>:<operation>  (or "cross-cutting")
Location:      <exact path> — <symbol>  (line where useful)
Evidence:      <what you read/fetched; the source and its URL/date>
Expected:      <the authoritative contract, with the source>
Observed:      <what the code does>
Impact:        <runtime effect on a workflow>
Correction:    <minimal recommended change>  (do NOT apply in a read-only audit)
Verification:  VERIFIED | INFERRED | UNRESOLVED | UNVERIFIED
```

## Worked example

```text
Severity:      high
Category:      confirmed defect
Resource/op:   cross-cutting (CI)
Location:      .github/workflows/ci.yml — on.push.branches; Install dependencies step
Evidence:      Read ci.yml (triggers on `main`, `npm ci`, `npm run lint`,
               `npm run build`) and package.json (packageManager pnpm@12.4.2,
               `typecheck: tsc --noEmit` script).
Expected:      A gate that matches the repo: pnpm install, and typecheck run on the
               actual default branch (`master`).
Observed:      CI installs with npm, never runs typecheck, and never triggers on the
               default branch (`master`).
Impact:        Type errors and pnpm-only build behaviour ship uncaught; `master`
               pushes get no CI signal.
Correction:    Align ci.yml with pnpm + master and add the typecheck step.
Verification:  VERIFIED (both files read)
```

Note how the example separates what is proven (the drift exists) from the judgement
(the CI, not the repo, is out of date).

## Rules

1. Cite the file and symbol for every code claim; cite the source + URL/date for every
   API claim.
2. State explicitly what you did **not** verify — including whole tiers (e.g. "no live
   instance was contacted; Tier 3 not run, no authorization was given").
3. Never assert "no issues" without naming what you inspected and what you ran.
4. A check you did not run is **not run** with the reason — never "passed". In
   particular: there is no `test` script in this package; claiming "tests pass" is
   always false. `typecheck` exists but CI does not run it — report that honestly.
   Report the gates that exist (`pnpm run lint`, `pnpm run build`, `pnpm run
typecheck`, scoped Prettier) with their real output.
5. Distinguish a confirmed defect from a potential defect, unverified behaviour and an
   accepted limitation.
6. Do not propose a rewrite when a minimal correction is enough.
7. Do not apply the correction. A verification-only audit is read-only.
8. Keep one finding per block; do not bundle unrelated issues.
9. Prefer exact line numbers from tool output; do not guess.
10. If you cannot pin the official reference URL/date, say the claim is UNVERIFIED.

## Anti-patterns

- "Looks correct" without naming the contract source.
- "Tests pass" when only lint/build/typecheck ran — or when the script does not exist.
- Treating a README/CHANGELOG entry as proof of what the code does.
- Reporting a speculative bug as confirmed.
- Reporting a style preference as a defect.
- Editing the code while claiming to audit it.
- Omitting the impact ("what breaks in a workflow").
- Hiding an UNRESOLVED docs/behaviour conflict by choosing the more convenient side.
- Reporting a repository-wide Prettier failure on untouched files as a defect of the
  change under audit (scope checks to touched files; report pre-existing failures as
  observations).

## Related references

- Layers and checklist: [`verification-matrix.md`](verification-matrix.md)
- Defect classes: [`defect-patterns.md`](defect-patterns.md)
- Connector usage: [`mcp-methodology.md`](mcp-methodology.md)
