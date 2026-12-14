import { randomBytes } from "node:crypto";
import fs from "node:fs";
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import {
  carouselFilePath,
  carouselPublicUrl,
  ensureCarouselUploadDir,
  listCarouselImages,
} from "@/lib/carousel";
import { getDb } from "@/lib/db";
import { convertBufferToWebp } from "@/lib/to-webp";
import type { CarouselImage } from "@/lib/types";

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

const MAX_BYTES = 5 * 1024 * 1024;
const MAX_UPLOAD_BATCH = 5;
const MAX_CAROUSEL_IMAGES = 5;

function collectFiles(form: FormData): File[] {
  const files: File[] = [];
  for (const value of form.getAll("files")) {
    if (value instanceof File && value.size > 0) {
      files.push(value);
    }
  }
  const single = form.get("file");
  if (single instanceof File && single.size > 0) {
    files.push(single);
  }
  return files;
}

export async function GET() {
  getDb();
  return NextResponse.json({
    images: listCarouselImages(),
    limits: {
      maxUploadBatch: MAX_UPLOAD_BATCH,
      maxCarouselImages: MAX_CAROUSEL_IMAGES,
    },
  });
}

export async function POST(request: Request) {
  try {
    await requireAdmin();
  } catch (error) {
    if (error instanceof Response) return error;
    throw error;
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form data" }, { status: 400 });
  }

  const files = collectFiles(form);
  const altText = String(form.get("alt_text") ?? "").trim();

  if (files.length === 0) {
    return NextResponse.json({ error: "Image file is required" }, { status: 400 });
  }

  if (files.length > MAX_UPLOAD_BATCH) {
    return NextResponse.json(
      { error: `You can upload a maximum of ${MAX_UPLOAD_BATCH} images at once` },
      { status: 400 },
    );
  }

  const db = getDb();
  const currentCount = (
    db.prepare("SELECT COUNT(*) AS count FROM carousel_images").get() as {
      count: number;
    }
  ).count;

  if (currentCount + files.length > MAX_CAROUSEL_IMAGES) {
    return NextResponse.json(
      {
        error: `Carousel can hold a maximum of ${MAX_CAROUSEL_IMAGES} images. You have ${currentCount} and tried to add ${files.length}.`,
      },
      { status: 400 },
    );
  }

  for (const file of files) {
    if (!ALLOWED_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: "Only JPEG, PNG, WebP, or GIF images are allowed" },
        { status: 400 },
      );
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "Each image must be under 5MB" },
        { status: 400 },
      );
    }
  }

  type Prepared = { file: File; buffer: Buffer };

  const prepared: Prepared[] = [];
  for (const file of files) {
    try {
      const input = Buffer.from(await file.arrayBuffer());
      const webp = await convertBufferToWebp(input);
      prepared.push({ file, buffer: webp });
    } catch {
      return NextResponse.json(
        { error: `Could not convert ${file.name} to WebP` },
        { status: 400 },
      );
    }
  }

  ensureCarouselUploadDir();

  let maxSort = (
    db
      .prepare(
        "SELECT COALESCE(MAX(sort_order), 0) AS max_sort FROM carousel_images",
      )
      .get() as { max_sort: number }
  ).max_sort;

  const created: CarouselImage[] = [];

  try {
    for (const item of prepared) {
      const filename = `${Date.now()}-${randomBytes(6).toString("hex")}.webp`;
      const diskPath = carouselFilePath(filename);
      fs.writeFileSync(diskPath, item.buffer);

      maxSort += 1;
      const now = new Date().toISOString();
      const result = db
        .prepare(
          `INSERT INTO carousel_images (filename, original_name, alt_text, sort_order, created_at)
           VALUES (?, ?, ?, ?, ?)`,
        )
        .run(filename, item.file.name || filename, altText, maxSort, now);

      const row = db
        .prepare(
          `SELECT id, filename, original_name, alt_text, sort_order, created_at
           FROM carousel_images WHERE id = ?`,
        )
        .get(Number(result.lastInsertRowid)) as Omit<CarouselImage, "url">;

      created.push({
        ...row,
        url: carouselPublicUrl(row.filename),
      });
    }
  } catch {
    return NextResponse.json(
      { error: "Upload failed while saving images" },
      { status: 500 },
    );
  }

  return NextResponse.json(
    {
      images: created,
      image: created[0],
    },
    { status: 201 },
  );
}
