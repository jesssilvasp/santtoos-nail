import Navbar from "@/components/landing/Navbar";
import Gallery from "@/components/landing/Gallery";
import Reveal from "@/components/Reveal";
import BookingModal, {
  BookButton,
  type BookService,
  type BookSettings,
} from "@/components/booking/BookingModal";
import { db } from "@/db";
import {
  settings,
  services,
  gallery,
  testimonials,
} from "@/db/schema";
import type { GalleryRow, ServiceRow, SettingsRow, TestimonialRow } from "@/db/schema";
import { ensureSeeded, SEED_ABOUT_IMAGE } from "@/lib/seed";
import { brl, durationLabel, WEEKDAYS_FULL } from "@/lib/format";
import { waLink, genericBookingMessage } from "@/lib/whatsapp";
import { eq, asc } from "drizzle-orm";

export const dynamic = "force-dynamic";

const HERO_IMAGE =
  "https://images.pexels.com/photos/38901355/pexels-photo-38901355.jpeg?auto=compress&cs=tinysrgb&w=1100";
const HERO_IMAGE_SM =
  "https://images.pexels.com/photos/6941115/pexels-photo-6941115.jpeg?auto=compress&cs=tinysrgb&w=700";

const DEMO_SETTINGS: Partial<SettingsRow> = {
  storeName: "Santtoos Nails",
  tagline: "Beleza em cada detalhe",
  aboutTitle: "Uma experiência pensada para você",
  aboutText: "Um espaço acolhedor para cuidar das suas unhas com atenção, qualidade e muito carinho.",
  whatsapp: "5511999990000",
  phone: "(11) 99999-0000",
  address: "Rua das Camélias, 128 · Sala 03 — Centro, São Paulo/SP",
  mapQuery: "Rua das Camélias 128, Centro, São Paulo SP",
  instagram: "santtoosnails",
  openTime: "08:00",
  closeTime: "18:00",
  workDays: "1,2,3,4,5,6",
};

const DEMO_SERVICES: Array<Pick<ServiceRow, "id" | "name" | "description" | "duration" | "priceCents" | "priceNote" | "imageUrl" | "category" | "order" | "active">> = [
  { id: 1, name: "Manicure Completa", description: "Cuidado completo das mãos com acabamento impecável.", duration: 60, priceCents: 4500, priceNote: "", imageUrl: HERO_IMAGE, category: "Mãos", order: 1, active: true },
  { id: 2, name: "Pedicure Completa", description: "Hidratação, cuidado das cutículas e esmaltação dos pés.", duration: 75, priceCents: 5500, priceNote: "", imageUrl: HERO_IMAGE_SM, category: "Pés", order: 2, active: true },
  { id: 3, name: "Esmaltação em Gel", description: "Brilho intenso e duradouro com secagem em cabine.", duration: 60, priceCents: 7000, priceNote: "", imageUrl: HERO_IMAGE, category: "Gel", order: 3, active: true },
];

const DEMO_GALLERY: Array<Pick<GalleryRow, "id" | "title" | "category" | "imageUrl" | "order">> = [
  { id: 1, title: "Nude clássico", category: "Clássicas", imageUrl: HERO_IMAGE_SM, order: 1 },
  { id: 2, title: "Acabamento delicado", category: "Clássicas", imageUrl: HERO_IMAGE, order: 2 },
  { id: 3, title: "Esmaltação em gel", category: "Gel & Brilho", imageUrl: HERO_IMAGE_SM, order: 3 },
];

const DEMO_TESTIMONIALS: Array<Pick<TestimonialRow, "id" | "name" | "service" | "text" | "rating" | "active">> = [
  { id: 1, name: "Mariana Lopes", service: "Alongamento em Gel", text: "Atendimento cuidadoso e resultado maravilhoso. Recomendo!", rating: 5, active: true },
  { id: 2, name: "Camila Ferreira", service: "Esmaltação em Gel", text: "Ambiente lindo, pontualidade e muito capricho.", rating: 5, active: true },
];

export default async function Home() {
  await ensureSeeded();

  let settingsRows: SettingsRow[] = [];
  let svcRows: typeof DEMO_SERVICES = [];
  let galleryRows: typeof DEMO_GALLERY = [];
  let testiRows: typeof DEMO_TESTIMONIALS = [];
  try {
    if (!process.env.DATABASE_URL) throw new Error("demo mode");
    [settingsRows, svcRows, galleryRows, testiRows] = await Promise.all([
      db.select().from(settings).limit(1),
      db.select().from(services).where(eq(services.active, true)).orderBy(asc(services.order)),
      db.select().from(gallery).orderBy(asc(gallery.order), asc(gallery.id)),
      db.select().from(testimonials).where(eq(testimonials.active, true)).orderBy(asc(testimonials.id)),
    ]);
  } catch {
    // A landing page demonstrável não deve ficar em branco quando o banco ainda não foi configurado.
    settingsRows = [];
    svcRows = DEMO_SERVICES;
    galleryRows = DEMO_GALLERY;
    testiRows = DEMO_TESTIMONIALS;
  }

  const s = settingsRows[0] ?? DEMO_SETTINGS;
  const storeName = s?.storeName ?? "Santtoos Nails";
  const tagline = s?.tagline ?? "Beleza em cada detalhe";
  const workDayList =
    s?.workDays.split(",").map((x) => Number(x.trim())) ?? [];

  const bookServices: BookService[] = svcRows.map((v) => ({
    id: v.id,
    name: v.name,
    duration: v.duration,
    priceCents: v.priceCents,
    priceNote: v.priceNote,
  }));
  const bookSettings: BookSettings = {
    storeName,
    tagline,
    whatsapp: s?.whatsapp ?? "",
    workDays: s?.workDays ?? "",
    openTime: s?.openTime ?? "08:00",
    closeTime: s?.closeTime ?? "18:00",
  };

  return (
    <main className="overflow-x-clip">
      <Navbar storeName={storeName} tagline={tagline} />

      {/* ============================ HERO ============================ */}
      <section
        id="inicio"
        className="relative flex min-h-[100dvh] items-center pt-24 pb-14"
      >
        {/* fundo suave */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10"
          style={{
            background:
              "radial-gradient(60rem 40rem at 85% 10%, rgba(224,176,154,0.22), transparent 60%), radial-gradient(40rem 30rem at 5% 90%, rgba(223,194,141,0.18), transparent 60%)",
          }}
        />
        <div className="mx-auto grid w-full max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-[1.05fr_0.95fr]">
          <div className="animate-fade-up">
            <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-gold-300/70 bg-white/70 px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.22em] text-gold-600">
              <SparkleIcon className="h-3.5 w-3.5" />
              Studio de unhas &amp; nail art
            </p>
            <h1 className="font-serif text-4xl font-semibold leading-[1.08] text-ink-900 sm:text-5xl lg:text-6xl">
              Suas unhas merecem{" "}
              <em className="text-blush-600">esse cuidado</em> especial.
            </h1>
            <p className="mt-5 max-w-md text-base leading-relaxed text-ink-500 sm:text-lg">
              Manicure, pedicure, esmaltação em gel, alongamento e nail art em
              um ambiente pensado para o seu bem-estar. Agende online em menos
              de um minuto.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <a
                href={waLink(
                  bookSettings.whatsapp,
                  genericBookingMessage()
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-wa-500 px-7 py-4 text-sm font-bold text-white shadow-md shadow-wa-500/25 transition hover:bg-wa-600 active:scale-[0.98]"
              >
                <WhatsAppGlyph className="h-5 w-5" />
                Agendar pelo WhatsApp
              </a>
              <BookButton
                label="Agendar pelo Site"
                variant="outline"
                className="!px-7 !py-4"
              />
            </div>

            {/* selos de confiança */}
            <div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-3">
              <div>
                <div className="flex items-center gap-1 text-gold-500">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <StarIcon key={i} className="h-4 w-4" />
                  ))}
                </div>
                <p className="mt-1 text-xs font-medium text-ink-500">
                  Avaliação das clientes
                </p>
              </div>
              <div className="h-8 w-px bg-cream-300" />
              <div>
                <p className="font-serif text-xl font-semibold text-ink-900">
                  8+ anos
                </p>
                <p className="text-xs font-medium text-ink-500">
                  de experiência
                </p>
              </div>
              <div className="h-8 w-px bg-cream-300" />
              <div>
                <p className="font-serif text-xl font-semibold text-ink-900">
                  100%
                </p>
                <p className="text-xs font-medium text-ink-500">
                  higiene e esterilização
                </p>
              </div>
            </div>
          </div>

          {/* Colagem de imagens */}
          <div className="relative mx-auto w-full max-w-md animate-fade-up lg:max-w-none" style={{ animationDelay: "120ms" }}>
            <div className="relative">
              <div
                aria-hidden
                className="absolute -inset-3 -z-10 translate-x-4 translate-y-4 rounded-[2rem] border border-gold-400/50"
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={HERO_IMAGE}
                alt="Manicure em tom rosé com acabamento impecável"
                className="aspect-[4/5] w-full rounded-[2rem] object-cover shadow-2xl shadow-ink-900/20"
              />
              {/* badge flutuante */}
              <div className="absolute -left-4 bottom-10 hidden animate-float-soft rounded-2xl border border-cream-200 bg-white/95 px-5 py-4 shadow-xl backdrop-blur sm:block">
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-gold-600">
                  Agenda aberta
                </p>
                <p className="mt-0.5 font-serif text-lg font-semibold text-ink-900">
                  Seg a Sáb · {s?.openTime ?? "08:00"}–{s?.closeTime ?? "18:00"}
                </p>
              </div>
              {/* mini foto */}
              <div className="absolute -right-5 -top-6 hidden w-32 rotate-3 overflow-hidden rounded-2xl border-4 border-cream-50 shadow-xl md:block">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={HERO_IMAGE_SM}
                  alt="Unhas com esmalte nude"
                  className="aspect-square w-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ======================= FAIXA MARQUEE ======================= */}
      <div className="overflow-hidden border-y border-gold-300/40 bg-ink-900 py-3.5">
        <div className="flex w-max animate-marquee gap-8 whitespace-nowrap">
          {Array.from({ length: 2 }).map((_, dup) => (
            <div key={dup} className="flex items-center gap-8">
              {svcRows.map((v) => (
                <span
                  key={`${dup}-${v.id}`}
                  className="flex items-center gap-8 font-serif text-sm uppercase tracking-[0.24em] text-cream-200/80"
                >
                  {v.name}
                  <SparkleIcon className="h-3 w-3 text-gold-400" />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* ============================ SOBRE ============================ */}
      <section id="sobre" className="py-20 sm:py-28">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2">
          <Reveal>
            <div className="relative mx-auto max-w-md lg:max-w-none">
              <div
                aria-hidden
                className="absolute -inset-3 -z-10 -translate-x-4 translate-y-4 rounded-[2rem] border border-blush-300/60"
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={SEED_ABOUT_IMAGE}
                alt="Atendimento de manicure profissional com técnica precisa"
                className="aspect-[4/5] w-full rounded-[2rem] object-cover shadow-xl shadow-ink-900/10"
              />
              <div className="absolute -bottom-6 left-1/2 w-max -translate-x-1/2 rounded-2xl border border-gold-300/60 bg-white px-6 py-4 text-center shadow-lg">
                <p className="font-serif text-3xl font-semibold text-blush-700">
                  8+
                </p>
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-ink-500">
                  anos de dedicação
                </p>
              </div>
            </div>
          </Reveal>

          <Reveal delay={120}>
            <div>
              <SectionEyebrow>Sobre mim</SectionEyebrow>
              <h2 className="mt-3 font-serif text-3xl font-semibold leading-tight text-ink-900 sm:text-4xl">
                {s?.aboutTitle || "Uma experiência pensada para você"}
              </h2>
              <p className="mt-5 leading-relaxed text-ink-500">
                {s?.aboutText}
              </p>

              <ul className="mt-7 space-y-3.5">
                {[
                  [
                    "Higiene rigorosa",
                    "Instrumentos esterilizados e descartáveis a cada atendimento.",
                  ],
                  [
                    "Produtos de qualidade",
                    "Marcas que cuidam da saúde das suas unhas.",
                  ],
                  [
                    "Atendimento individual",
                    "Seu horário é só seu — sem pressa e sem fila.",
                  ],
                  [
                    "Pós-atendimento",
                    "Dicas de cuidados e lembretes de manutenção pelo WhatsApp.",
                  ],
                ].map(([title, desc]) => (
                  <li key={title} className="flex gap-3.5">
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blush-100 text-blush-700">
                      <CheckIcon className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-sm font-bold text-ink-900">{title}</p>
                      <p className="text-sm text-ink-500">{desc}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ========================== SERVIÇOS ========================== */}
      <section
        id="servicos"
        className="bg-cream-100/70 py-20 sm:py-28"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <Reveal className="mx-auto max-w-2xl text-center">
            <SectionEyebrow center>Serviços</SectionEyebrow>
            <h2 className="mt-3 font-serif text-3xl font-semibold leading-tight text-ink-900 sm:text-4xl">
              Tudo o que suas unhas precisam
            </h2>
            <p className="mt-4 text-ink-500">
              Escolha o procedimento ideal para você. Preços transparentes e
              horários flexíveis, de segunda a sábado.
            </p>
          </Reveal>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {svcRows.map((v, i) => (
              <Reveal key={v.id} delay={(i % 3) * 90}>
                <article className="group flex h-full flex-col overflow-hidden rounded-3xl border border-cream-200 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-blush-300/20">
                  <div className="relative h-52 overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={v.imageUrl}
                      alt={v.name}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                    <span className="absolute left-4 top-4 rounded-full bg-cream-50/95 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-blush-700">
                      {v.category}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col p-6">
                    <h3 className="font-serif text-xl font-semibold text-ink-900">
                      {v.name}
                    </h3>
                    <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-500">
                      {v.description}
                    </p>
                    <div className="mt-5 flex items-center justify-between border-t border-cream-200 pt-4">
                      <div className="flex items-center gap-1.5 text-sm text-ink-500">
                        <ClockIcon className="h-4 w-4 text-gold-500" />
                        {durationLabel(v.duration)}
                      </div>
                      <p className="font-serif text-xl font-semibold text-blush-700">
                        {brl(v.priceCents)}
                        {v.priceNote && (
                          <span className="ml-1 text-[11px] font-sans font-medium text-ink-400">
                            {v.priceNote}
                          </span>
                        )}
                      </p>
                    </div>
                    <BookButton
                      serviceId={v.id}
                      label="Agendar"
                      className="mt-4 w-full !py-3"
                    />
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* =========================== GALERIA =========================== */}
      <section id="galeria" className="py-20 sm:py-28">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <Reveal className="mx-auto max-w-2xl text-center">
            <SectionEyebrow center>Galeria</SectionEyebrow>
            <h2 className="mt-3 font-serif text-3xl font-semibold leading-tight text-ink-900 sm:text-4xl">
              Trabalhos que falam por si
            </h2>
            <p className="mt-4 text-ink-500">
              Uma seleção dos nossos atendimentos. Toque nas fotos para ver em
              detalhes.
            </p>
          </Reveal>
          <Reveal delay={120} className="mt-12">
            <Gallery
              items={galleryRows.map((g) => ({
                id: g.id,
                title: g.title,
                category: g.category,
                imageUrl: g.imageUrl,
              }))}
            />
          </Reveal>
        </div>
      </section>

      {/* ========================= DEPOIMENTOS ========================= */}
      <section
        id="depoimentos"
        className="relative overflow-hidden bg-ink-900 py-20 sm:py-28"
      >
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(50rem 30rem at 80% 0%, rgba(194,160,91,0.16), transparent 60%)",
          }}
        />
        <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
          <Reveal className="mx-auto max-w-2xl text-center">
            <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-gold-400">
              Depoimentos
            </p>
            <h2 className="mt-3 font-serif text-3xl font-semibold leading-tight text-cream-50 sm:text-4xl">
              Quem confia, recomenda
            </h2>
          </Reveal>

          <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {testiRows.map((t, i) => (
              <Reveal key={t.id} delay={(i % 3) * 90}>
                <figure className="flex h-full flex-col rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm">
                  <div className="flex items-center gap-1 text-gold-400">
                    {Array.from({ length: 5 }).map((_, j) => (
                      <StarIcon
                        key={j}
                        className={`h-4 w-4 ${
                          j < t.rating ? "" : "opacity-25"
                        }`}
                      />
                    ))}
                  </div>
                  <blockquote className="mt-4 flex-1 text-sm leading-relaxed text-cream-100/90">
                    “{t.text}”
                  </blockquote>
                  <figcaption className="mt-5 flex items-center gap-3 border-t border-white/10 pt-4">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-blush-500/20 font-serif text-sm font-semibold text-blush-300">
                      {t.name
                        .split(" ")
                        .slice(0, 2)
                        .map((p) => p[0])
                        .join("")}
                    </span>
                    <div>
                      <p className="text-sm font-bold text-cream-50">
                        {t.name}
                      </p>
                      {t.service && (
                        <p className="text-xs text-cream-200/60">
                          {t.service}
                        </p>
                      )}
                    </div>
                  </figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ======================== LOCALIZAÇÃO ======================== */}
      <section id="contato" className="py-20 sm:py-28">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <Reveal className="mx-auto max-w-2xl text-center">
            <SectionEyebrow center>Localização &amp; Contato</SectionEyebrow>
            <h2 className="mt-3 font-serif text-3xl font-semibold leading-tight text-ink-900 sm:text-4xl">
              Venha nos visitar
            </h2>
          </Reveal>

          <div className="mt-12 grid gap-8 lg:grid-cols-2">
            <Reveal>
              <div className="flex h-full flex-col gap-4">
                <div className="rounded-3xl border border-cream-200 bg-white p-6">
                  <h3 className="flex items-center gap-2.5 font-serif text-lg font-semibold text-ink-900">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-blush-100 text-blush-700">
                      <PinIcon className="h-4.5 w-4.5" />
                    </span>
                    Endereço
                  </h3>
                  <p className="mt-3 pl-[46px] text-sm leading-relaxed text-ink-500">
                    {s?.address}
                  </p>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s?.mapQuery ?? storeName)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 ml-[46px] inline-block text-sm font-bold text-blush-700 underline-offset-4 hover:underline"
                  >
                    Traçar rota no mapa →
                  </a>
                </div>

                <div className="rounded-3xl border border-cream-200 bg-white p-6">
                  <h3 className="flex items-center gap-2.5 font-serif text-lg font-semibold text-ink-900">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-blush-100 text-blush-700">
                      <ClockIcon className="h-4.5 w-4.5" />
                    </span>
                    Horários de funcionamento
                  </h3>
                  <ul className="mt-3 space-y-1.5 pl-[46px] text-sm">
                    {WEEKDAYS_FULL.map((day, i) => {
                      const open = workDayList.includes(i);
                      return (
                        <li
                          key={day}
                          className="flex items-center justify-between gap-4"
                        >
                          <span className="capitalize text-ink-500">{day}</span>
                          <span
                            className={`font-semibold ${
                              open ? "text-ink-900" : "text-ink-400/70"
                            }`}
                          >
                            {open
                              ? `${s?.openTime} – ${s?.closeTime}`
                              : "Fechado"}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-3xl border border-cream-200 bg-white p-6">
                    <h3 className="flex items-center gap-2.5 font-serif text-lg font-semibold text-ink-900">
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-blush-100 text-blush-700">
                        <PhoneIcon className="h-4 w-4" />
                      </span>
                      Contato
                    </h3>
                    <div className="mt-3 space-y-2 text-sm pl-[46px]">
                      <a
                        href={`tel:+${bookSettings.whatsapp}`}
                        className="block font-semibold text-ink-900 hover:text-blush-700"
                      >
                        {s?.phone}
                      </a>
                      <a
                        href={`https://instagram.com/${s?.instagram ?? ""}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block font-semibold text-ink-900 hover:text-blush-700"
                      >
                        @{s?.instagram}
                      </a>
                    </div>
                  </div>
                  <div className="flex flex-col justify-center rounded-3xl bg-blush-600 p-6 text-white">
                    <p className="font-serif text-lg font-semibold">
                      Prefere agilidade?
                    </p>
                    <a
                      href={waLink(bookSettings.whatsapp, genericBookingMessage())}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 inline-flex w-max items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-bold text-wa-600 transition hover:bg-cream-100"
                    >
                      <WhatsAppGlyph className="h-4 w-4" />
                      Chamar no WhatsApp
                    </a>
                  </div>
                </div>
              </div>
            </Reveal>

            <Reveal delay={120}>
              <div className="h-full min-h-[380px] overflow-hidden rounded-3xl border border-cream-200 shadow-sm">
                <iframe
                  title="Mapa — localização do espaço"
                  src={`https://www.google.com/maps?q=${encodeURIComponent(
                    s?.mapQuery ?? storeName
                  )}&output=embed`}
                  className="h-full w-full"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* =========================== CTA FINAL =========================== */}
      <section className="pb-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <Reveal>
            <div className="relative overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-blush-500 via-blush-600 to-blush-700 px-6 py-14 text-center sm:px-12">
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    "radial-gradient(30rem 20rem at 20% 0%, rgba(252,249,245,0.25), transparent 60%)",
                }}
              />
              <p className="font-script text-3xl text-cream-100">
                {tagline}
              </p>
              <h2 className="mx-auto mt-2 max-w-xl font-serif text-3xl font-semibold leading-tight text-white sm:text-4xl">
                Pronta para o seu momento de cuidado?
              </h2>
              <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <BookButton
                  label="Agendar pelo Site"
                  variant="light"
                  className="!px-8"
                />
                <a
                  href={waLink(bookSettings.whatsapp, genericBookingMessage())}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full border border-white/40 px-8 py-3.5 text-sm font-bold text-white transition hover:bg-white/10"
                >
                  <WhatsAppGlyph className="h-5 w-5" />
                  Agendar pelo WhatsApp
                </a>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ============================ FOOTER ============================ */}
      <footer className="border-t border-cream-200 bg-cream-100/60">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          <div>
            <p className="font-serif text-2xl font-semibold text-ink-900">
              {storeName.split(" ")[0]}{" "}
              <span className="font-script text-blush-600">
                {storeName.split(" ").slice(1).join(" ")}
              </span>
            </p>
            <p className="mt-2 text-sm text-ink-500">{tagline}.</p>
            <p className="mt-4 text-xs text-ink-400">
              Atendimento de {WEEKDAYS_FULL[workDayList[0] ?? 1]?.toLowerCase()} a{" "}
              {WEEKDAYS_FULL[workDayList[workDayList.length - 1] ?? 6]?.toLowerCase()},{" "}
              {s?.openTime} às {s?.closeTime}.
            </p>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-ink-400">
              Navegue
            </p>
            <ul className="mt-3 space-y-2 text-sm">
              {[
                ["#sobre", "Sobre mim"],
                ["#servicos", "Serviços"],
                ["#galeria", "Galeria"],
                ["#depoimentos", "Depoimentos"],
                ["#contato", "Localização"],
              ].map(([href, label]) => (
                <li key={href}>
                  <a
                    href={href}
                    className="text-ink-600 hover:text-blush-700"
                  >
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-ink-400">
              Contato
            </p>
            <ul className="mt-3 space-y-2 text-sm text-ink-600">
              <li>{s?.address}</li>
              <li>{s?.phone}</li>
              <li>
                <a
                  href={`https://instagram.com/${s?.instagram ?? ""}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-blush-700"
                >
                  Instagram: @{s?.instagram}
                </a>
              </li>
            </ul>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-ink-400">
              Agendamento
            </p>
            <p className="mt-3 text-sm text-ink-600">
              Reserve seu horário online ou fale direto com a gente.
            </p>
            <BookButton label="Agendar agora" className="mt-4 !px-5 !py-2.5 !text-xs" />
          </div>
        </div>
        <div className="border-t border-cream-200 py-5">
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-xs text-ink-400 sm:flex-row sm:px-6">
            <p>
              © {new Date().getFullYear()} {storeName}. Todos os direitos
              reservados.
            </p>
            <a href="/admin" className="hover:text-blush-700">
              Área administrativa
            </a>
          </div>
        </div>
      </footer>

      <BookingModal services={bookServices} settings={bookSettings} />
    </main>
  );
}

/* ---------------------- Ícones utilitários (SVG) ---------------------- */

function SectionEyebrow({
  children,
  center = false,
}: {
  children: React.ReactNode;
  center?: boolean;
}) {
  return (
    <p
      className={`inline-flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.3em] text-blush-600 ${
        center ? "justify-center" : ""
      }`}
    >
      <span className="h-px w-8 bg-gold-400" />
      {children}
      {center && <span className="h-px w-8 bg-gold-400" />}
    </p>
  );
}

function StarIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M12 2.5l2.95 5.98 6.6.96-4.78 4.65 1.13 6.58L12 17.57l-5.9 3.1 1.13-6.58L2.45 9.44l6.6-.96L12 2.5z" />
    </svg>
  );
}

function SparkleIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M12 2c.6 4.8 2.4 7.4 8 8-5.6.6-7.4 3.2-8 8-.6-4.8-2.4-7.4-8-8 5.6-.6 7.4-3.2 8-8z" />
    </svg>
  );
}

function CheckIcon({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      <path d="M5 13l4 4L19 7" />
    </svg>
  );
}

function ClockIcon({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      className={className}
      aria-hidden
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  );
}

function PinIcon({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      <path d="M12 21s7-5.1 7-11a7 7 0 1 0-14 0c0 5.9 7 11 7 11z" />
      <circle cx="12" cy="10" r="2.5" />
    </svg>
  );
}

function PhoneIcon({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      <path d="M5 4h4l2 5-2.5 1.5a12 12 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" />
    </svg>
  );
}

function WhatsAppGlyph({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="currentColor" className={className} aria-hidden>
      <path d="M16.004 3.2c-7.06 0-12.8 5.74-12.8 12.8 0 2.26.6 4.46 1.73 6.4L3.2 28.8l6.58-1.69a12.74 12.74 0 0 0 6.22 1.6h.01c7.06 0 12.79-5.74 12.79-12.8 0-3.42-1.33-6.63-3.75-9.05a12.72 12.72 0 0 0-9.05-3.66zm5.83 15.4c-.32-.16-1.89-.93-2.19-1.04-.29-.1-.5-.16-.72.16-.21.32-.82 1.04-1 1.25-.19.21-.37.24-.69.08-.32-.16-1.35-.5-2.57-1.59-.95-.85-1.6-1.9-1.78-2.22-.19-.32-.02-.49.14-.65.14-.14.32-.37.48-.56.16-.19.21-.32.32-.53.1-.21.05-.4-.03-.56-.08-.16-.72-1.73-.98-2.37-.26-.62-.52-.54-.72-.55h-.61c-.21 0-.56.08-.85.4-.29.32-1.12 1.09-1.12 2.66 0 1.57 1.14 3.09 1.3 3.3.16.21 2.25 3.44 5.45 4.82.76.33 1.36.53 1.82.67.77.25 1.46.21 2.01.13.61-.09 1.89-.77 2.16-1.52.27-.75.27-1.38.19-1.52-.08-.13-.29-.21-.61-.37z" />
    </svg>
  );
}

