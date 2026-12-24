import Link from "next/link";
import { openBillingPortal, setSubscriptionCancelled } from "@/app/actions/shop";
import { ActionForm } from "@/components/action-form";
import { ConfirmButton } from "@/components/confirm-button";
import { Empty, PageTitle } from "@/components/ui";
import { isMember, requireUser } from "@/lib/auth";
import { formatDate, formatPrice } from "@/lib/format";
import { SUBSCRIPTION_CENTS } from "@/lib/settings-defaults";

export default async function Subscription() {
  const user = await requireUser("/cuenta/suscripcion");
  const until = user.subscriptionEndsAt ? formatDate(user.subscriptionEndsAt) : "";
  return (
    <>
      <PageTitle>Suscripción</PageTitle>
      {isMember(user) ? (
        <div className="panel grid justify-items-start gap-5">
          <p className="text-lg">
            {user.subscriptionCancels
              ? `Has cancelado la suscripción. Conservas el acceso hasta el ${until}.`
              : `Club Danter, ${formatPrice(SUBSCRIPTION_CENTS)} al mes. Se renueva el ${until}.`}
          </p>
          <Link href="/club" className="boton">Ir al Club</Link>
          <ActionForm action={openBillingPortal} submit="Cambiar tarjeta o ver recibos" pendingLabel="Abriendo…" buttonClass="boton boton-corto" />
          {user.subscriptionCancels ? (
            <form action={setSubscriptionCancelled}>
              <input type="hidden" name="cancel" value="0" />
              <button className="boton boton-corto">Mantener la suscripción</button>
            </form>
          ) : (
            <ConfirmButton action={setSubscriptionCancelled} fields={{ cancel: "1" }} label="Cancelar suscripción" question={`Tendrás acceso hasta el ${until}.`} confirm="Sí, cancelar" />
          )}
        </div>
      ) : (
        <Empty>
          <p>{user.subscriptionStatus === "past_due" ? "No hemos podido cobrar la última cuota. Actualiza tu tarjeta para recuperar el acceso." : "No tienes una suscripción activa."}</p>
          {user.subscriptionStatus === "past_due" ? (
            <ActionForm action={openBillingPortal} submit="Actualizar tarjeta" pendingLabel="Abriendo…" />
          ) : (
            <Link href="/club" className="boton boton-oro">Conocer el Club</Link>
          )}
        </Empty>
      )}
    </>
  );
}
