import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import BrandLogo from "@/components/shared/brand-logo";
import {
  EMAIL_CODE_LOGIN_ENABLED,
  GOOGLE_LOGIN_ENABLED,
} from "@/lib/auth";
import { CustomerAuthForm } from "@/features/auth/components/customer-auth-form";

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false, follow: false },
};

export default function CustomerLoginPage() {
  return (
    <main className="flex flex-1 flex-col px-5 py-10 sm:px-6 sm:py-16">
      <div className="m-auto w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <Link href="/" className="flex justify-center" aria-label="Prime Axus home">
            <BrandLogo variant="wordmark" className="h-6" />
          </Link>
          <h1 className="mt-6 text-2xl font-semibold tracking-tight text-foreground">
            Sign in
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Sign in to place orders and track them.
          </p>
        </div>
        <Suspense fallback={null}>
          <CustomerAuthForm
            mode="login"
            googleEnabled={GOOGLE_LOGIN_ENABLED}
            codeEnabled={EMAIL_CODE_LOGIN_ENABLED}
          />
        </Suspense>
      </div>
    </main>
  );
}
