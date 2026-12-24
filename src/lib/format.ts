import type {
  AppointmentStatus,
  OrderStatus,
  PostKind,
  ProposalKind,
  Role,
  TicketStatus,
} from "@/db/schema";

const euros = new Intl.NumberFormat("es-ES", {
  style: "currency",
  currency: "EUR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
  useGrouping: "always",
});
const eurosCents = new Intl.NumberFormat("es-ES", {
  style: "currency",
  currency: "EUR",
  useGrouping: "always",
});

export const formatPrice = (cents: number) =>
  (cents % 100 === 0 ? euros : eurosCents).format(cents / 100);

/** «1.850», «1850,50» o «1850.5» → céntimos. Devuelve null si no es un importe válido. */
export function parsePrice(input: string): number | null {
  let text = input.replace(/[€\s]/g, "");
  if (text.includes(",")) text = text.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(text)) text = text.replace(/\./g, "");
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(text)) return null;
  return Math.round(Number(text) * 100);
}

export const priceInput = (cents: number | null) =>
  cents === null ? "" : (cents / 100).toFixed(cents % 100 === 0 ? 0 : 2).replace(".", ",");

const dateTime = new Intl.DateTimeFormat("es-ES", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Europe/Madrid",
});
const dateOnly = new Intl.DateTimeFormat("es-ES", { dateStyle: "long", timeZone: "Europe/Madrid" });
const dayLong = new Intl.DateTimeFormat("es-ES", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});

export const formatDateTime = (d: Date) => dateTime.format(d);
export const formatDate = (d: Date) => dateOnly.format(d);
/** «2026-12-24» → «jueves, 24 de diciembre» */
export const formatDay = (day: string) => dayLong.format(new Date(`${day}T00:00:00Z`));

export function slugify(text: string) {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export const orderStatusLabel: Record<OrderStatus, string> = {
  pending: "Pendiente de pago",
  paid: "Pagado",
  preparing: "En confección",
  shipped: "Enviado",
  delivered: "Entregado",
  cancelled: "Cancelado",
  refunded: "Reembolsado",
};

export const appointmentStatusLabel: Record<AppointmentStatus, string> = {
  pending: "Por confirmar",
  confirmed: "Confirmada",
  done: "Realizada",
  cancelled: "Cancelada",
};

export const ticketStatusLabel: Record<TicketStatus, string> = {
  open: "Abierta",
  answered: "Respondida",
  closed: "Cerrada",
};

export const postKindLabel: Record<PostKind, string> = {
  catalogo: "Catálogo",
  noticia: "Noticia",
  evento: "Evento",
};

export const proposalKindLabel: Record<ProposalKind, string> = {
  colaboracion: "Colaboración",
  patrocinio: "Patrocinio",
  donacion: "Donación",
};

export const roleLabel: Record<Role, string> = {
  customer: "Cliente",
  support: "Soporte",
  admin: "Administrador",
};
