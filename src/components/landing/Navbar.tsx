"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BookButton } from "@/components/booking/BookingModal";

const LINKS = [
  { href: "#sobre", label: "Sobre" },
  { href: "#servicos", label: "Serviços" },
  { href: "#galeria", label: "Galeria" },
  { href: "#depoimentos", label: "Depoimentos" },
  { href: "#contato", label: "Contato" },
];

export default function Navbar({
  storeName,
  tagline,
}: {
  storeName: string;
  tagline: string;
}) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-all duration-300 ${
        scrolled
          ? "border-b border-cream-200 bg-cream-50/90 py-2.5 shadow-sm backdrop-blur-md"
          : "bg-transparent py-4"
      }`}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 sm:px-6">
        {/* Marca */}
        <Link href="#inicio" className="group leading-none">
          <span className="font-serif text-2xl font-semibold tracking-wide text-ink-900">
            {storeName.split(" ")[0]}
          </span>
          <span className="font-script text-2xl text-blush-600">
            {" "}
            {storeName.split(" ").slice(1).join(" ")}
          </span>
          <span className="mt-0.5 hidden text-[10px] font-medium uppercase tracking-[0.28em] text-ink-400 sm:block">
            {tagline}
          </span>
        </Link>

        {/* Navegação desktop */}
        <nav className="hidden items-center gap-7 lg:flex" aria-label="Principal">
          {LINKS.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="text-sm font-semibold text-ink-700 transition hover:text-blush-700"
            >
              {l.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <BookButton
            label="Agendar horário"
            className="hidden !px-5 !py-2.5 sm:inline-flex"
          />
          {/* Botão mobile */}
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label={menuOpen ? "Fechar menu" : "Abrir menu"}
            aria-expanded={menuOpen}
            className="rounded-full border border-cream-200 bg-white p-2.5 text-ink-900 lg:hidden"
          >
            {menuOpen ? (
              <svg
                className="h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            ) : (
              <svg
                className="h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Menu mobile */}
      {menuOpen && (
        <nav
          className="border-t border-cream-200 bg-cream-50/95 px-4 py-4 backdrop-blur-md lg:hidden"
          aria-label="Menu mobile"
        >
          <div className="flex flex-col gap-1">
            {LINKS.map((l) => (
              <a
                key={l.href}
                href={l.href}
                onClick={() => setMenuOpen(false)}
                className="rounded-xl px-4 py-3 text-sm font-semibold text-ink-800 transition hover:bg-cream-100"
              >
                {l.label}
              </a>
            ))}
            <div className="mt-2 px-2 pb-1">
              <BookButton
                label="Agendar horário"
                className="w-full !px-5 !py-3"
              />
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}

