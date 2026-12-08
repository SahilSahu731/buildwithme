import Link from "next/link";
import { PiArrowLeft as ArrowLeft } from "react-icons/pi";
import { BrandMark, Wordmark } from "@/components/ui/brand";
import { AuthForm } from "@/components/auth/auth-form";
import { AuthShowcase } from "@/components/auth/auth-showcase";
import { supabaseConfigured } from "@/lib/env";

export const metadata = { title: "Sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const params = await searchParams;
  return (
    <div className="grid min-h-svh grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] bg-backdrop max-[1000px]:grid-cols-1">
      <div className="flex min-h-svh flex-col px-12 py-9 max-[600px]:px-6 max-[600px]:py-6">
        <header className="flex items-center justify-between gap-5">
          <Link
            data-ui="brand"
            aria-label="BuildWithMe home"
            className="group/brand inline-flex items-center gap-2.5 whitespace-nowrap"
            href="/"
          >
            <BrandMark size={28} />
            <Wordmark className="text-[24px]" />
          </Link>
          <Link
            className="flex min-h-10 items-center gap-2 rounded-full px-4 text-sm text-muted transition-colors hover:bg-surface hover:text-ink max-[600px]:px-3"
            href="/"
          >
            <ArrowLeft size={17} />
            <span className="max-[600px]:sr-only">Back to home</span>
          </Link>
        </header>
        <main
          className="mx-auto my-auto w-full max-w-100 py-12 animate-[auth-reveal_0.65s_cubic-bezier(0.22,1,0.36,1)_both] motion-reduce:animate-none"
          aria-labelledby="auth-title"
        >
          <AuthForm
            configured={supabaseConfigured}
            initialError={params.error}
            nextPath={params.next}
          />
        </main>
        <p className="m-0 text-[12.5px] text-faint">
          Signing in creates your builder profile. No spam, ever.
        </p>
      </div>

      <AuthShowcase />
    </div>
  );
}
