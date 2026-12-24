"use client";

export default function ErrorPage({ retry }: { error: Error; retry: () => void }) {
  return (
    <main className="contenedor grid min-h-screen place-content-center justify-items-center gap-5 text-center">
      <h1 className="text-5xl text-oro">Algo ha fallado</h1>
      <p className="text-niebla">No hemos podido cargar esta página. Vuelve a intentarlo en un momento.</p>
      <button className="boton boton-oro" onClick={retry}>Reintentar</button>
    </main>
  );
}
