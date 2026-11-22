"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, EyeClosed, EyeOpen, Lock } from "reicon-react";
import { TextureButton } from "@/components/ui/texture-button";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth-client";
import { safeNext } from "@/lib/safe-next";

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
  const [method, setMethod] = useState<"password" | "code">("password");
  const [codeSent, setCodeSent] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const nextParam = searchParams.get("next");
  const next = safeNext(nextParam, "/account/orders");
  const otherHref = `${mode === "login" ? "/account/signup" : "/account/login"}${
    nextParam ? `?next=${encodeURIComponent(next)}` : ""
  }`;

  function done() {
    router.push(next);
    router.refresh();
  }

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

    if (method === "code") {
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
      done();
      return;
    }

    if (mode === "signup" && password.length < 8) {
      setError("Password must be at least 8 characters");
      setLoading(false);
      return;
    }

    const { error } =
      mode === "signup"
        ? await authClient.signUp.email({
            email: email.trim(),
            password,
            name: name.trim(),
          })
        : await authClient.signIn.email({ email: email.trim(), password });

    if (error) {
      setError(
        error.message ??
          (mode === "signup"
            ? "We could not create your account"
            : "Invalid email or password"),
      );
      setLoading(false);
      return;
    }

    done();
  }

  const usingCode = method === "code";

  return (
    <div className="w-full max-w-sm space-y-4">
      {googleEnabled && (
        <>
          <TextureButton
            type="button"
            variant="secondary"
            size="lg"
            className="w-full"
            disabled={loading}
            onClick={handleGoogle}
          >
            Continue with Google
          </TextureButton>
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="h-px flex-1 bg-border" />
            or
            <span className="h-px flex-1 bg-border" />
          </div>
        </>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === "signup" && !usingCode && (
          <div className="space-y-1.5">
            <label
              htmlFor="name"
              className="text-sm font-medium text-foreground"
            >
              Full name
            </label>
            <Input
              id="name"
              required
              minLength={2}
              maxLength={120}
              autoComplete="name"
              placeholder="Alex Rivera"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-11 px-3.5 text-base"
            />
          </div>
        )}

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
            readOnly={usingCode && codeSent}
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="h-11 px-3.5 text-base"
          />
        </div>

        {!usingCode && (
          <div className="space-y-1.5">
            <label
              htmlFor="password"
              className="text-sm font-medium text-foreground"
            >
              Password
            </label>
            <div className="relative">
              <Lock
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                required
                minLength={mode === "signup" ? 8 : undefined}
                maxLength={128}
                autoComplete={
                  mode === "signup" ? "new-password" : "current-password"
                }
                placeholder={
                  mode === "signup" ? "At least 8 characters" : "••••••••"
                }
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-11 pl-10 pr-10 text-base"
              />
              <button
                type="button"
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-muted-foreground transition-colors hover:text-foreground"
              >
                {showPassword ? <EyeClosed size={16} /> : <EyeOpen size={16} />}
              </button>
            </div>
          </div>
        )}

        {usingCode && codeSent && (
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
              className="h-11 px-3.5 text-base tracking-widest"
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

        <TextureButton
          type="submit"
          size="lg"
          className="w-full"
          disabled={loading}
        >
          {loading
            ? "Please wait..."
            : usingCode
              ? codeSent
                ? "Verify and continue"
                : "Email me a code"
              : mode === "signup"
                ? "Create account"
                : "Sign in"}
          {!loading && <ArrowRight size={16} />}
        </TextureButton>
      </form>

      {codeEnabled && (
        <button
          type="button"
          onClick={() => {
            setMethod(usingCode ? "password" : "code");
            setCodeSent(false);
            setOtp("");
            setError(null);
          }}
          className="w-full text-center text-sm font-medium text-muted-foreground underline underline-offset-4 hover:text-foreground"
        >
          {usingCode ? "Use a password instead" : "Email me a sign-in code instead"}
        </button>
      )}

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
