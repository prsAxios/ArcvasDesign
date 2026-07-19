"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { login } from "@/lib/auth";

interface Props {
  onSuccess: () => void;
  theme: "dark" | "light";
}

export default function LoginPage({ onSuccess, theme }: Props) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    // Tiny artificial delay for UX feel
    await new Promise((r) => setTimeout(r, 600));

    if (login(username.trim(), password)) {
      onSuccess();
    } else {
      setError("Invalid username or password.");
      setLoading(false);
    }
  }

  const isDark = theme === "dark";

  return (
    <div
      className="relative flex h-screen w-full items-center justify-center overflow-hidden"
      style={{ background: isDark ? "#000" : "#fff" }}
    >
      {/* Subtle radial glow behind the card */}
      <div
        aria-hidden
        style={{
          position: "absolute",
          inset: 0,
          background: isDark
            ? "radial-gradient(ellipse 60% 50% at 50% 50%, rgba(99,102,241,0.08) 0%, transparent 70%)"
            : "radial-gradient(ellipse 60% 50% at 50% 50%, rgba(99,102,241,0.06) 0%, transparent 70%)",
          pointerEvents: "none",
        }}
      />

      <div
        className={`relative flex w-full max-w-sm flex-col items-center px-8 py-10 rounded-2xl border transition-all duration-300 ${
          mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
        }`}
        style={{
          background: isDark ? "#0a0a0a" : "#ffffff",
          borderColor: isDark ? "#222" : "#e0e0e0",
          boxShadow: isDark
            ? "0 0 0 1px #222, 0 24px 64px rgba(0,0,0,0.8)"
            : "0 0 0 1px #e0e0e0, 0 24px 64px rgba(0,0,0,0.07)",
          transform: mounted ? "translateY(0)" : "translateY(16px)",
          transition: "opacity 0.4s ease, transform 0.4s ease",
        }}
      >
        {/* Logo */}
        <div className="mb-2 flex flex-col items-center gap-3">
          <Image
            src="/logo.png"
            alt="ArcvasDesign"
            width={52}
            height={52}
            className="object-contain"
            style={{ filter: isDark ? "invert(1)" : "none" }}
            priority
          />
          <h1
            className="text-2xl font-bold tracking-tight"
            style={{ color: isDark ? "#f0f0f0" : "#0a0a0a" }}
          >
            ArcvasDesign
          </h1>
          <p
            className="text-sm text-center"
            style={{ color: isDark ? "#888" : "#666" }}
          >
            Sign in to continue
          </p>
        </div>

        <div
          className="my-6 w-full border-t"
          style={{ borderColor: isDark ? "#1e1e1e" : "#efefef" }}
        />

        <form onSubmit={handleSubmit} className="w-full space-y-4">
          {/* Username */}
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="login-username"
              className="text-xs font-medium uppercase tracking-widest"
              style={{ color: isDark ? "#888" : "#666" }}
            >
              Username
            </label>
            <input
              id="login-username"
              type="text"
              autoComplete="username"
              autoFocus
              required
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                setError("");
              }}
              placeholder="arcvas"
              className="w-full rounded-lg border px-4 py-2.5 text-sm outline-none transition-all"
              style={{
                background: isDark ? "#141414" : "#f5f5f5",
                borderColor: error
                  ? "#ef4444"
                  : isDark
                  ? "#2a2a2a"
                  : "#e0e0e0",
                color: isDark ? "#f0f0f0" : "#0a0a0a",
              }}
              onFocus={(e) => {
                e.currentTarget.style.borderColor = error
                  ? "#ef4444"
                  : "#6366f1";
                e.currentTarget.style.boxShadow = error
                  ? "0 0 0 3px rgba(239,68,68,0.15)"
                  : "0 0 0 3px rgba(99,102,241,0.15)";
              }}
              onBlur={(e) => {
                e.currentTarget.style.borderColor = error
                  ? "#ef4444"
                  : isDark
                  ? "#2a2a2a"
                  : "#e0e0e0";
                e.currentTarget.style.boxShadow = "none";
              }}
            />
          </div>

          {/* Password */}
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="login-password"
              className="text-xs font-medium uppercase tracking-widest"
              style={{ color: isDark ? "#888" : "#666" }}
            >
              Password
            </label>
            <div className="relative">
              <input
                id="login-password"
                type={showPass ? "text" : "password"}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError("");
                }}
                placeholder="••••••"
                className="w-full rounded-lg border px-4 py-2.5 pr-11 text-sm outline-none transition-all"
                style={{
                  background: isDark ? "#141414" : "#f5f5f5",
                  borderColor: error
                    ? "#ef4444"
                    : isDark
                    ? "#2a2a2a"
                    : "#e0e0e0",
                  color: isDark ? "#f0f0f0" : "#0a0a0a",
                }}
                onFocus={(e) => {
                  e.currentTarget.style.borderColor = error
                    ? "#ef4444"
                    : "#6366f1";
                  e.currentTarget.style.boxShadow = error
                    ? "0 0 0 3px rgba(239,68,68,0.15)"
                    : "0 0 0 3px rgba(99,102,241,0.15)";
                }}
                onBlur={(e) => {
                  e.currentTarget.style.borderColor = error
                    ? "#ef4444"
                    : isDark
                    ? "#2a2a2a"
                    : "#e0e0e0";
                  e.currentTarget.style.boxShadow = "none";
                }}
              />
              <button
                type="button"
                tabIndex={-1}
                onClick={() => setShowPass((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs"
                style={{ color: isDark ? "#666" : "#999" }}
              >
                {showPass ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          {/* Error */}
          {error && (
            <p className="text-xs font-medium" style={{ color: "#ef4444" }}>
              {error}
            </p>
          )}

          {/* Submit */}
          <button
            id="login-submit"
            type="submit"
            disabled={loading}
            className="mt-2 w-full rounded-lg py-2.5 text-sm font-semibold tracking-wide transition-all duration-200"
            style={{
              background: loading ? "#4f46e5" : "#6366f1",
              color: "#fff",
              opacity: loading ? 0.8 : 1,
              boxShadow: loading
                ? "none"
                : "0 4px 14px rgba(99,102,241,0.4)",
            }}
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <svg
                  className="animate-spin h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8v8z"
                  />
                </svg>
                Signing in…
              </span>
            ) : (
              "Sign in"
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
