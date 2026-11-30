// Shows the page locally as it looks once all three environments are deployed:
// builds sample develop, staging and production into preview/ and serves it.
//   npm run preview   → http://localhost:4173/staging/
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { build, readFeatures } from "./build.mjs";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const out = path.join(root, "preview");
const port = Number(process.env.PORT) || 4173;
const minutesAgo = (m) => new Date(Date.now() - m * 60_000).toISOString();

const all = await readFeatures(path.join(root, "app", "features"));
const samples = {
  develop: {
    APP_VERSION: "develop-9f3c2a1",
    APP_COMMIT: "9f3c2a1d4e5b6c7a8b9c0d1e2f3a4b5c6d7e8f90",
    APP_BUILT_AT: minutesAgo(4),
    features: [...all, "Login", "Reports", "Search (in progress)"],
  },
  staging: {
    APP_VERSION: "v1.1.0-rc.1-staging",
    APP_COMMIT: "4b7e1c09a2d3f4e5b6c7d8e9f0a1b2c3d4e5f6a7",
    APP_BUILT_AT: minutesAgo(95),
    features: [...all, "Login", "Reports"],
  },
  production: {
    APP_VERSION: "v1.0.0-prod",
    APP_COMMIT: "e21d5f8b3c4a5d6e7f8a9b0c1d2e3f4a5b6c7d8e",
    APP_BUILT_AT: minutesAgo(60 * 26),
    features: [...all, "Login"],
  },
};

for (const [env, { features, ...vars }] of Object.entries(samples)) {
  await build({ outDir: path.join(out, env), env: { ...vars, APP_ENV: env }, features });
}

const types = { ".html": "text/html; charset=utf-8", ".json": "application/json" };
createServer(async (req, res) => {
  let file = path.join(out, decodeURIComponent(new URL(req.url, "http://x").pathname));
  if (!file.startsWith(out)) return res.writeHead(403).end();
  if (file.endsWith(path.sep) || !path.extname(file)) file = path.join(file, "index.html");
  try {
    const body = await readFile(file);
    res.writeHead(200, { "Content-Type": types[path.extname(file)] ?? "text/plain" }).end(body);
  } catch {
    res.writeHead(404).end("Not found");
  }
}).listen(port, () => {
  console.log(`Preview: http://localhost:${port}/develop/  /staging/  /production/`);
});
