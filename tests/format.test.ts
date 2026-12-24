import { describe, expect, it } from "vitest";
import { formatPrice, parsePrice, priceInput, slugify } from "../src/lib/format";

describe("precios", () => {
  it("entiende las formas habituales de escribir un importe", () => {
    expect(parsePrice("1.850")).toBe(185000);
    expect(parsePrice("1.850,50 €")).toBe(185050);
    expect(parsePrice("1850.5")).toBe(185050);
    expect(parsePrice("89,90")).toBe(8990);
    expect(parsePrice("0")).toBe(0);
  });
  it("rechaza lo que no es un importe", () => {
    for (const bad of ["", "gratis", "-5", "1,234", "1e5"]) expect(parsePrice(bad)).toBeNull();
  });
  it("lo que se muestra en el formulario se vuelve a leer igual", () => {
    for (const cents of [185000, 499, 100050]) expect(parsePrice(priceInput(cents))).toBe(cents);
  });
  it("muestra euros a la española", () => {
    expect(formatPrice(185000).replace(/\s/g, " ")).toBe("1.850 €");
    expect(formatPrice(499).replace(/\s/g, " ")).toBe("4,99 €");
  });
});

it("crea direcciones sin tildes ni símbolos", () => {
  expect(slugify("Dúo Impulso & Año")).toBe("duo-impulso-ano");
});
