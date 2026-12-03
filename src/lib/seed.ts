/* Seed inicial: garante que as tabelas tenham dados mínimos.
   Executado de forma idempotente — só insere se estiver vazio. */

import { db } from "@/db";
import {
  settings,
  services,
  gallery,
  testimonials,
  admins,
} from "@/db/schema";
import { eq } from "drizzle-orm";
import { hashPassword } from "./auth";

const px = (id: number, w = 900) =>
  `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=${w}`;

export const SEED_SERVICE_IMAGE = px(38901355, 1600);
export const SEED_ABOUT_IMAGE = px(3997390, 1000);

const defaultSettings = {
  id: 1,
  storeName: "Santtoos Nails",
  tagline: "Beleza em cada detalhe",
  aboutTitle: "Uma experiência pensada para você",
  aboutText:
    "Há mais de 8 anos transformando o momento de cuidar das unhas em um ritual de bem-estar. No Santtoos Nails, cada atendimento é individual, com foco total em você, em um ambiente aconchegante e 100% higienizado. Trabalho com produtos de qualidade, técnica apurada e atenção aos menores detalhes — porque suas unhas são uma extensão da sua beleza.",
  whatsapp: "5511999990000",
  phone: "(11) 99999-0000",
  address: "Rua das Camélias, 128 · Sala 03 — Centro, São Paulo/SP",
  mapQuery: "Rua das Camélias 128, Centro, São Paulo SP",
  instagram: "santtoosnails",
  openTime: "08:00",
  closeTime: "18:00",
  workDays: "1,2,3,4,5,6",
  slotInterval: 30,
  bufferMinutes: 15,
  minAdvanceMinutes: 60,
};

const seedServices = [
  {
    name: "Manicure Completa",
    description:
      "Cuidado completo das mãos: formato, cutículas, esmaltação e hidratação.",
    duration: 60,
    priceCents: 4500,
    priceNote: "",
    imageUrl: px(41062013),
    category: "Mãos",
    order: 1,
  },
  {
    name: "Pedicure Completa",
    description:
      "Hidratação, esfoliação, cuidado das cutículas e esmaltação dos pés.",
    duration: 75,
    priceCents: 5500,
    priceNote: "",
    imageUrl: px(17056220),
    category: "Pés",
    order: 2,
  },
  {
    name: "Esmaltação em Gel",
    description:
      "Brilho intenso que dura semanas, sem descascar. Esmaltação em gel com secagem em cabine.",
    duration: 60,
    priceCents: 7000,
    priceNote: "",
    imageUrl: px(9099607),
    category: "Gel",
    order: 3,
  },
  {
    name: "Alongamento em Gel",
    description:
      "Unhas longas, naturais e resistentes. Modelagem completa com gel, na forma e tamanho ideais para você.",
    duration: 150,
    priceCents: 22000,
    priceNote: "",
    imageUrl: px(3997384),
    category: "Alongamento",
    order: 4,
  },
  {
    name: "Banho de Gel",
    description:
      "Reforço e proteção da unha natural com acabamento perfeito, ideal para fortalecer unhas fracas.",
    duration: 45,
    priceCents: 5000,
    priceNote: "",
    imageUrl: px(3736313),
    category: "Gel",
    order: 5,
  },
  {
    name: "Manutenção de Alongamento",
    description:
      "Retoque da base, reposição do gel e novo esmalte para suas unhas continuarem impecáveis.",
    duration: 90,
    priceCents: 11000,
    priceNote: "",
    imageUrl: px(30294768, 900).replace(".jpeg", ".png"),
    category: "Alongamento",
    order: 6,
  },
  {
    name: "Nail Art",
    description:
      "Decorações exclusivas: francesas, foil, strass, micro-pintura e desenhos autorais.",
    duration: 30,
    priceCents: 1500,
    priceNote: "por unha",
    imageUrl: px(35491156),
    category: "Nail Art",
    order: 7,
  },
];

const seedGallery = [
  { title: "Nude clássico", category: "Clássicas", imageUrl: px(6941115, 800), order: 1 },
  { title: "Nude com detalhes dourados", category: "Clássicas", imageUrl: px(41062014, 800), order: 2 },
  { title: "Minimalista", category: "Clássicas", imageUrl: px(8092949, 800), order: 3 },
  { title: "Gel com glitter", category: "Gel & Brilho", imageUrl: px(17280274, 800), order: 4 },
  { title: "Vermelho intenso", category: "Gel & Brilho", imageUrl: px(3997392, 800), order: 5 },
  { title: "Coleção de tons nude", category: "Gel & Brilho", imageUrl: px(39873701, 800), order: 6 },
  { title: "Alongamento stiletto", category: "Alongamento", imageUrl: px(3997384, 800), order: 7 },
  { title: "Alongamento com brilho", category: "Alongamento", imageUrl: px(41062012, 800), order: 8 },
  { title: "Francesa moderna", category: "Nail Art", imageUrl: px(35491156, 800), order: 9 },
  { title: "Efeito marmorizado", category: "Nail Art", imageUrl: px(18112338, 800), order: 10 },
  { title: "Toque dourado", category: "Nail Art", imageUrl: px(3997391, 800), order: 11 },
  { title: "Pés impecáveis", category: "Pés", imageUrl: px(4963837, 800), order: 12 },
  { title: "Pedicure em vermelho", category: "Pés", imageUrl: px(6663599, 800), order: 13 },
];

const seedTestimonials = [
  {
    name: "Mariana Lopes",
    service: "Alongamento em Gel",
    text: "Melhor alongamento que já fiz! As unhas ficaram naturais, resistentes e super bem acabadas. O ambiente é lindo e ela é extremamente atenciosa.",
    rating: 5,
  },
  {
    name: "Camila Ferreira",
    service: "Esmaltação em Gel",
    text: "Faço gel com ela há um ano e nunca descascou. Agendamento online super prático e atendimento sempre pontual. Virei cliente fiel!",
    rating: 5,
  },
  {
    name: "Juliana Andrade",
    service: "Nail Art",
    text: "A nail art ficou ainda mais bonita que a referência que levei. Criatividade e capricho em cada detalhe. Recomendo de olhos fechados.",
    rating: 5,
  },
  {
    name: "Patrícia Ramos",
    service: "Pedicure Completa",
    text: "Cuidado impecável, higiene de primeira e produtos de qualidade. Me sinto renovada depois de cada atendimento. Preço justo também!",
    rating: 5,
  },
  {
    name: "Renata Souza",
    service: "Manicure Completa",
    text: "Ambiente aconchegante e atendimento carinhoso. Ela explica tudo sobre cuidados com as unhas. Saio de lá me sentindo especial.",
    rating: 5,
  },
  {
    name: "Beatriz Campos",
    service: "Banho de Gel",
    text: "Minhas unhas estavam fracas e o banho de gel transformou. Acompanhamento no WhatsApp super atencioso. Experiência nota dez!",
    rating: 4,
  },
];

export async function ensureSeeded(): Promise<void> {
  if (!process.env.DATABASE_URL) return;

  try {
    // Configurações
    const sRows = await db.select({ id: settings.id }).from(settings).limit(1);
    if (sRows.length === 0) {
      await db.insert(settings).values(defaultSettings);
    }

    // Administrador padrão
    const aRows = await db.select({ id: admins.id }).from(admins).limit(1);
    if (aRows.length === 0) {
      await db.insert(admins).values({
        name: "Administradora",
        email: "admin@santtoosnails.com.br",
        passwordHash: hashPassword("santtoos123"),
      });
    }

    // Serviços
    const svcRows = await db.select({ id: services.id }).from(services).limit(1);
    if (svcRows.length === 0) {
      await db
        .insert(services)
        .values(seedServices.map((s) => ({ ...s, active: true })));
    }

    // Galeria
    const gRows = await db.select({ id: gallery.id }).from(gallery).limit(1);
    if (gRows.length === 0) {
      await db.insert(gallery).values(seedGallery);
    }

    // Depoimentos
    const tRows = await db
      .select({ id: testimonials.id })
      .from(testimonials)
      .limit(1);
    if (tRows.length === 0) {
      await db
        .insert(testimonials)
        .values(seedTestimonials.map((t) => ({ ...t, active: true })));
    }
  } catch (err) {
    console.error("[seed] falha ao aplicar seed inicial:", err);
  }
}

