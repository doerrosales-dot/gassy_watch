import Link from "next/link";

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-line bg-ink text-[#e8edf4]">
      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-14 sm:px-8 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <p className="font-display text-3xl tracking-tight text-steel-bright">
            Gassy Watch Repair
          </p>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#b7c0cd]">
            Precision servicing and restoration for mechanical and quartz
            timepieces — measured work from bench to wrist.
          </p>
        </div>

        <div>
          <p className="text-xs uppercase tracking-[0.14em] text-steel">
            Explore
          </p>
          <ul className="mt-4 space-y-3 text-sm text-[#c5ced9]">
            <li>
              <Link href="/" className="hover:text-white">
                Home
              </Link>
            </li>
            <li>
              <a href="/#services" className="hover:text-white">
                Services
              </a>
            </li>
            <li>
              <Link href="/login/user" className="hover:text-white">
                Customer login
              </Link>
            </li>
            <li>
              <Link href="/login/user?mode=signup" className="hover:text-white">
                Create account
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <p className="text-xs uppercase tracking-[0.14em] text-steel">
            Workshop
          </p>
          <ul className="mt-4 space-y-3 text-sm text-[#c5ced9]">
            <li>
              <Link href="/login/staff" className="hover:text-white">
                Staff login
              </Link>
            </li>
            <li>
              <Link href="/portal" className="hover:text-white">
                Track a repair
              </Link>
            </li>
            <li className="pt-2 text-[#9aa5b4]">
              Bench consultations by appointment
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-6 py-5 text-xs text-[#8f9aab] sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>© {year} Gassy Watch Repair. All rights reserved.</p>
          <p>Quality has its own price.</p>
        </div>
      </div>
    </footer>
  );
}
