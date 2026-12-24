import "server-only";

export const emailEnabled = () => Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);

type Email = { to: string; subject: string; text: string };

/**
 * Envía correos con Resend. Un fallo se registra pero no interrumpe la acción
 * que lo provoca: el pedido o la cita ya están guardados.
 */
export async function sendEmails(emails: Email[]): Promise<boolean> {
  if (!emailEnabled() || emails.length === 0) return false;
  let ok = true;
  for (let i = 0; i < emails.length; i += 100) {
    try {
      const res = await fetch("https://api.resend.com/emails/batch", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(
          emails.slice(i, i + 100).map((e) => ({ from: process.env.EMAIL_FROM, ...e })),
        ),
      });
      if (!res.ok) throw new Error(`Resend respondió ${res.status}: ${await res.text()}`);
    } catch (error) {
      console.error("No se pudo enviar el correo", error);
      ok = false;
    }
  }
  return ok;
}
