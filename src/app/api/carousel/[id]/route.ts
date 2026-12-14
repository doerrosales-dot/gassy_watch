import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { removeCarouselFile } from "@/lib/carousel";
import { getDb } from "@/lib/db";

export async function DELETE(
  _request: Request,
  ctx: RouteContext<"/api/carousel/[id]">,
) {
  try {
    await requireAdmin();
  } catch (error) {
    if (error instanceof Response) return error;
    throw error;
  }

  const { id: idParam } = await ctx.params;
  const id = Number(idParam);
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }

  const db = getDb();
  const existing = db
    .prepare("SELECT id, filename FROM carousel_images WHERE id = ?")
    .get(id) as { id: number; filename: string } | undefined;

  if (!existing) {
    return NextResponse.json({ error: "Image not found" }, { status: 404 });
  }

  db.prepare("DELETE FROM carousel_images WHERE id = ?").run(id);

  try {
    removeCarouselFile(existing.filename);
  } catch (error) {
    console.error("[carousel] failed to delete file:", error);
  }

  return NextResponse.json({ ok: true });
}
