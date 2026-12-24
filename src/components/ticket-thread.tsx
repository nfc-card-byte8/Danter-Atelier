import type { ticketMessages } from "@/db/schema";
import { formatDateTime } from "@/lib/format";

export function TicketThread({ messages, viewer }: { messages: (typeof ticketMessages.$inferSelect)[]; viewer: "staff" | "customer" }) {
  return (
    <ol className="grid gap-4">
      {messages.map((m) => {
        const mine = m.fromStaff === (viewer === "staff");
        return (
          <li key={m.id} className={`max-w-xl p-4 ${mine ? "ml-auto bg-noche-3" : "mr-auto bg-noche-2"}`}>
            <p className="text-sm text-niebla">
              {m.fromStaff ? "Danter Atelier" : viewer === "staff" ? "Cliente" : "Tú"}, {formatDateTime(m.createdAt)}
            </p>
            <p className="mt-1 break-words whitespace-pre-line">{m.body}</p>
          </li>
        );
      })}
    </ol>
  );
}
