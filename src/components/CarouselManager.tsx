"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import type { CarouselImage } from "@/lib/types";

const MAX_UPLOAD_BATCH = 5;
const MAX_CAROUSEL_IMAGES = 5;

type PendingImage = {
  id: string;
  file: File;
  previewUrl: string;
  selected: boolean;
  width: number;
  height: number;
};

function readImageDimensions(file: File): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      const width = image.naturalWidth;
      const height = image.naturalHeight;
      URL.revokeObjectURL(url);
      resolve({ width, height });
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error(`Could not read ${file.name}`));
    };
    image.src = url;
  });
}

export default function CarouselManager() {
  const [images, setImages] = useState<CarouselImage[]>([]);
  const [pending, setPending] = useState<PendingImage[]>([]);
  const [altText, setAltText] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const selectedPending = useMemo(
    () => pending.filter((item) => item.selected),
    [pending],
  );

  const slotsLeft = MAX_CAROUSEL_IMAGES - images.length;

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/carousel");
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to load carousel images");
        setImages([]);
      } else {
        setImages(data.images);
      }
    } catch {
      setError("Unable to reach the server");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    return () => {
      pending.forEach((item) => URL.revokeObjectURL(item.previewUrl));
    };
    // Only revoke on unmount; pending updates manage their own URLs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function clearPending() {
    setPending((current) => {
      current.forEach((item) => URL.revokeObjectURL(item.previewUrl));
      return [];
    });
    const input = document.getElementById(
      "carousel-files",
    ) as HTMLInputElement | null;
    if (input) input.value = "";
  }

  async function onFilesChosen(fileList: FileList | null) {
    setError("");
    if (!fileList || fileList.length === 0) {
      clearPending();
      return;
    }

    const chosen = Array.from(fileList);
    if (chosen.length > MAX_UPLOAD_BATCH) {
      setError(`You can choose a maximum of ${MAX_UPLOAD_BATCH} images.`);
      clearPending();
      return;
    }

    try {
      const measured = await Promise.all(
        chosen.map(async (file, index) => {
          const { width, height } = await readImageDimensions(file);
          return {
            id: `${file.name}-${file.size}-${file.lastModified}-${index}`,
            file,
            previewUrl: URL.createObjectURL(file),
            selected: true,
            width,
            height,
          } satisfies PendingImage;
        }),
      );

      setPending((current) => {
        current.forEach((item) => URL.revokeObjectURL(item.previewUrl));
        return measured;
      });
    } catch (err) {
      clearPending();
      setError(err instanceof Error ? err.message : "Could not read image files");
    }
  }

  function togglePending(id: string) {
    setPending((current) =>
      current.map((item) =>
        item.id === id ? { ...item, selected: !item.selected } : item,
      ),
    );
  }

  function selectAllPending(selected: boolean) {
    setPending((current) => current.map((item) => ({ ...item, selected })));
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();

    if (selectedPending.length === 0) {
      setError("Select at least one image to add to the carousel");
      return;
    }

    if (selectedPending.length > slotsLeft) {
      setError(
        `Only ${slotsLeft} carousel slot${slotsLeft === 1 ? "" : "s"} left. Deselect some images.`,
      );
      return;
    }

    setSaving(true);
    setError("");

    const body = new FormData();
    selectedPending.forEach((item) => body.append("files", item.file));
    body.append("alt_text", altText);

    try {
      const res = await fetch("/api/carousel", {
        method: "POST",
        body,
      });
      const data = await res.json();
      setSaving(false);

      if (!res.ok) {
        setError(data.error || "Upload failed");
        return;
      }

      setAltText("");
      clearPending();
      await load();
    } catch {
      setSaving(false);
      setError("Unable to reach the server");
    }
  }

  async function removeImage(id: number) {
    if (!confirm("Remove this image from the carousel?")) return;
    const res = await fetch(`/api/carousel/${id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Delete failed");
      return;
    }
    await load();
  }

  return (
    <div className="space-y-10">
      <div>
        <h1 className="font-display text-4xl tracking-tight text-ink">
          Carousel images
        </h1>
        <p className="mt-2 text-muted">
          Upload up to {MAX_UPLOAD_BATCH} images, then select which ones to add.
          Images keep their original resolution and are stored as WebP. The
          carousel holds a maximum of {MAX_CAROUSEL_IMAGES} images (
          {images.length}/{MAX_CAROUSEL_IMAGES} used).
        </p>
      </div>

      <form onSubmit={onSubmit} className="panel space-y-5 p-6">
        <label className="block">
          <span className="mb-2 block text-xs uppercase tracking-[0.12em] text-muted">
            Choose images (max {MAX_UPLOAD_BATCH})
          </span>
          <input
            id="carousel-files"
            className="input-field"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            multiple
            onChange={(e) => void onFilesChosen(e.target.files)}
            disabled={slotsLeft <= 0}
          />
        </label>

        <label className="block">
          <span className="mb-2 block text-xs uppercase tracking-[0.12em] text-muted">
            Shared alt text (optional)
          </span>
          <input
            className="input-field"
            value={altText}
            onChange={(e) => setAltText(e.target.value)}
            placeholder="Describe the selected images"
            disabled={slotsLeft <= 0}
          />
        </label>

        {pending.length > 0 && (
          <div className="space-y-4 border-t border-line pt-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-ink">
                Select images to add ({selectedPending.length}/{pending.length}{" "}
                selected)
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  className="btn-ghost !px-3 !py-1 text-sm"
                  onClick={() => selectAllPending(true)}
                >
                  Select all
                </button>
                <button
                  type="button"
                  className="btn-ghost !px-3 !py-1 text-sm"
                  onClick={() => selectAllPending(false)}
                >
                  Clear
                </button>
              </div>
            </div>

            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {pending.map((item) => (
                <li key={item.id} className="border border-line bg-surface-elevated">
                  <label className="flex cursor-pointer flex-col">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.previewUrl}
                      alt={item.file.name}
                      className="aspect-[4/3] w-full object-cover"
                    />
                    <span className="flex items-start gap-3 p-3 text-sm">
                      <input
                        type="checkbox"
                        className="mt-1"
                        checked={item.selected}
                        onChange={() => togglePending(item.id)}
                      />
                      <span className="min-w-0">
                        <span className="block truncate text-ink">
                          {item.file.name}
                        </span>
                        <span className="text-xs text-muted">
                          {item.width}×{item.height} ·{" "}
                          {(item.file.size / 1024).toFixed(0)} KB
                        </span>
                      </span>
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex flex-wrap gap-3">
          <button
            type="submit"
            className="btn-primary"
            disabled={saving || selectedPending.length === 0 || slotsLeft <= 0}
          >
            {saving
              ? "Adding…"
              : `Add selected to carousel (${selectedPending.length})`}
          </button>
          {pending.length > 0 && (
            <button type="button" className="btn-ghost" onClick={clearPending}>
              Clear selection
            </button>
          )}
        </div>

        {slotsLeft <= 0 && (
          <p className="text-sm text-muted">
            Carousel is full. Remove an image before adding more.
          </p>
        )}
      </form>

      {error && <p className="text-sm text-danger">{error}</p>}

      {loading ? (
        <p className="text-muted">Loading images…</p>
      ) : images.length === 0 ? (
        <p className="text-muted">No carousel images yet.</p>
      ) : (
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {images.map((image) => (
            <li key={image.id} className="panel overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={image.url}
                alt={image.alt_text || image.original_name}
                className="aspect-[4/3] w-full object-cover"
              />
              <div className="space-y-3 p-4">
                <p className="truncate text-sm text-ink">
                  {image.alt_text || image.original_name}
                </p>
                <button
                  type="button"
                  className="btn-danger"
                  onClick={() => void removeImage(image.id)}
                >
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
