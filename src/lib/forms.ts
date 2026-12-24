import { z } from "zod";

export type FormState = { error?: string; ok?: string };
export type FormAction = (state: FormState, data: FormData) => Promise<FormState>;

/** Valida el formulario y devuelve el primer error en un texto listo para mostrar. */
export function parseForm<T extends z.ZodType>(schema: T, data: FormData) {
  const raw: Record<string, unknown> = {};
  for (const [key, value] of data) if (typeof value === "string") raw[key] = value;
  const result = schema.safeParse(raw);
  return result.success
    ? { data: result.data as z.output<T>, error: null }
    : { data: null, error: result.error.issues[0].message };
}

export const field = {
  text: (label: string, max = 200) =>
    z
      .string({ error: `Rellena el campo «${label}».` })
      .trim()
      .min(1, `Rellena el campo «${label}».`)
      .max(max, `«${label}» admite ${max} caracteres como máximo.`),
  optional: (label: string, max = 200) =>
    z
      .string()
      .trim()
      .max(max, `«${label}» admite ${max} caracteres como máximo.`)
      .optional()
      .transform((v) => v || null),
  email: z
    .string({ error: "Escribe tu correo." })
    .trim()
    .toLowerCase()
    .max(200, "Ese correo es demasiado largo.")
    .pipe(z.email("Ese correo no parece válido. Revísalo.")),
  password: z
    .string({ error: "Escribe una contraseña." })
    .min(8, "La contraseña necesita al menos 8 caracteres.")
    .max(200, "La contraseña es demasiado larga."),
  phone: z
    .string({ error: "Escribe un teléfono." })
    .trim()
    .regex(/^\+?[\d\s().-]{6,20}$/, "Ese teléfono no parece válido. Revísalo."),
  id: z.uuid("No encontramos ese elemento."),
  day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Elige un día."),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Elige una hora."),
};
