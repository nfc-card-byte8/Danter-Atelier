export function AuthCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="contenedor max-w-md! pt-16">
      <h1 className="text-4xl text-oro">{title}</h1>
      <div className="panel mt-6 grid gap-6">{children}</div>
    </div>
  );
}
