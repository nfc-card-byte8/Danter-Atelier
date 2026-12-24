"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";

/** Botón que pide confirmación en el sitio antes de enviar una acción que no se puede deshacer. */
export function ConfirmButton({
  action,
  fields,
  label,
  question,
  confirm,
}: {
  action: (data: FormData) => Promise<void>;
  fields: Record<string, string>;
  label: string;
  question: string;
  confirm: string;
}) {
  const [asking, setAsking] = useState(false);
  if (!asking)
    return (
      <button type="button" className="boton boton-corto boton-peligro justify-self-start" onClick={() => setAsking(true)}>
        {label}
      </button>
    );
  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      {Object.entries(fields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <span className="text-sm">{question}</span>
      <Submit label={confirm} />
      <button type="button" className="boton boton-corto" onClick={() => setAsking(false)}>
        Volver
      </button>
    </form>
  );
}

function Submit({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button className="boton boton-corto boton-peligro" disabled={pending} autoFocus>
      {pending ? "Un momento…" : label}
    </button>
  );
}
