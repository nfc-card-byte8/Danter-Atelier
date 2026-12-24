"use client";

import Image from "next/image";
import { useState } from "react";

const MAX_SIDE = 1800;

/** Reduce la foto en el navegador para que suba rápido y ocupe poco. */
async function shrink(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("canvas"))), "image/webp", 0.86),
  );
}

export function ImagePicker({ initial, max }: { initial: string[]; max: number }) {
  const [images, setImages] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function add(files: File[]) {
    setBusy(true);
    setError("");
    for (const file of files.slice(0, max - images.length)) {
      try {
        const res = await fetch("/api/media", { method: "POST", body: await shrink(file) });
        const result = await res.json();
        if (!res.ok) throw new Error(result.error);
        setImages((list) => [...list, result.url]);
      } catch (e) {
        const reason = e instanceof Error && e.message.endsWith(".") ? e.message : "Prueba con otra foto en JPG, PNG o WebP.";
        setError(`No se pudo subir «${file.name}». ${reason}`);
      }
    }
    setBusy(false);
  }

  const move = (i: number) =>
    setImages((list) => [list[i], ...list.filter((_, j) => j !== i)]);

  return (
    <fieldset>
      <legend className="mb-2">{max === 1 ? "Foto" : "Fotos"}</legend>
      <ul className="flex flex-wrap gap-4">
        {images.map((src, i) => (
          <li key={src} className="w-28 text-sm">
            <input type="hidden" name="images" value={src} />
            <div className="relative aspect-3/4 bg-noche">
              <Image src={src} alt={`Foto ${i + 1}`} fill sizes="112px" className="object-cover object-top" />
            </div>
            <button type="button" className="enlace min-h-8" onClick={() => setImages(images.filter((s) => s !== src))}>Quitar</button>
            {i > 0 ? (
              <button type="button" className="enlace block min-h-8" onClick={() => move(i)}>Poner primera</button>
            ) : (
              max > 1 && <span className="block text-niebla">Principal</span>
            )}
          </li>
        ))}
        {images.length < max && (
          <li>
            <label className="grid aspect-3/4 w-28 place-items-center border border-dashed p-2 text-center text-sm text-oro-claro hover:bg-oro/10 has-focus-visible:outline-2 has-focus-visible:outline-oro-claro">
              {busy ? "Subiendo…" : max === 1 ? "Subir foto" : "Subir fotos"}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple={max > 1}
                disabled={busy}
                className="sr-only"
                onChange={(e) => {
                  const files = [...(e.target.files ?? [])];
                  e.target.value = "";
                  void add(files);
                }}
              />
            </label>
          </li>
        )}
      </ul>
      {error && <p role="alert" className="mt-2 text-granate">{error}</p>}
    </fieldset>
  );
}
