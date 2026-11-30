# Release Flow Lab

A tiny web page and a real CI/CD setup for practising a **tag-based release
flow** with three environments: develop, staging and production.

- Every release is a **tag**: `v1.2.0-rc.1-staging`, `v1.2.0-prod`. Tags never move.
- Two branches only **point at** a tag: `staging` (what testers see) and
  `production` (what users see). Nobody commits on them.
- Moving one of those branches starts the pipeline. A guard checks the tag,
  and someone **approves** the deploy.
- Production only accepts a commit that passed staging.

```mermaid
%%{init: {'gitGraph': {'mainBranchName': 'develop'}}}%%
gitGraph
  commit
  commit tag: "v1.0.0-rc.1-staging"
  branch fix/login-button
  commit tag: "v1.0.0-rc.2-staging + v1.0.0-prod"
  checkout develop
  commit id: "new work"
  merge fix/login-button
  commit tag: "v1.1.0-rc.1-staging"
```

Each environment is published to GitHub Pages:

| Environment | URL | Deploys when |
| --- | --- | --- |
| develop | `https://<you>.github.io/release-flow-lab/develop/` | A pull request is merged into `develop` |
| staging | `https://<you>.github.io/release-flow-lab/staging/` | `staging` moves to a `v*-staging` tag, and you approve |
| production | `https://<you>.github.io/release-flow-lab/production/` | `production` moves to a `v*-prod` tag that also passed staging, and you approve |

Every environment's page draws the whole flow: develop → staging → production,
each with its version, commit, build time and features, and what is still
waiting to move along. Each page reads the others' `version.json`.

## Start here

1. [Set it up on GitHub](docs/SETUP.md), step by step (about 20 minutes).
2. Read [the workflow](docs/WORKFLOW.md) (5 minutes).
3. Do [the exercises](docs/EXERCISES.md): release, fix, promote, hotfix, roll back, and try to break it.
4. Using GitLab? [Same flow, GitLab names](docs/GITLAB.md).

## Run it locally

Node 20 or newer, no dependencies.

```bash
npm test
npm run build      # writes dist/ for one environment
npm run preview    # sample develop, staging and production at http://localhost:4173/staging/
```

## Layout

| Path | What |
| --- | --- |
| `app/` | The page. Each feature is a one-line file in `app/features/*.txt`, so branches never conflict on a list. |
| `scripts/build.mjs` | Writes `dist/index.html` and `dist/version.json` (environment, version, commit, build time, features). |
| `scripts/preview.mjs` | Local preview of all three environments with sample data. |
| `scripts/tag-check.sh` | The release guard, shared by GitHub Actions and GitLab CI. |
| `.github/workflows/` | `ci.yml` checks pull requests; `deploy.yml` deploys all three environments. |
| `examples/gitlab/` | The same pipeline for GitLab CI. |

## License

MIT, see [LICENSE](LICENSE).
