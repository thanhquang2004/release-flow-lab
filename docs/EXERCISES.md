# Exercises

Do them in order: each starts where the last one ended. After each, look at
the three URLs and at `git log --graph --oneline --decorate --all`.

`<you>` is your GitHub username. The site is
`https://<you>.github.io/release-flow-lab/<env>/`.

**Merging a pull request** (used often below): push the branch, open GitHub,
click **Compare & pull request**, base `develop`, **Create pull request**,
wait for CI, **Merge pull request** (merge commit). Then locally:

```bash
git switch develop && git pull
```

**Approving a deploy:** Actions → the waiting **Deploy** run → **Review
deployments** → tick the environment → **Approve and deploy**.

---

## 1. Daily work

```bash
git switch -c feat/login develop
echo "Login" > app/features/02-login.txt
git add . && git commit -m "feat: login"
git push -u origin feat/login
```

Merge the pull request. **See:** `/develop/` lists Login. Staging and
production are untouched.

## 2. First release to staging

```bash
git fetch origin --tags
git tag -a v1.0.0-rc.1-staging origin/develop -m "Staging 1.0.0 rc.1"
git push origin v1.0.0-rc.1-staging
git push origin v1.0.0-rc.1-staging^{commit}:refs/heads/staging
```

**See:** the tag push starts nothing. The branch push starts **Deploy**:
Tag check passes, Build runs, Deploy **waits**. Approve it. `/staging/` shows
`v1.0.0-rc.1-staging`, amber.

## 3. Bug on staging, while develop moves on

Someone merges unfinished work into `develop`:

```bash
git switch -c feat/reports develop
echo "Reports (unfinished)" > app/features/03-reports.txt
git add . && git commit -m "feat: reports, work in progress"
git push -u origin feat/reports
```

Merge it. Testers report that the login is broken. Fix it **from the staging
tag**, so the fix carries no reports:

```bash
git fetch origin --tags
git switch -c fix/login-button v1.0.0-rc.1-staging
echo "Login (button fixed)" > app/features/02-login.txt
git commit -am "fix: login button"
git push -u origin fix/login-button
```

Now a mistake on purpose: move `staging` **before** tagging.

```bash
git push origin fix/login-button:refs/heads/staging
```

**See:** **Tag check** fails: *has no v\*-staging tag*. Nothing deploys.
Repair it:

```bash
git tag -a v1.0.0-rc.2-staging fix/login-button -m "Staging 1.0.0 rc.2"
git push origin v1.0.0-rc.2-staging
```

In Actions, open the failed run → **Re-run all jobs**. The check passes now;
approve. `/staging/` shows rc.2 with the fixed login and **no** Reports.

Open a pull request from `fix/login-button` into `develop` and merge it, so
the fix is not lost.

## 4. Promote to production

rc.2 passed testing. Production gets **that commit**, not today's `develop`:

```bash
git fetch origin --tags
git tag -a v1.0.0-prod v1.0.0-rc.2-staging^{commit} -m "Production 1.0.0"
git push origin v1.0.0-prod
git push origin v1.0.0-prod^{commit}:refs/heads/production
```

Approve. **See:** `/production/` shows `v1.0.0-prod`, green, no Reports.
`git tag --points-at 'v1.0.0-prod^{commit}'` lists both the staging and the
prod tag: same commit, two names.

## 5. Next version to staging

Finish reports:

```bash
git switch -c feat/reports-done develop
echo "Reports" > app/features/03-reports.txt
git commit -am "feat: finish reports"
git push -u origin feat/reports-done
```

Merge it, then release:

```bash
git fetch origin --tags
git tag -a v1.1.0-rc.1-staging origin/develop -m "Staging 1.1.0 rc.1"
git push origin v1.1.0-rc.1-staging
git push origin v1.1.0-rc.1-staging^{commit}:refs/heads/staging
```

Approve. Staging runs 1.1.0, production 1.0.0.

## 6. Hotfix in production

Production (1.0.0) crashes. Staging is busy with 1.1.0. The fix must reach
production **without** Reports, and still pass staging.

```bash
git fetch origin --tags
git switch -c fix/crash v1.0.0-prod
echo "Crash fix" > app/features/04-crash-fix.txt
git add . && git commit -m "fix: crash on start"
git push -u origin fix/crash
git tag -a v1.0.1-rc.1-staging fix/crash -m "Staging 1.0.1 rc.1"
git push origin v1.0.1-rc.1-staging
git push origin v1.0.1-rc.1-staging^{commit}:refs/heads/staging
```

**See:** `! [rejected] (non-fast-forward)`. Staging holds 1.1.0, which the fix
does not contain. Say it on purpose:

```bash
git push --force-with-lease origin v1.0.1-rc.1-staging^{commit}:refs/heads/staging
```

Approve; test `/staging/` (1.0.1: crash fix, no Reports). Promote the same
commit; no force needed, because the fix grew out of `v1.0.0-prod`:

```bash
git tag -a v1.0.1-prod v1.0.1-rc.1-staging^{commit} -m "Production 1.0.1"
git push origin v1.0.1-prod
git push origin v1.0.1-prod^{commit}:refs/heads/production
```

Approve. Now **don't lose the fix**: open a pull request from `fix/crash`
into `develop` and merge it. Then put 1.1.0 back on staging, with the fix:

```bash
git switch develop && git pull
git tag -a v1.1.0-rc.2-staging origin/develop -m "Staging 1.1.0 rc.2"
git push origin v1.1.0-rc.2-staging
git push origin v1.1.0-rc.2-staging^{commit}:refs/heads/staging
```

A plain push works again: `develop` now contains the hotfix commit. Check:

```bash
git merge-base --is-ancestor v1.0.1-prod v1.1.0-rc.2-staging && echo "1.1.0 includes the hotfix"
```

## 7. Roll back production

1.0.1 turns out bad. Fastest way back: run the old deploy again.

Actions → **Deploy** → filter by branch `production` → open the run that
deployed `v1.0.0-prod` → **Re-run jobs** → choose **Deploy** → approve.

**See:** `/production/` shows 1.0.0 again, but `git tag --points-at
origin/production` still says 1.0.1. Point the branch back so it tells the
truth:

```bash
git push --force-with-lease origin v1.0.0-prod^{commit}:refs/heads/production
```

**See:** rejected by ruleset `production no force`. Going back is never a
fast-forward. Settings → Rules → `production no force` → Enforcement
**Disabled** → push again → set it back to **Active**.

The branch move starts a new run; 1.0.0 is already live, so you can reject
or approve it.

## 8. Try to break it

Each must fail.

**Skip staging:**

```bash
git switch -c feat/untested develop
echo "Untested idea" > app/features/05-idea.txt
git add . && git commit -m "feat: untested idea"
git tag -a v9.0.0-prod HEAD -m "skip staging"
git push origin v9.0.0-prod
git push origin v9.0.0-prod^{commit}:refs/heads/production
```

**See:** either rejected as non-fast-forward (production is on 1.0.0), or, if
you force it, **Tag check** fails: *never released to staging*. Nothing deploys.

**Move a tag:**

```bash
git tag -f -a v1.0.0-prod HEAD -m "moved"
git push -f origin v1.0.0-prod
```

**See:** rejected by ruleset `tags never move`.

Clean up the local tags: `git fetch origin --tags --force`.

---

## Start over

Delete the repository (Settings → General → Danger zone) and follow
[SETUP](SETUP.md) again, or keep it and continue with v1.2.0.
