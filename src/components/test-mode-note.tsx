import { stripeTestMode } from "@/lib/stripe";

export function TestModeNote() {
  if (!stripeTestMode()) return null;
  return (
    <p className="border border-oro/60 px-3 py-2 text-sm text-oro-claro">
      Pagos en modo de prueba: no se cobra nada. Usa la tarjeta 4242 4242 4242 4242, una fecha futura y cualquier CVC.
    </p>
  );
}
