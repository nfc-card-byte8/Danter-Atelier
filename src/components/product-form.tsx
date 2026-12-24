import { saveProduct } from "@/app/actions/admin";
import type { collections, products } from "@/db/schema";
import { priceInput } from "@/lib/format";
import { ActionForm } from "./action-form";
import { ImagePicker } from "./image-picker";
import { Field } from "./ui";

export function ProductForm({ product: p, options }: { product?: typeof products.$inferSelect; options: (typeof collections.$inferSelect)[] }) {
  return (
    <ActionForm action={saveProduct} submit={p ? "Guardar producto" : "Crear producto"} pendingLabel="Guardando…" className="panel grid gap-6">
      <input type="hidden" name="id" value={p?.id ?? ""} />
      <ImagePicker initial={p?.images ?? []} max={12} />
      <div className="grid gap-6 sm:grid-cols-[2fr_1fr]">
        <Field label="Nombre"><input name="name" required maxLength={150} defaultValue={p?.name} className="entrada" /></Field>
        <Field label="Referencia"><input name="ref" required maxLength={40} defaultValue={p?.ref} placeholder="DA-11" className="entrada" /></Field>
      </div>
      <Field label="Descripción"><textarea name="description" required maxLength={4000} defaultValue={p?.description} className="entrada min-h-36" /></Field>
      <div className="grid gap-6 sm:grid-cols-2">
        <Field label="Precio en euros, con IVA" hint="Vacío: «Precio a consultar» y no se puede comprar.">
          <input name="price" inputMode="decimal" defaultValue={priceInput(p?.priceCents ?? null)} className="entrada" />
        </Field>
        <Field label="Unidades disponibles" hint="Vacío: se confecciona por encargo, sin límite.">
          <input name="stock" type="number" min={0} step={1} defaultValue={p?.stock ?? ""} className="entrada" />
        </Field>
        <Field label="Tallas" hint="Separadas por comas. Vacío si no tiene tallas.">
          <input name="sizes" defaultValue={p ? p.sizes.join(", ") : "S, M, L, XL"} className="entrada" />
        </Field>
        <Field label="Colección">
          <select name="collectionSlug" defaultValue={p?.collectionSlug ?? ""} className="entrada">
            <option value="">Sin colección</option>
            {options.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
          </select>
        </Field>
        <Field label="Uso sugerido (opcional)"><input name="use" maxLength={200} defaultValue={p?.use ?? ""} className="entrada" /></Field>
        <Field label="Orden en la tienda" hint="Los números bajos salen antes."><input name="position" type="number" step={1} defaultValue={p?.position ?? 100} className="entrada" /></Field>
      </div>
      <div className="flex flex-wrap gap-x-8 gap-y-3">
        <Check name="published" label="Visible en la tienda" on={p?.published ?? true} />
        <Check name="featured" label="Destacada en la portada" on={p?.featured ?? false} />
      </div>
    </ActionForm>
  );
}

function Check({ name, label, on }: { name: string; label: string; on: boolean }) {
  return (
    <label className="flex min-h-11 items-center gap-3">
      <input type="checkbox" name={name} defaultChecked={on} className="size-5 accent-oro" />
      {label}
    </label>
  );
}
