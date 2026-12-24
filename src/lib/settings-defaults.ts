export const defaultSettings = {
  whatsapp: "",
  instagram: "",
  facebook: "",
  tiktok: "",
  youtube: "",
  contactEmail: "",
  address: "",
  legalName: "",
  taxId: "",
  shippingCents: "0",
  freeShippingFromCents: "",
  shippingCountries: "ES,PT",
  slotMinutes: "60",
  bookingNoticeHours: "24",
  bookingDaysAhead: "60",
};
export type Settings = typeof defaultSettings;

export const socialNetworks = [
  ["instagram", "Instagram"],
  ["facebook", "Facebook"],
  ["tiktok", "TikTok"],
  ["youtube", "YouTube"],
] as const;

export const SUBSCRIPTION_CENTS = 499;
