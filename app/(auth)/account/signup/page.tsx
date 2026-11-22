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
  title: "Create account",
  robots: { index: false, follow: false },
};

export default function CustomerSignupPage() {
  return (
    <main className="flex flex-1 flex-col px-5 py-10 sm:px-6 sm:py-16">
      <div className="m-auto w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <Link href="/" className="flex justify-center" aria-label="Prime Axus home">
            <BrandLogo variant="wordmark" className="h-6" />
          </Link>
          <h1 className="mt-6 text-2xl font-semibold tracking-tight text-foreground">
            Create your account
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            One account to place orders and track every delivery.
          </p>
        </div>
        <Suspense fallback={null}>
          <CustomerAuthForm
            mode="signup"
            googleEnabled={GOOGLE_LOGIN_ENABLED}
            codeEnabled={EMAIL_CODE_LOGIN_ENABLED}
          />
        </Suspense>
        <p className="mt-6 text-center text-xs leading-5 text-muted-foreground">
          By creating an account you agree to our{" "}
          <Link href="/terms" className="underline underline-offset-4">
            Terms
          </Link>{" "}
          and{" "}
          <Link href="/privacy" className="underline underline-offset-4">
            Privacy Policy
          </Link>
          .
        </p>
      </div>
    </main>
  );
}
