import fs from "node:fs";
import path from "node:path";
import { getDb } from "./db";
import {
  ensureDir,
  getCarouselUploadDir,
  getLegacyCarouselUploadDir,
} from "./paths";
import type { CarouselImage } from "./types";

export function ensureCarouselUploadDir() {
  // Write only under the data dir (outside the project in local dev) so
  // uploads do not trigger Next.js file-watcher refreshes.
  ensureDir(getCarouselUploadDir());
}

export function getCarouselWriteDir() {
  ensureCarouselUploadDir();
  return getCarouselUploadDir();
}

export function carouselPublicUrl(filename: string) {
  return `/uploads/carousel/${filename}`;
}

export function listCarouselImages(): CarouselImage[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT id, filename, original_name, alt_text, sort_order, created_at
       FROM carousel_images
       ORDER BY sort_order ASC, id ASC`,
    )
    .all() as Omit<CarouselImage, "url">[];

  return rows.map((row) => ({
    ...row,
    url: carouselPublicUrl(row.filename),
  }));
}

export function carouselFilePath(filename: string) {
  return path.join(getCarouselWriteDir(), path.basename(filename));
}

export function removeCarouselFile(filename: string) {
  const safe = path.basename(filename);
  for (const dir of [getCarouselUploadDir(), getLegacyCarouselUploadDir()]) {
    const full = path.join(dir, safe);
    if (fs.existsSync(full)) {
      fs.unlinkSync(full);
    }
  }
}
