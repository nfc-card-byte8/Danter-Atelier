import { sql } from "drizzle-orm";
import {
  boolean,
  customType,
  date,
  index,
  integer,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

const bytea = customType<{ data: Buffer }>({ dataType: () => "bytea" });
const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export type Role = "customer" | "support" | "admin";

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  phone: text("phone"),
  passwordHash: text("password_hash").notNull(),
  role: text("role").$type<Role>().notNull().default("customer"),
  stripeCustomerId: text("stripe_customer_id").unique(),
  subscriptionId: text("subscription_id"),
  subscriptionStatus: text("subscription_status"),
  subscriptionEndsAt: timestamp("subscription_ends_at", { withTimezone: true }),
  subscriptionCancels: boolean("subscription_cancels").notNull().default(false),
  createdAt: createdAt(),
});

export const sessions = pgTable("sessions", {
  tokenHash: text("token_hash").primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});

export const passwordResets = pgTable("password_resets", {
  tokenHash: text("token_hash").primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});

/** Contadores para frenar abusos (inicio de sesión, formularios públicos). */
export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull(),
  resetsAt: timestamp("resets_at", { withTimezone: true }).notNull(),
});

export const collections = pgTable("collections", {
  slug: text("slug").primaryKey(),
  name: text("name").notNull(),
  /** Nombre corto para el menú. Sin él, la colección no sale en el menú. */
  menuLabel: text("menu_label"),
  position: integer("position").notNull().default(0),
});

export const products = pgTable(
  "products",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    ref: text("ref").notNull(),
    name: text("name").notNull(),
    description: text("description").notNull(),
    use: text("suggested_use"),
    collectionSlug: text("collection_slug").references(() => collections.slug, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    /** Céntimos con IVA. Sin precio, la pieza se muestra «a consultar» y no se puede comprar. */
    priceCents: integer("price_cents"),
    sizes: text("sizes").array().notNull().default(sql`'{}'`),
    /** Unidades disponibles. null = se confecciona por encargo, sin límite. */
    stock: integer("stock"),
    images: text("images").array().notNull().default(sql`'{}'`),
    published: boolean("published").notNull().default(true),
    featured: boolean("featured").notNull().default(false),
    position: integer("position").notNull().default(0),
    createdAt: createdAt(),
  },
  (t) => [index("products_collection_idx").on(t.collectionSlug)],
);

export const media = pgTable("media", {
  id: uuid("id").primaryKey().defaultRandom(),
  contentType: text("content_type").notNull(),
  data: bytea("data").notNull(),
  createdAt: createdAt(),
});

export const favorites = pgTable(
  "favorites",
  {
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    productId: uuid("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.userId, t.productId] })],
);

export type OrderStatus =
  | "pending"
  | "paid"
  | "preparing"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "refunded";

export const orders = pgTable(
  "orders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    number: serial("number").notNull(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    email: text("email").notNull(),
    status: text("status").$type<OrderStatus>().notNull().default("pending"),
    subtotalCents: integer("subtotal_cents").notNull(),
    shippingCents: integer("shipping_cents").notNull(),
    totalCents: integer("total_cents").notNull(),
    shippingName: text("shipping_name"),
    shippingPhone: text("shipping_phone"),
    shippingAddress: text("shipping_address"),
    tracking: text("tracking"),
    stripeSessionId: text("stripe_session_id").unique(),
    stripePaymentIntentId: text("stripe_payment_intent_id"),
    createdAt: createdAt(),
    paidAt: timestamp("paid_at", { withTimezone: true }),
  },
  (t) => [index("orders_user_idx").on(t.userId), index("orders_created_idx").on(t.createdAt)],
);

export const orderItems = pgTable(
  "order_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderId: uuid("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
    productId: uuid("product_id").references(() => products.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    ref: text("ref").notNull(),
    size: text("size"),
    image: text("image"),
    priceCents: integer("price_cents").notNull(),
    quantity: integer("quantity").notNull(),
    /** Si al comprar se descontaron unidades, para devolverlas si el pedido no sale adelante. */
    stockReserved: boolean("stock_reserved").notNull().default(false),
  },
  (t) => [index("order_items_order_idx").on(t.orderId)],
);

/** Horario semanal. weekday: 1 = lunes … 7 = domingo. Horas «HH:MM» de Málaga. */
export const availability = pgTable("availability", {
  id: uuid("id").primaryKey().defaultRandom(),
  weekday: integer("weekday").notNull(),
  startTime: text("start_time").notNull(),
  endTime: text("end_time").notNull(),
});

export const blockedDays = pgTable("blocked_days", {
  day: date("day", { mode: "string" }).primaryKey(),
  reason: text("reason"),
});

export type AppointmentStatus = "pending" | "confirmed" | "done" | "cancelled";

export const appointments = pgTable(
  "appointments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    productId: uuid("product_id").references(() => products.id, { onDelete: "set null" }),
    day: date("day", { mode: "string" }).notNull(),
    time: text("time").notNull(),
    status: text("status").$type<AppointmentStatus>().notNull().default("pending"),
    phone: text("phone").notNull(),
    notes: text("notes"),
    createdAt: createdAt(),
  },
  (t) => [
    // La base de datos impide dos citas activas a la misma hora.
    uniqueIndex("appointments_slot_idx").on(t.day, t.time).where(sql`${t.status} <> 'cancelled'`),
    index("appointments_user_idx").on(t.userId),
  ],
);

export type TicketStatus = "open" | "answered" | "closed";

export const tickets = pgTable(
  "tickets",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    number: serial("number").notNull(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    subject: text("subject").notNull(),
    status: text("status").$type<TicketStatus>().notNull().default("open"),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("tickets_user_idx").on(t.userId)],
);

export const ticketMessages = pgTable(
  "ticket_messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ticketId: uuid("ticket_id").notNull().references(() => tickets.id, { onDelete: "cascade" }),
    authorId: uuid("author_id").references(() => users.id, { onDelete: "set null" }),
    fromStaff: boolean("from_staff").notNull(),
    body: text("body").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("ticket_messages_ticket_idx").on(t.ticketId)],
);

export type PostKind = "catalogo" | "noticia" | "evento";

export const posts = pgTable("posts", {
  id: uuid("id").primaryKey().defaultRandom(),
  kind: text("kind").$type<PostKind>().notNull(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  image: text("image"),
  link: text("link"),
  eventDay: date("event_day", { mode: "string" }),
  createdAt: createdAt(),
});

export type ProposalKind = "colaboracion" | "patrocinio" | "donacion";

export const proposals = pgTable("proposals", {
  id: uuid("id").primaryKey().defaultRandom(),
  kind: text("kind").$type<ProposalKind>().notNull(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  phone: text("phone"),
  organization: text("organization"),
  message: text("message").notNull(),
  handled: boolean("handled").notNull().default(false),
  createdAt: createdAt(),
});

export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});
