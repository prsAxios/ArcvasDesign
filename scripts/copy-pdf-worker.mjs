// Copies the pdf.js worker bundle into /public so it can be served as a
// static asset. pdf.js requires this worker to run PDF parsing off the main
// thread; without it, pdf.js falls back to a slow/broken inline mode.
import { copyFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(scriptDir, "..");

const src = path.join(
  projectRoot,
  "node_modules",
  "pdfjs-dist",
  "build",
  "pdf.worker.min.mjs"
);
const destDir = path.join(projectRoot, "public");
const dest = path.join(destDir, "pdf.worker.min.mjs");

try {
  await mkdir(destDir, { recursive: true });
  await copyFile(src, dest);
  console.log("[postinstall] Copied pdf.worker.min.mjs to /public");
} catch (err) {
  console.warn(
    "[postinstall] Could not copy pdf.js worker (PDF support may not work):",
    err.message
  );
}
