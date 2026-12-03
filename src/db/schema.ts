import {
  pgTable,
  text,
  integer,
  serial,
  boolean,
  timestamp,
  index,
} from "drizzle-orm/pg-core";

/* ------------------------------------------------------------------ */
/* Configurações gerais do estabelecimento (linha única, id = 1)       */
/* ------------------------------------------------------------------ */
export const settings = pgTable("settings", {
  id: integer().primaryKey().default(1),
  storeName: text().notNull().default("Santtoos Nails"),
  tagline: text().notNull().default("Beleza em cada detalhe"),
  aboutTitle: text().notNull().default(""),
  aboutText: text("about_text").notNull().default(""),
  whatsapp: text().notNull().default(""), // somente dígitos, com DDI: 5511999990000
  phone: text().notNull().default(""),
  address: text().notNull().default(""),
  mapQuery: text().notNull().default(""),
  instagram: text().notNull().default(""),
  openTime: text().notNull().default("08:00"), // HH:MM
  closeTime: text().notNull().default("18:00"), // HH:MM
  workDays: text().notNull().default("1,2,3,4,5,6"), // 0=domingo .. 6=sábado
  slotInterval: integer().notNull().default(30), // intervalo entre horários (min)
  bufferMinutes: integer().notNull().default(15), // tempo de preparação entre atendimentos
  minAdvanceMinutes: integer().notNull().default(60), // antecedência mínima p/ agendar hoje
  updatedAt: timestamp().notNull().defaultNow(),
});

/* ------------------------------------------------------------------ */
/* Serviços                                                            */
/* ------------------------------------------------------------------ */
export const services = pgTable("services", {
  id: serial().primaryKey(),
  name: text().notNull(),
  description: text().notNull().default(""),
  duration: integer().notNull().default(45), // minutos
  priceCents: integer().notNull().default(0), // preço em centavos
  priceNote: text().notNull().default(""), // ex.: "por unha", "a partir de"
  imageUrl: text().notNull().default(""),
  category: text().notNull().default("Mãos"),
  active: boolean().notNull().default(true),
  order: integer().notNull().default(0),
  createdAt: timestamp().notNull().defaultNow(),
});

/* ------------------------------------------------------------------ */
/* Clientes                                                            */
/* ------------------------------------------------------------------ */
export const clients = pgTable(
  "clients",
  {
    id: serial().primaryKey(),
    name: text().notNull(),
    phone: text().notNull(),
    notes: text().notNull().default(""),
    createdAt: timestamp().notNull().defaultNow(),
  },
  (t) => [index("clients_phone_idx").on(t.phone)]
);

/* ------------------------------------------------------------------ */
/* Agendamentos                                                        */
/* ------------------------------------------------------------------ */
export const appointments = pgTable(
  "appointments",
  {
    id: serial().primaryKey(),
    clientId: integer().references(() => clients.id),
    name: text().notNull(),
    phone: text().notNull(),
    serviceId: integer().references(() => services.id),
    date: text().notNull(), // YYYY-MM-DD
    startTime: text().notNull(), // HH:MM
    endTime: text().notNull(), // HH:MM
    status: text().notNull().default("confirmado"), // pendente | confirmado | concluido | cancelado
    source: text().notNull().default("site"), // site | whatsapp | manual
    notes: text().notNull().default(""),
    createdAt: timestamp().notNull().defaultNow(),
  },
  (t) => [index("appointments_date_idx").on(t.date)]
);

/* ------------------------------------------------------------------ */
/* Bloqueios de agenda (folgas, feriados, compromissos)                */
/* ------------------------------------------------------------------ */
export const timeBlocks = pgTable(
  "time_blocks",
  {
    id: serial().primaryKey(),
    date: text().notNull(), // YYYY-MM-DD
    startTime: text().notNull(), // HH:MM
    endTime: text().notNull(), // HH:MM
    reason: text().notNull().default(""),
    createdAt: timestamp().notNull().defaultNow(),
  },
  (t) => [index("time_blocks_date_idx").on(t.date)]
);

/* ------------------------------------------------------------------ */
/* Galeria                                                             */
/* ------------------------------------------------------------------ */
export const gallery = pgTable("gallery", {
  id: serial().primaryKey(),
  title: text().notNull().default(""),
  imageUrl: text().notNull(),
  category: text().notNull().default("Geral"),
  order: integer().notNull().default(0),
  createdAt: timestamp().notNull().defaultNow(),
});

/* ------------------------------------------------------------------ */
/* Depoimentos                                                         */
/* ------------------------------------------------------------------ */
export const testimonials = pgTable("testimonials", {
  id: serial().primaryKey(),
  name: text().notNull(),
  service: text().notNull().default(""),
  text: text().notNull(),
  rating: integer().notNull().default(5),
  active: boolean().notNull().default(true),
  createdAt: timestamp().notNull().defaultNow(),
});

/* ------------------------------------------------------------------ */
/* Administração                                                       */
/* ------------------------------------------------------------------ */
export const admins = pgTable("admins", {
  id: serial().primaryKey(),
  name: text().notNull(),
  email: text().notNull().unique(),
  passwordHash: text().notNull(),
  createdAt: timestamp().notNull().defaultNow(),
});

export const sessions = pgTable("sessions", {
  token: text().primaryKey(),
  adminId: integer().notNull().references(() => admins.id),
  expiresAt: timestamp().notNull(),
  createdAt: timestamp().notNull().defaultNow(),
});

/* ------------------------------------------------------------------ */
/* Tipos                                                              */
/* ------------------------------------------------------------------ */
export type SettingsRow = typeof settings.$inferSelect;
export type ServiceRow = typeof services.$inferSelect;
export type ClientRow = typeof clients.$inferSelect;
export type AppointmentRow = typeof appointments.$inferSelect;
export type TimeBlockRow = typeof timeBlocks.$inferSelect;
export type GalleryRow = typeof gallery.$inferSelect;
export type TestimonialRow = typeof testimonials.$inferSelect;

