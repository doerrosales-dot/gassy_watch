import Link from "next/link";

export default function LoginChooserPage() {
  return (
    <section className="relative min-h-screen hero-classic px-5 pb-16 pt-28 md:px-8">
      <div className="relative z-10 mx-auto max-w-lg panel p-8">
        <p className="font-display text-3xl tracking-tight text-ink">Sign in</p>
        <p className="mt-2 text-sm text-muted">
          Choose the portal that matches your account.
        </p>

        <div className="mt-8 grid gap-4">
          <Link href="/login/user" className="btn-primary w-full">
            Customer login
          </Link>
          <Link href="/login/user?mode=signup" className="btn-ghost w-full">
            Create customer account
          </Link>
          <Link href="/login/staff" className="btn-ghost w-full">
            Staff login
          </Link>
        </div>

        <Link
          href="/"
          className="mt-8 inline-block text-sm text-muted underline-offset-4 hover:underline"
        >
          ← Back home
        </Link>
      </div>
    </section>
  );
}
