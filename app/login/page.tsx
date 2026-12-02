"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setError("Please enter both your email address and password.");
      return;
    }

    setError(null);
    setInfoMessage(null);
    setIsSubmitting(true);

    try {
      const supabase = createClient();
      const { error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (authError) {
        setError(authError.message);
        setIsSubmitting(false);
        return;
      }

      router.push("/");
      router.refresh();
    } catch {
      setError("Unable to reach authentication service. Please try again.");
      setIsSubmitting(false);
    }
  };

  const handleForgotPassword = async () => {
    setError(null);
    if (!email.trim()) {
      setInfoMessage(
        "Enter your email address above first, then click Forgot password? to receive a reset link."
      );
      return;
    }

    const supabase = createClient();
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(
      email.trim(),
      {
        redirectTo: `${window.location.origin}/login`,
      }
    );

    if (resetError) {
      setError(resetError.message);
      return;
    }

    setInfoMessage(`Password reset email sent to ${email.trim()}.`);
  };

  return (
    <div className="relative flex min-h-screen w-full items-center overflow-hidden bg-[#FDF8F3]">
      {/* Background artwork containing PCMC crest, building, and ballot illustration */}
      <Image
        src="/img1.png"
        alt="Pimpri Chinchwad Municipal Corporation Electoral Background"
        fill
        priority
        className="pointer-events-none object-cover object-left-top select-none"
      />

      {/* Soft readability scrim on narrow mobile/tablet screens */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[#FDF8F3]/75 backdrop-blur-[1px] lg:hidden"
      />

      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-8 px-5 py-10 sm:px-8 lg:flex-row lg:items-center lg:gap-12 lg:px-12">
        {/* Left: PCMC VoterCore Wordmark & Tagline (positioned beneath image's top-left crest on desktop) */}
        <div className="w-full max-w-lg text-left lg:pt-20">
          <p className="mb-2 text-xs font-bold tracking-wider text-[#0F2142] uppercase lg:hidden">
            Pimpri Chinchwad Municipal Corporation
          </p>

          <h1 className="text-4xl font-extrabold tracking-tight text-[#0F1E36] sm:text-[54px] sm:leading-[1.04]">
            PCMC
            <span className="block">
              <span className="text-[#EA580C]">Voter</span>
              <span className="text-[#0F1E36]">Core</span>
            </span>
          </h1>

          <p className="mt-3 text-base font-medium text-[#374151] sm:text-lg">
            Electoral Roll OS v4.2
          </p>

          <div className="my-5 h-px w-44 bg-[#D8D1C7]" />

          <p className="text-[15px] font-medium leading-relaxed text-[#4B5563] sm:text-base">
            Transparent Elections.
            <br />
            Stronger Democracy.
          </p>
        </div>

        {/* Right: Floating Sign-In Card */}
        <div className="w-full max-w-[430px]">
          <div className="rounded-3xl border border-white/90 bg-white/95 p-6 shadow-[0_22px_55px_rgba(28,25,23,0.1)] backdrop-blur-md sm:p-9">
            {/* VC Brand Mark */}
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#F97316] to-[#DC4E08] text-xl font-extrabold tracking-tight text-white shadow-[0_8px_20px_rgba(234,88,12,0.28)]">
              VC
            </div>

            <div className="mt-5 text-center">
              <h2 className="text-2xl font-extrabold tracking-tight text-[#0F1E36]">
                Welcome Back
              </h2>
              <p className="mt-1.5 text-[13px] text-[#6B7280]">
                Sign in to access your PCMC VoterCore dashboard
              </p>
            </div>

            <form onSubmit={handleSubmit} className="mt-7 space-y-4">
              {/* Email Input */}
              <div className="relative flex items-center">
                <Mail className="pointer-events-none absolute left-3.5 h-4.5 w-4.5 text-[#9CA3AF]" />
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email Address"
                  aria-label="Email Address"
                  className="h-12 w-full rounded-xl border border-[#E5E7EB] bg-white pr-4 pl-11 text-sm text-[#111827] placeholder-[#9CA3AF] transition-colors focus:border-[#EA580C] focus:outline-none"
                />
              </div>

              {/* Password Input */}
              <div className="relative flex items-center">
                <Lock className="pointer-events-none absolute left-3.5 h-4.5 w-4.5 text-[#9CA3AF]" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  aria-label="Password"
                  className="h-12 w-full rounded-xl border border-[#E5E7EB] bg-white pr-11 pl-11 text-sm text-[#111827] placeholder-[#9CA3AF] transition-colors focus:border-[#EA580C] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 rounded-lg p-1 text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4.5 w-4.5" />
                  ) : (
                    <Eye className="h-4.5 w-4.5" />
                  )}
                </button>
              </div>

              {/* Remember me & Forgot password */}
              <div className="flex items-center justify-between gap-2 pt-0.5 text-xs">
                <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-[#4B5563]">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-4 w-4 rounded border-[#D1D5DB] accent-[#EA580C]"
                  />
                  <span>Remember me</span>
                </label>

                <button
                  type="button"
                  onClick={handleForgotPassword}
                  className="font-semibold text-[#D9581A] hover:underline"
                >
                  Forgot password?
                </button>
              </div>

              {infoMessage && (
                <p className="rounded-xl border border-[#F2D3BC] bg-[#FDF1E8] px-3 py-2 text-xs font-medium text-[#9A3B12]">
                  {infoMessage}
                </p>
              )}

              {error && (
                <p className="rounded-xl border border-[#F9CBD1] bg-[#FCE8EA] px-3 py-2 text-xs font-medium text-[#BE123C]">
                  {error}
                </p>
              )}

              {/* Primary Sign In CTA */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="mt-1 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#F97316] to-[#DC520C] text-[15px] font-bold text-white shadow-[0_8px_20px_rgba(234,88,12,0.28)] transition-all hover:brightness-105 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4.5 w-4.5 animate-spin" />
                    <span>Signing In...</span>
                  </>
                ) : (
                  <>
                    <span>Sign In</span>
                    <ArrowRight className="h-4.5 w-4.5" />
                  </>
                )}
              </button>
            </form>

            {/* Footer */}
            <div className="mt-7 flex items-center gap-3">
              <div className="h-px flex-1 bg-[#E5E7EB]" />
              <span className="text-[11.5px] font-medium text-[#6B7280]">
                Authorized Personnel Only
              </span>
              <div className="h-px flex-1 bg-[#E5E7EB]" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
