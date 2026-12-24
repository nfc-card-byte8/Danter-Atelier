export function Field({
  label,
  hint,
  children,
  className = "",
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={`campo ${className}`}>
      <span>{label}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  );
}

const tones = {
  good: "text-verde border-verde/50",
  wait: "text-oro-claro border-oro/60",
  off: "text-niebla border-niebla/40",
  bad: "text-granate border-granate/50",
};
const statusTone: Record<string, keyof typeof tones> = {
  pending: "wait", paid: "good", preparing: "wait", shipped: "good", delivered: "good", cancelled: "off",
  refunded: "off", confirmed: "good", done: "off", open: "wait", answered: "good", closed: "off",
};

export function Status({ status, label }: { status: string; label: string }) {
  return (
    <span className={`inline-block border px-2 py-0.5 text-sm whitespace-nowrap ${tones[statusTone[status] ?? "off"]}`}>
      {label}
    </span>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="panel grid justify-items-start gap-4 text-niebla">{children}</div>;
}

export function Notice({ children, tone = "good" }: { children: React.ReactNode; tone?: keyof typeof tones }) {
  return <div role="status" className={`border px-4 py-3 ${tones[tone]}`}>{children}</div>;
}

export function PageTitle({ children, aside }: { children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 border-b pb-4">
      <h1 className="text-4xl text-oro">{children}</h1>
      {aside}
    </div>
  );
}
