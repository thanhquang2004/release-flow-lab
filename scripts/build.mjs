// Builds dist/ from app/: the page plus version.json, which the other environments read.
// Each feature is one line in its own app/features/*.txt file, so branches never conflict on a list.
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

export function render(template, values) {
  return template.replace(/\{\{(\w+)\}\}/g, (match, key) =>
    key in values ? values[key] : match,
  );
}

export async function readFeatures(dir) {
  const files = (await readdir(dir)).filter((f) => f.endsWith(".txt")).sort();
  const names = await Promise.all(
    files.map(async (f) => (await readFile(path.join(dir, f), "utf8")).trim()),
  );
  return names.filter(Boolean);
}

// What the page and version.json say about this build. APP_* come from CI.
export async function buildInfo({ appDir = path.join(root, "app"), env = process.env, features } = {}) {
  return {
    env: env.APP_ENV || "local",
    version: env.APP_VERSION || "local build",
    commit: env.APP_COMMIT || "",
    commitUrl: env.APP_COMMIT_URL || "",
    builtAt: env.APP_BUILT_AT || new Date().toISOString(),
    features: features ?? (await readFeatures(path.join(appDir, "features"))),
  };
}

export async function build({
  appDir = path.join(root, "app"),
  outDir = path.join(root, "dist"),
  env = process.env,
  features,
} = {}) {
  const info = await buildInfo({ appDir, env, features });
  // Inside <script>, "<" must not start a tag such as </script>.
  const json = JSON.stringify(info).replace(/</g, "\\u003c");
  const html = render(await readFile(path.join(appDir, "index.html"), "utf8"), {
    ENV: info.env,
    BUILD_JSON: json,
  });
  await rm(outDir, { recursive: true, force: true });
  await mkdir(outDir, { recursive: true });
  await writeFile(path.join(outDir, "index.html"), html);
  await writeFile(path.join(outDir, "version.json"), JSON.stringify(info, null, 2) + "\n");
  return info;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const info = await build();
  console.log(`Built dist/ for ${info.env}, version ${info.version}`);
}
