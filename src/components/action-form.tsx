"use client";

import { startTransition, useActionState, useEffect, useRef } from "react";
import type { FormAction } from "@/lib/forms";

/**
 * Formulario con estado: muestra el error o la confirmación y conserva lo
 * escrito cuando hay un error (React lo borraría al usar solo `action`).
 */
export function ActionForm({
  action,
  submit,
  pendingLabel = "Un momento…",
  children,
  className = "grid gap-5",
  buttonClass = "boton boton-oro",
  resetOnOk = false,
}: {
  action: FormAction;
  submit: string;
  pendingLabel?: string;
  children?: React.ReactNode;
  className?: string;
  buttonClass?: string;
  resetOnOk?: boolean;
}) {
  const [state, dispatch, pending] = useActionState(action, {});
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (resetOnOk && state.ok) ref.current?.reset();
  }, [state, resetOnOk]);

  return (
    <form
      ref={ref}
      action={dispatch}
      className={className}
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        startTransition(() => dispatch(data));
      }}
    >
      {children}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <button className={buttonClass} disabled={pending}>
          {pending ? pendingLabel : submit}
        </button>
        <p role="status" className={`min-w-0 break-words ${state.error ? "text-granate" : "text-verde"}`}>
          {!pending && (state.error ?? state.ok)}
        </p>
      </div>
    </form>
  );
}
