import fs from "node:fs";
import { NextResponse } from "next/server";
import { resolveCarouselFile } from "@/lib/paths";

export const dynamic = "force-dynamic";

const CONTENT_TYPES: Record<string, string> = {
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".gif": "image/gif",
};

export async function GET(
  _request: Request,
  ctx: RouteContext<"/uploads/carousel/[filename]">,
) {
  const { filename } = await ctx.params;
  const diskPath = resolveCarouselFile(filename);
  if (!diskPath) {
    return new NextResponse("Not found", { status: 404 });
  }

  const lower = filename.toLowerCase();
  const ext = lower.includes(".") ? lower.slice(lower.lastIndexOf(".")) : "";
  const contentType = CONTENT_TYPES[ext] ?? "application/octet-stream";
  const buffer = fs.readFileSync(diskPath);

  return new NextResponse(buffer, {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=86400",
    },
  });
}
