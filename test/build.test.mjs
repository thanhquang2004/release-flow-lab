import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { build, render } from "../scripts/build.mjs";

test("render fills known placeholders and keeps unknown ones", () => {
  assert.equal(render("{{A}}-{{B}}", { A: "1" }), "1-{{B}}");
});

test("build writes the page and version.json with the build's facts", async () => {
  const outDir = await mkdtemp(path.join(tmpdir(), "rfl-"));
  await build({
    outDir,
    env: {
      APP_VERSION: "v1.0.0-prod",
      APP_ENV: "production",
      APP_COMMIT: "abcdef1234567890",
      APP_COMMIT_URL: "https://example.com/commit/abcdef1234567890",
    },
  });
  const info = JSON.parse(await readFile(path.join(outDir, "version.json"), "utf8"));
  assert.equal(info.env, "production");
  assert.equal(info.version, "v1.0.0-prod");
  assert.equal(info.commit, "abcdef1234567890");
  assert.ok(info.features.includes("Home page"));
  assert.ok(!Number.isNaN(Date.parse(info.builtAt)));

  const html = await readFile(path.join(outDir, "index.html"), "utf8");
  assert.match(html, /<title>Release Flow Lab · production<\/title>/);
  assert.match(html, /"version":"v1\.0\.0-prod"/);
  assert.doesNotMatch(html, /\{\{\w+\}\}/);
});

test("a feature name cannot close the inline script", async () => {
  const outDir = await mkdtemp(path.join(tmpdir(), "rfl-"));
  await build({ outDir, env: {}, features: ["</script><b>x"] });
  const html = await readFile(path.join(outDir, "index.html"), "utf8");
  assert.match(html, /\\u003c\/script>\\u003cb>x/);
});
