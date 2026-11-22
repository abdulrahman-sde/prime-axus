"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight } from "reicon-react";
import { TextureButton } from "@/components/ui/texture-button";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth-client";
import { safeNext } from "@/lib/safe-next";

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}

export function CustomerAuthForm({
  mode,
  googleEnabled = false,
  codeEnabled = false,
}: {
  mode: "login" | "signup";
  googleEnabled?: boolean;
  codeEnabled?: boolean;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [codeSent, setCodeSent] = useState(false);
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const nextParam = searchParams.get("next");
  const next = safeNext(nextParam, "/account/orders");
  const otherHref = `${mode === "login" ? "/account/signup" : "/account/login"}${
    nextParam ? `?next=${encodeURIComponent(next)}` : ""
  }`;

  async function handleGoogle() {
    setLoading(true);
    setError(null);
    const { error } = await authClient.signIn.social({
      provider: "google",
      callbackURL: next,
      errorCallbackURL: `/account/login${nextParam ? `?next=${encodeURIComponent(next)}` : ""}`,
    });
    if (error) {
      setError(error.message ?? "Google sign-in is unavailable right now");
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    if (!codeSent) {
      const { error } = await authClient.emailOtp.sendVerificationOtp({
        email: email.trim(),
        type: "sign-in",
      });
      if (error) {
        setError(error.message ?? "We could not send a code. Try again.");
      } else {
        setCodeSent(true);
      }
      setLoading(false);
      return;
    }

    const { error } = await authClient.signIn.emailOtp({
      email: email.trim(),
      otp: otp.trim(),
    });
    if (error) {
      setError(error.message ?? "That code is not valid");
      setLoading(false);
      return;
    }
    router.push(next);
    router.refresh();
  }

  return (
    <div className="w-full max-w-sm space-y-4">
      {googleEnabled && (
        <TextureButton
          type="button"
          variant="secondary"
          className="w-full"
          disabled={loading}
          onClick={handleGoogle}
        >
          <GoogleIcon />
          Continue with Google
        </TextureButton>
      )}

      {googleEnabled && codeEnabled && (
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span className="h-px flex-1 bg-border" />
          or
          <span className="h-px flex-1 bg-border" />
        </div>
      )}

      {codeEnabled && (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="email"
              className="text-sm font-medium text-foreground"
            >
              Email
            </label>
            <Input
              id="email"
              type="email"
              required
              readOnly={codeSent}
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-10 px-3.5 text-sm"
            />
          </div>

          {codeSent && (
            <div className="space-y-1.5">
              <label
                htmlFor="otp"
                className="text-sm font-medium text-foreground"
              >
                6-digit code
              </label>
              <Input
                id="otp"
                required
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                placeholder="123456"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                className="h-10 px-3.5 text-sm tracking-widest"
              />
              <p className="text-xs text-muted-foreground">
                We emailed a code to {email}. It expires in 10 minutes.
              </p>
            </div>
          )}

          {error && (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          )}

          <TextureButton type="submit" className="w-full" disabled={loading}>
            {loading
              ? "Please wait..."
              : codeSent
                ? "Verify and continue"
                : "Email me a code"}
            {!loading && <ArrowRight size={16} />}
          </TextureButton>
        </form>
      )}

      {!googleEnabled && !codeEnabled && (
        <p className="rounded-lg border border-border p-4 text-sm text-muted-foreground">
          Sign-in is not available yet. Please check back soon, or contact us
          to place an order.
        </p>
      )}

      {error && !codeEnabled && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}

      <p className="text-center text-xs text-muted-foreground">
        No password needed. New here? Signing in creates your account.
      </p>
      <p className="text-center text-sm text-muted-foreground">
        {mode === "signup" ? "Already have an account?" : "New here?"}{" "}
        <Link
          href={otherHref}
          className="font-medium text-foreground underline underline-offset-4"
        >
          {mode === "signup" ? "Sign in" : "Create an account"}
        </Link>
      </p>
    </div>
  );
}
