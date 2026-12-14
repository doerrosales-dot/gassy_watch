"use client";

import { useEffect, useState } from "react";
import type { CarouselImage } from "@/lib/types";

type ImageCarouselProps = {
  images: CarouselImage[];
};

export default function ImageCarousel({ images }: ImageCarouselProps) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    setIndex(0);
  }, [images.length]);

  useEffect(() => {
    if (images.length <= 1) return;
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % images.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [images.length]);

  if (images.length === 0) {
    return null;
  }

  const active = images[index] ?? images[0];

  function go(delta: number) {
    setIndex((current) => (current + delta + images.length) % images.length);
  }

  return (
    <section className="border-t border-line bg-surface px-6 py-16 sm:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-3xl tracking-tight text-ink md:text-4xl">
              From the bench
            </h2>
            <p className="mt-2 text-sm text-muted">
              A look at the workshop and the watches we restore.
            </p>
          </div>
          {images.length > 1 && (
            <div className="flex gap-2">
              <button
                type="button"
                className="btn-ghost !px-3 !py-2"
                onClick={() => go(-1)}
                aria-label="Previous image"
              >
                ←
              </button>
              <button
                type="button"
                className="btn-ghost !px-3 !py-2"
                onClick={() => go(1)}
                aria-label="Next image"
              >
                →
              </button>
            </div>
          )}
        </div>

        <div className="relative mt-8 overflow-hidden border border-line bg-ink/5">
          <div className="relative aspect-[16/9] w-full">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              key={active.id}
              src={active.url}
              alt={active.alt_text || active.original_name}
              className="h-full w-full object-cover animate-fade-up"
            />
          </div>
        </div>

        {images.length > 1 && (
          <div className="mt-4 flex justify-center gap-2">
            {images.map((image, i) => (
              <button
                key={image.id}
                type="button"
                aria-label={`Show image ${i + 1}`}
                onClick={() => setIndex(i)}
                className={`h-1.5 w-6 transition-colors ${
                  i === index ? "bg-ink" : "bg-line"
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
