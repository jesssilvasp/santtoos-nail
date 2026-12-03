"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AdminLogin() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Falha no login.");
      router.push("/admin");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha no login.");
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-dvh items-center justify-center bg-cream-50 px-4 py-12">
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            "radial-gradient(40rem 30rem at 80% 10%, rgba(224,176,154,0.18), transparent 60%)",
        }}
      />
      <div className="relative w-full max-w-sm animate-fade-up">
        <div className="mb-8 text-center">
          <p className="font-serif text-3xl font-semibold text-ink-900">
            Santtoos <span className="font-script text-blush-600">Nails</span>
          </p>
          <p className="mt-2 text-xs font-bold uppercase tracking-[0.24em] text-ink-400">
            Área administrativa
          </p>
        </div>

        <form
          onSubmit={submit}
          className="space-y-4 rounded-3xl border border-cream-200 bg-white p-7 shadow-sm"
        >
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-500">
              E-mail
            </span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="username"
              className="w-full rounded-xl border border-cream-200 bg-cream-50 px-4 py-3 text-sm outline-none transition focus:border-blush-400 focus:ring-2 focus:ring-blush-200"
              placeholder="voce@estudio.com.br"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-500">
              Senha
            </span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              className="w-full rounded-xl border border-cream-200 bg-cream-50 px-4 py-3 text-sm outline-none transition focus:border-blush-400 focus:ring-2 focus:ring-blush-200"
              placeholder="••••••••"
            />
          </label>

          {error && (
            <p className="rounded-xl border border-blush-200 bg-blush-50 p-3 text-sm text-blush-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-ink-900 px-6 py-3.5 text-sm font-bold text-cream-50 transition hover:bg-blush-700 disabled:opacity-60"
          >
            {loading ? "Entrando…" : "Entrar"}
          </button>

          <p className="rounded-xl bg-cream-100 p-3 text-center text-xs text-ink-500">
            Acesso de demonstração
            <br />
            <span className="font-semibold text-ink-700">
              admin@santtoosnails.com.br
            </span>{" "}
            ·{" "}
            <span className="font-semibold text-ink-700">santtoos123</span>
          </p>

          <a
            href="/"
            className="block text-center text-xs font-semibold text-ink-400 underline-offset-2 hover:text-blush-700 hover:underline"
          >
            ← Voltar para o site
          </a>
        </form>
      </div>
    </div>
  );
}

