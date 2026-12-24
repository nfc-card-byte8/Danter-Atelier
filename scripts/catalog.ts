import type { availability, blockedDays, collections, products } from "../src/db/schema";
import { slugify } from "../src/lib/format";

/** Contenido del «Catálogo Oficial · Temporada 2026». Después se edita desde el panel. */
export const catalogCollections: (typeof collections.$inferInsert)[] = [
  { slug: "alta-costura", name: "Alta Costura & Escenario", menuLabel: "Alta Costura", position: 1 },
  { slug: "sastreria", name: "Sastrería Mediterránea & Día", menuLabel: "Sastrería", position: 2 },
  { slug: "active", name: "Atelier Active", menuLabel: "Active", position: 3 },
  { slug: "navidad-2026", name: "Edición Navidad 2026", position: 4 },
];

type Piece = [
  ref: string,
  name: string,
  collection: string,
  use: string,
  priceCents: number | null,
  featured: boolean,
  description: string,
];

// El catálogo no trae precios: solo los tienen las tres piezas que aparecen en la maqueta.
const pieces: Piece[] = [
  ["DA-01", "Mono Celeste Barroco", "alta-costura", "Galas temáticas, editoriales", 185000, true,
    "Mono entallado en azul celeste con bordados orgánicos en relieve dorado a lo largo del torso y la pernera, cremallera frontal y remates dorados en puños y bajos. Estilismo completado con zapatillas de terciopelo celeste y monograma «D» dorado."],
  ["DA-02", "Blazer-Capa Noche de Zafiro", "alta-costura", "Alfombra roja, eventos nocturnos", 245000, true,
    "Chaqueta estructurada de lentejuelas azul noche y negro con caída tipo capa desde los hombros. Combinada con camisa blanca abierta, pantalón blanco de corte sastre y calzado negro de vestir."],
  ["DA-03", "Torera Caleidoscopio", "alta-costura", "Espectáculos, fin de año", null, false,
    "Chaqueta corta tipo torera en lentejuela multicolor sobre camisa blanca de botonadura negra en contraste y pantalón negro de pinza con botines de charol."],
  ["DA-04", "Enterizo Granate Imperial", "alta-costura", "Galas navideñas, escenario", null, false,
    "Enterizo de cuello halter en lentejuela burdeos de pierna acampanada y mangas largas en malla translúcida tono piel. Diseñado para galas festivas y apariciones escénicas."],
  ["DA-05", "Traje-Capa Oro Veneciano", "navidad-2026", "Campañas, escaparate de autor", null, false,
    "Conjunto integral de lentejuela dorada con mangas en malla ilusión, capa fluida de gran caída en tejido satinado dorado y botas de plataforma a juego."],
  ["DA-06", "Top Cobre Festivo", "navidad-2026", "Cenas y celebraciones de noche", null, false,
    "Cuerpo sin mangas íntegramente bordado en lentejuela tono cobre brillante, combinado con pantalón blanco de pinza de talle medio y botines en piel marfil."],
  ["DA-07", "Conjunto Brisa de Atelier", "sastreria", "Eventos de día, recepciones", 85000, true,
    "Camisa azul pizarra con cuello y puños dobles en contraste blanco, acompañada de pantalón blanco de corte limpio y mocasines oscuros de ante."],
  ["DA-08", "Look Costa & Noche", "sastreria", "Cenas, encuentros creativos", null, false,
    "Camisa azul petróleo entallada con cuello y puños blancos, cinturón de piel negro, pantalón vaquero oscuro y botines negros de piel."],
  ["DA-09", "Dúo Impulso", "active", "Entrenamiento, línea cápsula", null, false,
    "Dos propuestas deportivas de corte anatómico: variante crema con paneles naranja (camiseta de tirantes y short) y variante negra con vivos blancos y malla ajustada."],
  ["DA-10", "Conjunto Fucsia Disciplina", "active", "Cápsula urbana de movimiento", null, false,
    "Camiseta de tirantes de sisa amplia y short deportivo en fucsia intenso con franjas laterales negras y bajo de rejilla, combinado con zapatillas negras."],
];

export const catalogProducts: (typeof products.$inferInsert)[] = pieces.map(
  ([ref, name, collectionSlug, use, priceCents, featured, description], i) => ({
    ref,
    name,
    slug: slugify(name),
    collectionSlug,
    use,
    priceCents,
    featured,
    description,
    sizes: ["S", "M", "L", "XL"],
    images: [`/catalogo/${ref.toLowerCase()}.jpg`],
    position: i + 1,
  }),
);

/** Horario de citas de partida: de lunes a viernes, mañana y tarde. */
export const catalogHours: (typeof availability.$inferInsert)[] = [1, 2, 3, 4, 5].flatMap((weekday) => [
  { weekday, startTime: "10:00", endTime: "14:00" },
  { weekday, startTime: "16:00", endTime: "19:00" },
]);

/** Festivos cercanos en los que no se ofrecen citas. */
export const catalogClosedDays: (typeof blockedDays.$inferInsert)[] = [
  { day: "2026-12-25", reason: "Navidad" },
  { day: "2027-01-01", reason: "Año Nuevo" },
  { day: "2027-01-06", reason: "Reyes" },
];

/** Contacto y redes facilitados por el atelier. Se cambian en Ajustes. */
export const catalogSettings = [
  { key: "whatsapp", value: "+34 634 08 18 74" },
  { key: "instagram", value: "https://www.instagram.com/atelierdanter/" },
  { key: "facebook", value: "https://www.facebook.com/danter.atelier.3/" },
];
