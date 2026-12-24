import Link from "next/link";

export default function NotFound() {
  return (
    <main className="contenedor grid min-h-screen place-content-center justify-items-center gap-5 text-center">
      <h1 className="text-5xl text-oro">No encontramos esta página</h1>
      <p className="text-niebla">Puede que la pieza ya no esté a la venta o que el enlace esté mal.</p>
      <Link href="/tienda" className="boton boton-oro">Ver colecciones</Link>
    </main>
  );
}
