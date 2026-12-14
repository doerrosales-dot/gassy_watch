import fs from "node:fs";
import os from "node:os";
import path from "node:path";

function projectDataDir() {
  return path.join(process.cwd(), "data");
}

function externalDevDataDir() {
  return path.join(os.homedir(), ".gassy-watch-repair", "data");
}

function copyDirIfMissing(source: string, target: string) {
  if (!fs.existsSync(/*turbopackIgnore: true*/ source)) return;
  ensureDir(target);

  for (const entry of fs.readdirSync(/*turbopackIgnore: true*/ source, {
    withFileTypes: true,
  })) {
    const from = path.join(source, entry.name);
    const to = path.join(target, entry.name);
    if (entry.isDirectory()) {
      copyDirIfMissing(from, to);
      continue;
    }
    if (!fs.existsSync(/*turbopackIgnore: true*/ to)) {
      fs.copyFileSync(/*turbopackIgnore: true*/ from, to);
    }
  }
}

/**
 * Persistent app data root.
 * - Production / Fly / Railway: set APP_DATA_DIR (e.g. /data)
 * - Local `next dev`: store under ~/.gassy-watch-repair/data so SQLite WAL
 *   writes do not trigger Next.js file-watcher refreshes
 */
export function getDataDir() {
  const fromEnv = process.env.APP_DATA_DIR?.trim();
  if (fromEnv) return path.resolve(fromEnv);

  if (process.env.NODE_ENV === "production") {
    return projectDataDir();
  }

  const external = externalDevDataDir();
  const legacy = projectDataDir();
  ensureDir(external);
  // One-time migrate existing project ./data into the external folder.
  if (
    fs.existsSync(/*turbopackIgnore: true*/ path.join(legacy, "gassy.db")) &&
    !fs.existsSync(/*turbopackIgnore: true*/ path.join(external, "gassy.db"))
  ) {
    copyDirIfMissing(legacy, external);
  }
  return external;
}

export function getDbPath() {
  return path.join(getDataDir(), "gassy.db");
}

export function getMailOutboxDir() {
  return path.join(getDataDir(), "mail-outbox");
}

/**
 * Carousel uploads. Prefer APP_UPLOAD_DIR, else <data>/uploads/carousel,
 * with a local fallback to public/uploads/carousel for existing files.
 */
export function getCarouselUploadDir() {
  const fromEnv = process.env.APP_UPLOAD_DIR?.trim();
  if (fromEnv) return path.resolve(fromEnv);
  return path.join(getDataDir(), "uploads", "carousel");
}

export function getLegacyCarouselUploadDir() {
  return path.join(process.cwd(), "public", "uploads", "carousel");
}

export function ensureDir(dir: string) {
  fs.mkdirSync(/*turbopackIgnore: true*/ dir, { recursive: true });
}

export function resolveCarouselFile(filename: string) {
  const safe = path.basename(filename);
  if (!safe || safe.includes("..") || safe !== filename) {
    return null;
  }

  const candidates = [
    path.join(getCarouselUploadDir(), safe),
    path.join(getLegacyCarouselUploadDir(), safe),
  ];

  for (const candidate of candidates) {
    if (
      fs.existsSync(/*turbopackIgnore: true*/ candidate) &&
      fs.statSync(/*turbopackIgnore: true*/ candidate).isFile()
    ) {
      return candidate;
    }
  }

  return null;
}
