# Set it up on GitHub

About 20 minutes. Everything here is free for a **public** repository
(environments with required reviewers, rulesets, GitHub Pages and Actions).
On a private repository on the Free plan, required reviewers and some rules
are not available.

Replace `<you>` with your GitHub username everywhere below.

## 1. Before you start

- A GitHub account, `git`, and Node 20 or newer.
- Edit `LICENSE`: replace `YOUR NAME`.
- Try it locally:

  ```bash
  npm test
  npm run build
  ```

  Then `npm run preview` and open http://localhost:4173/staging/ to see how the
  page looks once all three environments are deployed (sample data). Stop it
  with Ctrl+C.

## 2. Create the repository

On GitHub: **+ > New repository**

- Name: `release-flow-lab`
- Visibility: **Public**
- Leave README, .gitignore and license **unticked** (they are already here).

## 3. Push `develop` and `gh-pages`

`gh-pages` holds the published site: one folder per environment. It must
exist before the first deploy.

```bash
cd release-flow-lab
git init -b develop
git add .
git commit -m "chore: start the lab"
git remote add origin https://github.com/<you>/release-flow-lab.git

# The empty site branch (switching to it empties the folder; switching back restores it)
git switch --orphan gh-pages
printf '<!doctype html><title>Release Flow Lab</title><h1>Release Flow Lab</h1><ul><li><a href="develop/">develop</a></li><li><a href="staging/">staging</a></li><li><a href="production/">production</a></li></ul>\n' > index.html
touch .nojekyll
git add index.html .nojekyll
git commit -m "chore: start the site"
git push -u origin gh-pages

# Back to the code
git switch develop
git push -u origin develop
```

The `develop` push starts the first **Deploy** run (Actions tab). It deploys
develop at once.

## 4. Make `develop` the default branch

**Settings > General > Default branch** → switch to `develop` → Update.
(GitHub picked `gh-pages`, because it was pushed first.)

## 5. Turn on GitHub Pages

**Settings > Pages**

- Source: **Deploy from a branch**
- Branch: **gh-pages**, folder **/ (root)** → Save

After a minute, `https://<you>.github.io/release-flow-lab/develop/` shows a
grey `develop` badge.

## 6. Environments: the approval step

**Settings > Environments**. The first deploy already created `develop`;
leave it without rules.

**New environment** `staging`:

- **Required reviewers**: tick, add yourself.
- **Deployment branches and tags**: **Selected branches and tags** → Add rule
  → `staging`.
- Save protection rules.

**New environment** `production`: the same, with branch `production`.

Now a staging or production deploy waits until a reviewer approves it, and
only its own branch can use the environment.

## 7. Rulesets: the protections

**Settings > Rules > Rulesets > New ruleset**. For each one set
**Enforcement status: Active**.

| # | Type | Name | Target | Rules | Bypass list |
| --- | --- | --- | --- | --- | --- |
| 1 | Branch | `develop` | Include by pattern: `develop` | Restrict deletions; Require a pull request before merging (0 approvals); Block force pushes | none |
| 2 | Branch | `release branches` | `staging`, `production` | Restrict creations; Restrict updates; Restrict deletions | Repository admin |
| 3 | Branch | `production no force` | `production` | Block force pushes | **none** |
| 4 | Tag | `release tags` | Include by pattern: `v*` | Restrict creations | Repository admin |
| 5 | Tag | `tags never move` | Include by pattern: `v*` | Restrict updates; Restrict deletions | **none** |

What they do:

- **1**: work reaches `develop` only through pull requests.
- **2**: only admins (maintainers) move `staging` and `production`. Force push
  on `staging` stays possible for them, which hotfixes need.
- **3**: nobody force-pushes `production`, admins included. For a rollback you
  set this one to **Disabled** for a moment.
- **4, 5**: only admins create version tags, and nobody moves or deletes one.

Practising alone, you are the admin, so the bypass rules let you do the
maintainer steps. Add a friend as a collaborator (Write role) to see them
blocked.

## 8. Optional: chat notifications

The pipeline writes every message to the run's summary. To also post them to
Slack or Discord:

**Settings > Secrets and variables > Actions > New repository secret**

- Name: `CHAT_WEBHOOK_URL`
- Value: a Slack incoming webhook URL or a Discord webhook URL

It sends `{"text": …, "content": …}`, which both accept. Microsoft Teams
Workflows webhooks expect an Adaptive Card instead; adapt the `jq` line in
`deploy.yml` for Teams.

GitHub itself also emails you when a deploy waits for your approval.

## 9. Check

- [ ] Actions: the **Deploy** run on `develop` is green.
- [ ] `https://<you>.github.io/release-flow-lab/develop/` shows `develop`.
- [ ] `/staging/` and `/production/` give 404: nothing released yet.

Done. Go to [the exercises](EXERCISES.md).
