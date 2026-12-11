# Main database source recovery — 12 December 2026

This is a repository source repair, not a deployment or a migration.

- Failing main revision: `778777b8e028eed3b9c4482e333c885983f8e5d7`.
- [Observed CI](https://github.com/sayenooo/ActivityMap/actions/runs/48837284459): mobile 4681/4682, API passed, database 1/2. The remaining mobile error was ENOENT for `database/proposal/lifecycle_v300.sql`. The database fixture failed with SQLSTATE 42601 at a malformed dollar delimiter.
- Recovery source: [Night Edition revision](https://github.com/sayenooo/ActivityMap/tree/9eeb0d321012778eaafd35e30afefd582d540527).
- Main schema had 125156 bytes, repeated table and function definitions, incomplete declarations and malformed dollar delimiters. The retained candidate schema is 28223 bytes and contains the same set of public/private SQL function names. The candidate test file retains all 16 existing named tests and adds the username privacy test.
- Restored the exact three files listed below from that fixed revision. No new access policy was invented and no test removed. The lifecycle proposal remains review-only; it is not automatically applied by the fresh schema test. The legacy baseline's chat window and the proposed cutoff remain distinct.
- The previous malformed source remains in Git history.

| File | Source blob SHA |
| --- | --- |
| `database/schema.sql` | `73e73680fde0b1f317639e71eaa677bf58b2831d` |
| `database/tests/schema.test.mjs` | `26428ff303518f2f0db4ba968d41030444c613ba` |
| `database/proposal/lifecycle_v300.sql` | `3dd63b40741b720e826f64108fbd93ba0c94d39c` |

Verification: run the existing GitHub Actions mobile, database and API jobs. Results pending at time of commit. No changes to Supabase, Render or device configuration. Candidate branch acceptance remains separate.

## Verified recovery result

[Run 48838090543](https://github.com/sayenooo/ActivityMap/actions/runs/48838090543), source revision `f5062e834a2a571203fcfe7170175bedbb04f6e8`: all three jobs passed. Mobile: 4682 passed, 0 failed, 1 Windows-only PowerShell parser check skipped on Linux; dependency-free smoke 5/5. Database: 17/17 including username privacy. API job passed. These results apply to the main recovery revision, not to the separate v341 candidate or deployed Supabase. No live database migration was executed.
