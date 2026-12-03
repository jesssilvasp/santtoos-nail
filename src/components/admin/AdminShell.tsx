"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

const NAV = [
  {
    href: "/admin",
    label: "Dashboard",
    icon: (
      <path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" />
    ),
  },
  {
    href: "/admin/agenda",
    label: "Agenda",
    icon: (
      <path d="M8 2v4M16 2v4M3 9h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" />
    ),
  },
  {
    href: "/admin/servicos",
    label: "Serviços",
    icon: (
      <path d="M12 2l2.4 6.8L21 9.3l-5 4.4 1.6 7-5.6-3.8L6.4 20.7l1.6-7-5-4.4 6.6-.5z" />
    ),
  },
  {
    href: "/admin/clientes",
    label: "Clientes",
    icon: (
      <path d="M17 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM21 21v-2a4 4 0 0 0-3-3.87M15.5 3.3a4 4 0 0 1 0 7.4" />
    ),
  },
  {
    href: "/admin/galeria",
    label: "Galeria",
    icon: (
      <path d="M3 5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM8.5 10a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM21 15l-5-5L5 21" />
    ),
  },
  {
    href: "/admin/config",
    label: "Configurações",
    icon: (
      <path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    ),
  },
];

export default function AdminShell({
  adminName,
  children,
}: {
  adminName: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);

  const isActive = (href: string) =>
    href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);

  const logout = async () => {
    setLoggingOut(true);
    await fetch("/api/auth/logout", { method: "POST" });
    router.refresh();
  };

  const navContent = (
    <>
      <nav className="flex flex-col gap-1" aria-label="Navegação administrativa">
        {NAV.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setMobileNav(false)}
            className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition ${
              isActive(item.href)
                ? "bg-blush-600/20 text-blush-300"
                : "text-cream-200/70 hover:bg-white/5 hover:text-cream-50"
            }`}
          >
            <svg
              className="h-[18px] w-[18px]"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              {item.icon}
            </svg>
            {item.label}
          </Link>
        ))}
      </nav>

      <div className="mt-auto space-y-2 border-t border-white/10 pt-4">
        <Link
          href="/"
          target="_blank"
          className="flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-semibold text-cream-200/70 transition hover:bg-white/5 hover:text-cream-50"
        >
          <svg
            className="h-[18px] w-[18px]"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14L21 3" />
          </svg>
          Ver o site
        </Link>
        <button
          type="button"
          onClick={logout}
          disabled={loggingOut}
          className="flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-semibold text-cream-200/70 transition hover:bg-white/5 hover:text-cream-50 disabled:opacity-50"
        >
          <svg
            className="h-[18px] w-[18px]"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
          </svg>
          Sair
        </button>
        <p className="px-4 pt-2 text-xs text-cream-200/40">
          Olá, {adminName}
        </p>
      </div>
    </>
  );

  return (
    <div className="flex min-h-dvh bg-cream-50">
      {/* Sidebar desktop */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col bg-ink-900 px-4 py-6 lg:flex">
        <Link href="/admin" className="mb-8 block px-2 leading-none">
          <span className="font-serif text-xl font-semibold text-cream-50">
            Santtoos
          </span>
          <span className="font-script text-xl text-blush-300"> Nails</span>
          <span className="mt-1 block text-[10px] font-bold uppercase tracking-[0.24em] text-cream-200/40">
            Painel administrativo
          </span>
        </Link>
        {navContent}
      </aside>

      {/* Topbar mobile */}
      <div className="fixed inset-x-0 top-0 z-30 flex items-center justify-between bg-ink-900 px-4 py-3 lg:hidden">
        <Link href="/admin" className="leading-none">
          <span className="font-serif text-lg font-semibold text-cream-50">
            Santtoos
          </span>
          <span className="font-script text-lg text-blush-300"> Nails</span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileNav((v) => !v)}
          aria-label="Abrir menu"
          className="rounded-lg p-2 text-cream-100 hover:bg-white/10"
        >
          <svg
            className="h-6 w-6"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            {mobileNav ? (
              <path d="M6 6l12 12M18 6L6 18" />
            ) : (
              <path d="M4 7h16M4 12h16M4 17h16" />
            )}
          </svg>
        </button>
      </div>

      {mobileNav && (
        <div className="fixed inset-0 z-40 bg-ink-900 px-4 pb-8 pt-16 lg:hidden">
          <div className="flex h-full flex-col">{navContent}</div>
        </div>
      )}

      {/* Conteúdo */}
      <div className="min-w-0 flex-1 pt-14 lg:ml-60 lg:pt-0">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-8 sm:py-8">
          {children}
        </div>
      </div>
    </div>
  );
}

