import { getDb } from "@/db";
import { media } from "@/db/schema";
import { getUser } from "@/lib/auth";

const MAX_BYTES = 4 * 1024 * 1024;

function imageType(bytes: Buffer) {
  if (bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return "image/jpeg";
  if (bytes.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex"))) return "image/png";
  if (bytes.toString("latin1", 0, 4) === "RIFF" && bytes.toString("latin1", 8, 12) === "WEBP")
    return "image/webp";
  return null;
}

/** Sube una foto (ya reducida en el navegador). Solo administrador. */
export async function POST(request: Request) {
  const user = await getUser();
  if (user?.role !== "admin") return Response.json({ error: "No autorizado." }, { status: 403 });
  const data = Buffer.from(await request.arrayBuffer());
  if (data.length > MAX_BYTES)
    return Response.json({ error: "La foto pesa demasiado (máximo 4 MB)." }, { status: 413 });
  const contentType = imageType(data);
  if (!contentType)
    return Response.json({ error: "Sube una foto en JPG, PNG o WebP." }, { status: 415 });
  const [row] = await getDb().insert(media).values({ data, contentType }).returning({ id: media.id });
  return Response.json({ url: `/media/${row.id}` });
}
