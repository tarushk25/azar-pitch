#!/usr/bin/env node
/**
 * Copy the canonical root data/ and fonts/ into public/ so the optional
 * Vite preview/build (npm run dev, npm run build) serves the same content
 * as the zero-build GitHub Pages site at the repository root.
 *
 * The root index.html / app.js / styles.css / data/ / fonts/ are the
 * deployment source of truth. This sync is not needed to publish.
 */
import { cp, mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dataFiles = ["stages.json", "estimate.json", "metrics.json", "sources.json", "model.json"];
const fontFiles = ["Bitcount-Variable.woff2", "Bitcount-Variable-ext.woff2", "OFL.txt"];

await mkdir(join(root, "public", "data"), { recursive: true });
await mkdir(join(root, "public", "fonts"), { recursive: true });

for (const file of dataFiles) {
  await cp(join(root, "data", file), join(root, "public", "data", file));
}
for (const file of fontFiles) {
  await cp(join(root, "fonts", file), join(root, "public", "fonts", file));
}

console.log("Synced data/ and fonts/ into public/ for the optional Vite build.");
