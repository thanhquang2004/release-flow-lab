# Same flow on GitLab

Yes, the workflow is identical: the same branches, tags, git commands and
[`scripts/tag-check.sh`](../scripts/tag-check.sh). Only the buttons have
other names. A ready pipeline is in
[`examples/gitlab/.gitlab-ci.yml`](../examples/gitlab/.gitlab-ci.yml).

## Name for name

| What | GitHub | GitLab |
| --- | --- | --- |
| Pipeline file | `.github/workflows/deploy.yml` | `.gitlab-ci.yml` |
| Work reaches `develop` only by review | Ruleset: Require a pull request | Protected branch `develop`: Allowed to push = No one |
| Only maintainers move `staging` / `production` | Ruleset: Restrict updates, bypass Repository admin | Protected branch: Allowed to push and merge = Maintainers, Allowed to merge = No one |
| No force push on `production` | Ruleset "Block force pushes", no bypass | Protected branch: Allowed to force push = off |
| Only maintainers create `v*` tags | Tag ruleset: Restrict creations | Protected tag `v*`: Allowed to create = Maintainers |
| Tags never move | Tag ruleset: Restrict updates and deletions | Protected tags cannot be force-updated; deleting one needs a Maintainer |
| Deploy waits for a person | Environment: Required reviewers ("Review deployments") | Job `when: manual` + `allow_failure: false` (pipeline "blocked", click ▶) |
| Only the right branch may deploy there | Environment: Deployment branches | Protected environment (Premium) or job `rules:` on the branch |
| Retry after pushing the tag | Re-run all jobs | Retry the failed job |
| Roll back by re-deploying | Re-run the old run's Deploy job (within 30 days) | Operate > Environments > Re-deploy |
| Notifications | Run summary + `CHAT_WEBHOOK_URL` secret | Integrations (Slack, Teams) or a `curl` job |

## One difference that matters for cloud sign-in

If the deploy signs in to a cloud (Azure, AWS, GCP) with OIDC instead of a
stored secret, the cloud trusts a **subject** string from the CI system:

| CI | Subject for this flow |
| --- | --- |
| GitLab | `project_path:<group>/<project>:ref_type:branch:ref:production` |
| GitHub, job with `environment:` | `repo:<owner>/<repo>:environment:production` |
| GitHub, job without environment | `repo:<owner>/<repo>:ref:refs/heads/production` |

Either way the subject names a **branch** (or environment), never a tag. That
is the reason this flow deploys from branches that point at tags: one fixed
subject covers every version.
