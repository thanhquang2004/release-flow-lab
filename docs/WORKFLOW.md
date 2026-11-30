# The workflow

## Refs

| Ref | Role | Who moves it |
| --- | --- | --- |
| `feat/*`, `fix/*` | Day-to-day work | Developers, by pull request |
| `develop` | Integration; every merge deploys develop | Pull requests |
| `vX.Y.Z-rc.N-staging` | One staging version; `rc.N` counts testing rounds | Maintainers |
| `staging` | Points at the staging tag under test | Maintainers, by pushing a tag |
| `vX.Y.Z-prod` | Production version, on a commit that passed staging | Maintainers |
| `production` | Points at the production tag | Maintainers, by pushing a tag |

Nobody commits on `staging` or `production`, and nobody opens a pull request
into them.

**Why branches and tags both?** A tag answers "which version is this?" and
never changes. A branch answers "what runs there right now?" and moves. Many
platforms also tie deploy permissions or cloud sign-in to a fixed branch
name, which a new tag name each release cannot match.

## Developers

**Daily work:** branch from `develop`, open a pull request into `develop`.

```bash
git switch -c feat/search origin/develop
```

**Bug found on staging:**

- `develop` has nothing that must stay off staging → fix it in a normal pull
  request into `develop`.
- `develop` has unfinished work → branch from the staging tag, so the fix
  carries nothing else: `git switch -c fix/login-button v1.0.0-rc.1-staging`.
  The pull request still goes into `develop`.

**Bug found in production (hotfix):** branch from the production tag:
`git switch -c fix/crash v1.0.0-prod`. Pull request into `develop`.

In both fix cases, tell the maintainer the branch name.

**What runs where:**

```bash
git fetch origin --tags
git tag --points-at origin/staging
git tag --points-at origin/production
```

## Maintainers

Always push the **tag first**, then the branch. The pipeline's tag check
fails a commit that has no tag.

**Release to staging**

```bash
git fetch origin --tags
git tag -a v1.0.0-rc.1-staging origin/develop -m "Staging 1.0.0 rc.1"
git push origin v1.0.0-rc.1-staging
git push origin v1.0.0-rc.1-staging^{commit}:refs/heads/staging
```

For a fix branch, tag `origin/fix/…` instead of `origin/develop`.
`^{commit}` means "the commit this tag points at".

**Promote to production** (the exact commit that passed staging):

```bash
git tag -a v1.0.0-prod v1.0.0-rc.2-staging^{commit} -m "Production 1.0.0"
git push origin v1.0.0-prod
git push origin v1.0.0-prod^{commit}:refs/heads/production
```

**Hotfix**, while staging tests 1.1.0 and production runs 1.0.0:

1. Tag the fix branch `v1.0.1-rc.1-staging` and point `staging` at it. Staging
   holds 1.1.0, which lacks the fix, so this needs
   `git push --force-with-lease origin v1.0.1-rc.1-staging^{commit}:refs/heads/staging`.
2. Test, then tag the same commit `v1.0.1-prod` and push it to `production`.
   That is a fast-forward: the fix grew out of `v1.0.0-prod`.
3. Merge the fix into `develop`, tag the next `v1.1.0-rc.N-staging` from
   `develop` and push it to `staging`. A fast-forward again, and 1.1.0 now
   includes the fix. Skip this step and the next release ships without it.

**Roll back:** re-run the old deploy (GitHub: re-run the old workflow's
Deploy job; GitLab: Environments > Re-deploy), then point the branch back
with `--force-with-lease`. Going back is never a fast-forward, so production
must allow a force push for that one moment.

## The pipeline

| Push to | Tag check | Build | Deploy |
| --- | --- | --- | --- |
| `develop` | skipped | yes | at once |
| `staging` | needs `v*-staging` | yes | after approval |
| `production` | needs `v*-prod` **and** `v*-staging` | yes | after approval |
| a tag | no pipeline | | |

The same check runs in both CI systems: [`scripts/tag-check.sh`](../scripts/tag-check.sh).
