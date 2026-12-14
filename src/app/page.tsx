import Link from "next/link";
import ImageCarousel from "@/components/ImageCarousel";
import LiveWatchDial from "@/components/LiveWatchDial";
import { listCarouselImages } from "@/lib/carousel";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const carouselImages = listCarouselImages();

  return (
    <>
      <section className="relative min-h-screen overflow-hidden hero-classic">
        <div className="relative mx-auto flex min-h-screen w-full max-w-6xl items-center px-6 sm:px-8">
          <LiveWatchDial />

          <div className="relative z-10 w-full max-w-xl pb-16 pt-28 md:max-w-[48%]">
            <p className="animate-fade-up font-display text-[2.75rem] leading-[1.05] tracking-tight text-ink sm:text-6xl md:text-7xl">
              Gassy Watch Repair
            </p>
            <h1 className="animate-fade-up-delay mt-6 text-xl font-medium leading-snug tracking-tight text-ink-soft sm:text-2xl">
              Quality has its own price
            </h1>
            <p className="animate-fade-up-delay-2 mt-5 text-[0.95rem] leading-relaxed text-muted md:text-base">
              Mechanical servicing, crystal work, and careful regulation for
              watches that deserve another lifetime on the wrist.
            </p>
            <div className="animate-fade-up-delay-2 mt-10 flex flex-wrap gap-3">
              <Link href="/login/user" className="btn-primary">
                Customer login
              </Link>
              <Link href="/login/staff" className="btn-ghost">
                Staff login
              </Link>
            </div>
          </div>
        </div>
      </section>

      <ImageCarousel images={carouselImages} />

      <section
        id="services"
        className="border-t border-line bg-surface-elevated px-6 py-20 sm:px-8"
      >
        <div className="mx-auto max-w-6xl">
          <h2 className="font-display text-4xl tracking-tight text-ink md:text-5xl">
            Workshop services
          </h2>
          <p className="mt-4 max-w-2xl text-muted">
            From routine oiling to full overhauls — every movement is handled on
            the bench with measured care.
          </p>
          <ul className="mt-14 grid gap-10 md:grid-cols-3">
            {[
              {
                title: "Full service",
                copy: "Disassembly, ultrasonic cleaning, lubrication, timing, and water-resistance checks where applicable.",
              },
              {
                title: "Crystal & case",
                copy: "Crystal replacement, gasket work, polishing, and case refinishing for daily wearers and heirlooms.",
              },
              {
                title: "Diagnostics",
                copy: "Bench evaluation with a clear estimate before any repair begins — no surprises on the ticket.",
              },
            ].map((item) => (
              <li key={item.title} className="border-t border-line pt-6">
                <h3 className="font-display text-2xl tracking-tight text-ink">
                  {item.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-muted">{item.copy}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
