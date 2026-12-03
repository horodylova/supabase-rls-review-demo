# Supabase RLS review demo

Five policy flaws in a school enrolment schema, reproduced with real requests against a running local Supabase stack, then closed with one fix file. All data is invented.

## Requirements

- Docker Desktop, open and running
- Node 20
- jq (`brew install jq` on macOS)

## Run

```bash
npm install
npm run start
npm run reset
npm run attack
```

Run a single step with `npm run attack -- 3`.

To show the fixes:

```bash
npm run fix
npm run attack
```

Every step then reports `blocked`. Run `npm run reset` to return to the vulnerable state.

## Test accounts

Password for all: `Demo-password-2026`

| Account | Role |
|---|---|
| parent.rivera@example.test | parent, Rivera family (2 children) |
| parent.okafor@example.test | parent, Okafor family (1 child) |
| office@example.test | staff, set in app_metadata |
| nurse@example.test | health_viewer, set in app_metadata |

## Findings

| # | Severity | Policy | What happens |
|---|---|---|---|
| 1 | Critical | `read health docs` | Any signed-in user lists, signs and downloads every child's health document. Signed links bypass the logged viewer. |
| 2 | Critical | `staff read all` | `user_metadata` is writable by the user. A parent sets `role: staff` on their own account and reads every student. |
| 3 | High | `get_student()` | `security definer` skips RLS and the function is executable by `anon`. Any student record is returned by ID without signing in. |
| 4 | Medium | `guardian updates own` | No column limits. A parent approves their own enrolment and writes staff notes. Moving a child to another family fails, because Postgres applies `USING` to the new row when `WITH CHECK` is missing. |
| 5 | High if `guardians` allows it | `guardian reads own` | The policy is correct, but it is only as safe as `guardians`. This demo gives `guardians` a self-insert policy, a common pattern. A parent links themselves to another family and reads it through the correct-looking policy. |

## Fixes

`fixes/fix.sql`:

1. Health documents readable only by `health_viewer` from `app_metadata`. If parents need their own child's documents, that belongs in a server function that checks the family, signs a short link and writes the log entry.
2. Staff role read from `app_metadata`, which only the service role can set.
3. `get_student()` changed to `security invoker` with `search_path = ''`, execute revoked from `public` and `anon`.
4. Explicit `WITH CHECK`, table-level `UPDATE` revoked, parents allowed to update named columns only.
5. Self-insert into `guardians` removed. Staff or a server function creates family links.

## Layout

```
supabase/migrations/   schema with the five original policies
scripts/setup.mjs      users, families, students, health documents
scripts/attacks.sh     the requests for each step, with verdicts
fixes/fix.sql          corrected policies
```
