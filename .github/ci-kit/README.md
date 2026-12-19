# The CI kit

One way of testing a pull request, the same in every Proxa repo. A pull request into `develop` runs `ci.yml`. The
workflow asks the Tests portal (inside Operations, `https://operation.proxalabs.com/tests`) what to run, runs it,
decides in one place whether the pull request may merge, and tells the portal what happened.

The design is in proxa-operations: `docs/superpowers/specs/2026-12-16-tests-portal-design.md`. This file is the
working guide: what is in this folder, and how to wire a repo.

## What is in this folder

| File | Same in every repo? | What it is |
|---|---|---|
| `kit.mjs` | yes, byte for byte | the commands a workflow runs: `plan`, `detail`, `api-diff`, `gate`, `report`, `pr-closed` |
| `tools.sh` | yes | installs one pinned scanner (gitleaks, trivy, semgrep, pip-audit), checksum checked |
| `node-test-reporter.mjs` | yes (repos that test with `node --test`) | records which test files ran and which tests failed |
| `README.md` | yes | this guide |
| `checks.json` | no | this repo's catalog: every check, what it tests, its default state, its jobs |
| `inventory.*` | no | prints this repo's endpoints from its code |
| `migrations.*` | no | this repo's migrations check, where it has a database |
| `kit.test.mjs`, `node-test-reporter.test.mjs` | only in proxa-operations | the kit's own tests |

`kit.mjs` belongs to proxa-operations. To change it, change it there (its tests run there), then copy the file to
the other repos unchanged. The portal shows the hash of each repo's copy, so a copy that drifted is visible.

## How a run goes

```
plan ──► changes ──► build, the suites, api, the extras ──► ci ok ──► report
```

1. **plan** sends the catalog to the portal with GitHub's own signed token for the run (no stored secret) and gets
   back a state for each check: **required** (a failure blocks the merge), **report** (it runs, a failure is shown
   and does not block) or **off** (it does not run). If the portal does not answer, the `default` of each check in
   `checks.json` is used and the run says so. `build` is locked: it is always required.
2. Every other job runs only when its check is not off, and, as before, only when the change touches its part of
   the repo.
3. Jobs leave a small file saying what they tested (`ci-detail-<check>.json`) and upload it.
4. **ci ok** is the one check the branch rule requires. It is red when a required check failed or was cancelled,
   or when `plan` or `changes` did not succeed. A job that is not part of any check must pass or be skipped.
5. **report** sends the run to the portal: the pull request, who opened it, who wrote its commits, each check with
   its result and what it tested. It never fails the run. A run that was cancelled (a newer push replaced it) is
   not reported.

`pr-closed.yml` tells the portal who merged and who approved. `release-gate.yml` answers `ci ok` on a pull request
from `develop` into `master` (a release is not tested again) and is red for any other branch: a check belongs to a
commit, so a green one handed to a branch opened into `master` would turn that branch's pull request into `develop`
green too. Delete the file once the organization's rule asks for `ci ok` on `develop` only.

Nothing in this needs a secret. If the portal is down or not deployed, pull requests are tested with the defaults.

## `checks.json`

```json
{ "kit": 1, "repo": "proxa-operations", "checks": [
  { "id": "server-tests", "title": "Server tests", "group": "Tests", "default": "required",
    "jobs": ["server"], "job_names": ["server tests"],
    "what": "One or two plain sentences: what this check really runs and against what." } ] }
```

| Field | Meaning |
|---|---|
| `id` | letters, digits, `.`, `-`, `_`. Never reuse an id for something else: the portal keeps history by id |
| `title`, `group` | shown in the portal. Groups in use: `Build`, `Tests`, `API`, `Extras` |
| `what` | shown in the portal next to the check. Say what it runs, in words a non-engineer can follow |
| `default` | `required`, `report` or `off`: the state when the portal has not chosen one, or does not answer |
| `locked` | `true` only on `build`: always required, cannot be changed in the portal |
| `jobs` | the workflow job ids that make up the check. A matrix job is one id |
| `job_names` | the start of each job's display `name:`, in the same order as `jobs`. The report uses it to link to the job and to time it. A matrix job named `backend (1)`, `backend (2)` has the prefix `backend (` |
| `changes` | only on `api-exists`: how much a changed input or output weighs. `report` (recommended) means a removed endpoint blocks and a changed one is only shown |

Ids that mean the same thing in every repo: `build`, `api-exists`, `migrations`, `deps-audit`, `secret-scan`,
`sast`, `image-scan`. Every existing suite keeps one check of its own.

Defaults: `build` and the repo's existing suites `required`; `api-exists` `required` with `"changes": "report"`;
the five extras `report`.

A check that is in `checks.json` must have every one of its jobs in the `needs` of both `ci ok` and `report`, or
the gate reads it as failed.

## Wiring a repo

Start from `.github/workflows/ci.yml` of proxa-operations and keep its shape.

**Triggers.** `pull_request` into `develop` only. Keep the `concurrency` block that cancels an older run.

**Permissions.** `contents: read` at the top. Only `plan`, `report` and the job of `pr-closed.yml` add
`id-token: write`; `report` also `actions: read` and `pull-requests: read`. No job gets a secret.

**Only these actions are allowed by the organization:** everything under `actions/*` and `github/*`, and
`astral-sh/setup-uv`, `aws-actions/configure-aws-credentials`, `aws-actions/amazon-ecr-login`,
`docker/setup-buildx-action`, `dorny/paths-filter`, `hashicorp/setup-terraform`, `oven-sh/setup-bun`,
`shivammathur/setup-php`. Anything else makes the whole workflow refuse to start. Pin each action to a commit, as
the existing workflows do.

**Every job that belongs to a check** gets `needs: [plan]` (plus `changes` where it is path-filtered) and

```yaml
    if: ${{ fromJSON(needs.plan.outputs.states)['<check id>'] != 'off' }}
```

combined with its path filter where it has one:

```yaml
    if: ${{ needs.changes.outputs.backend == 'true' && fromJSON(needs.plan.outputs.states)['backend'] != 'off' }}
```

Do not use `continue-on-error` on a job to make a report-only check green. The job goes red, `ci ok` stays green,
and the portal shows the failure. That is the point of "report".

**plan, ci ok, report.** Copy the three jobs from proxa-operations and put this repo's job ids in the two `needs`
lists (`report` also needs `ci-ok`). The job id is `ci-ok`, its `name:` is `ci ok`.

**What each job tested.** After the job's work, in steps with `if: ${{ !cancelled() }}` and
`continue-on-error: true`, write the detail and upload it:

```yaml
      - if: ${{ !cancelled() }}
        continue-on-error: true
        run: node .github/ci-kit/kit.mjs detail --check backend --junit ci-junit.xml
      - if: ${{ !cancelled() }}
        uses: actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9 # v7.0.2
        with:
          name: ci-detail-backend
          path: ci-detail-*.json
          if-no-files-found: ignore
          retention-days: 7
```

A matrix job adds `--shard ${{ matrix.shard }}` and names its artifact `ci-detail-backend-${{ matrix.shard }}`.
The portal adds the shards up. The artifact name must start with `ci-detail-`.

Where the detail comes from:

| The job runs | Add to its command | Then |
|---|---|---|
| pytest | `--junitxml=ci-junit.xml -o junit_family=xunit1` | `detail --check <id> --junit ci-junit.xml` |
| vitest | `--reporter=default --reporter=junit --outputFile.junit="$GITHUB_WORKSPACE/ci-junit.xml"` | `detail --check <id> --junit ci-junit.xml` |
| `node --test` | run the package script through the reporter: `node .github/ci-kit/node-test-reporter.mjs run ci-tests.json <script> [<package folder>]`. The script has to be a `node --test …` line; `VAR=value` words in front of it are kept | `detail --check <id> --json ci-tests.json` |
| pest, phpunit | `--log-junit ci-junit.xml` | `detail --check <id> --junit ci-junit.xml` |
| Playwright | `--reporter=list,junit` with `PLAYWRIGHT_JUNIT_OUTPUT_NAME=ci-junit.xml` | `detail --check <id> --junit ci-junit.xml` |
| a scanner that writes SARIF | its SARIF output | `detail --check <id> --sarif <file>` |
| npm audit, pip-audit, composer audit | their JSON output | `detail --check <id> --audit <file>` |
| steps with no report (a build, a lint, terraform) | give the steps an `id` | `detail --check <id> --steps '[["what the step did", "${{ steps.<id>.outcome }}"]]'` |

`--junit` takes a glob (`'reports/*.xml'`). One job can write several details for one check by giving each a
`--shard` name. The suite's own flags do not change: keep running what the repo ran before, with the report added.

## `build` (locked)

On every repo: the production code build, then `docker buildx build` of the Dockerfile(s) that `rebuild.yml`
builds, for the platform that ships, without a push; then the image started next to a throwaway Postgres (and
whatever else it cannot start without, as a service container) and its health URL called. Use only made-up
values in the environment: local addresses, closed ports, `not-a-secret`. Where an image cannot start on a
runner without a real outside service, start the app from source instead and say so in the check's `what`.
Report the stages with `detail --steps`. When `image-scan` is not off, save the image as the artifact `image`
(`docker save … | gzip > image.tar.gz`, `retention-days: 1`).

## `api-exists`

`inventory.*` prints, on stdout:

```json
{ "kit": 1, "stack": "express", "endpoints": [
  { "key": "GET /api/v1/orgs/:slug", "method": "GET", "path": "/api/v1/orgs/:slug", "group": "orgs",
    "inputs": [ { "name": "page", "type": "integer", "required": false } ],
    "outputs": [ { "name": "items", "type": "array" } ] } ] }
```

`key` is `<METHOD> <path>` and must be stable: the portal keeps each endpoint's state and history by it. `group`
is what people would call the area (the portal can set a whole group at once). `inputs` and `outputs` are optional;
give them only where the code really declares them (OpenAPI), top-level fields are enough.

| Repo | The list comes from |
|---|---|
| proxa-forge, proxa-trace | the app's own OpenAPI document (`create_app().openapi()`), with inputs and outputs |
| proxa-cue | `php artisan route:list --json` |
| proxa-identity, proxa-operations | the Express router of the assembled app |
| proxa-lp | Next's route manifest after the build, plus Payload's collections |

The lister must not call a database or the network: it reads the code. The `api` job runs it on the pull request
and on the base commit and compares:

```yaml
      - name: the endpoints of develop
        run: |
          if [ -f base/.github/ci-kit/inventory.mjs ]; then
            # develop's own lister on develop's code: a pull request cannot hide a removal by changing the lister
            node base/.github/ci-kit/inventory.mjs > base.json
          elif node .github/ci-kit/inventory.mjs --root base > base.json; then
            echo "::notice::develop has no lister yet, so this pull request's lister read develop's code"
          else
            echo "::warning::develop's endpoints could not be listed, so nothing can be seen as removed in this run"
            echo '{"kit":1,"stack":"express","endpoints":[]}' > base.json
          fi
      - name: compare
        env:
          CI_API: ${{ needs.plan.outputs.api }}
        run: node .github/ci-kit/kit.mjs api-diff --base base.json --head head.json
```

Upload both `ci-detail-*.json` and `ci-api.json` in the artifact `ci-detail-api-exists`.

A removed endpoint of a required check blocks until a super admin approves it for that pull request in the portal.
While the portal is not live nobody can approve: lower `default` of `api-exists` to `report` in that pull request
(the reviewer sees it) and put it back afterwards.

## The extras

All default to `report`. Copy the jobs from proxa-operations and change only the command.

| Check | Command | Notes |
|---|---|---|
| `deps-audit` | `npm audit --omit=dev --audit-level=high --json`, `pip-audit -f json` (on the exported requirements of what ships), `composer audit --format=json --no-dev` | what ships, not dev tools. Several ecosystems in one repo: one step each, each with its own `--shard` |
| `secret-scan` | `gitleaks git . --redact --no-banner --log-opts="--no-merges $BASE..$HEAD" --report-format sarif --report-path gitleaks.sarif --exit-code 1` | needs `fetch-depth: 0`. Always `--redact` |
| `sast` | `semgrep scan --config p/default --metrics=off --baseline-commit "$BASE" --error --quiet --sarif --output semgrep.sarif` | needs `fetch-depth: 0`. Only what the pull request adds is reported |
| `image-scan` | `trivy image --input image.tar --scanners vuln --severity HIGH,CRITICAL --ignore-unfixed --quiet --format sarif --output trivy.sarif --exit-code 1` | `needs: [plan, build]`, downloads the artifact `image` |
| `migrations` | this repo's own script | on an empty database, and on top of develop's schema |

Each of them keeps the tool's exit code and writes the detail whatever it was:

```yaml
        run: |
          code=0
          <the command> || code=$?
          node .github/ci-kit/kit.mjs detail --check <id> --sarif <file> || true
          exit "$code"
```

Pinned versions (in `tools.sh`, checksum checked for the binaries):

| Tool | Version |
|---|---|
| gitleaks | 8.30.1 |
| trivy | 0.77.0 |
| semgrep | 1.189.0 (its rules, `p/default`, are fetched from semgrep.dev at run time) |
| pip-audit | 2.10.1 |

## Trying it without GitHub

```bash
# the selection with no portal: the defaults
GITHUB_REPOSITORY=proxalabs/<repo> node .github/ci-kit/kit.mjs plan

# the endpoint comparison
node .github/ci-kit/inventory.mjs > head.json            # or this repo's lister
node .github/ci-kit/inventory.mjs --root ../develop-checkout > base.json
CI_API='{"default":"required","overrides":{},"approved":[],"changes":"report"}' \
  node .github/ci-kit/kit.mjs api-diff --base base.json --head head.json

# the gate, with results written by hand
NEEDS='{"plan":{"result":"success"},"build":{"result":"success"},"server":{"result":"failure"}}' \
CI_STATES='{"build":"required","server-tests":"required"}' node .github/ci-kit/kit.mjs gate
```

Check the YAML with `actionlint` before pushing. The first pull request of a conversion runs with the defaults
and proves the workflow; `report` logs that the portal did not answer if it is not live yet, and stays green.

## What is deliberately not here

- No secret, no stored token, no GitHub App.
- No test that calls a deployed environment or a real outside service.
- Hand-written journeys for the flows that must never break are the suggested next step (design §12).
