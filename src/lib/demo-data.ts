// DATOS DEMOSTRATIVOS (solo para la maqueta de diseño). Se sustituyen por datos reales en las Etapas 4 a 6.
export type DemoProduct = {
  name: string;
  description: string;
  referenceCode: string;
  path: string;
  size: string;
  price: string;
  tone: number;
  available?: boolean;
  imageUrl?: string | null;
  quantity?: number | null;
};

export const demoCategories = [
  "Auto",
  "Camion",
  "Moto",
  "Cucina",
  "Viaggi",
  "Musica",
  "Gaming",
  "Decorazione",
];

export const demoProducts: DemoProduct[] = [
  {
    name: "BMW S1000RR — Garage Edition",
    description: "Targa decorativa ispirata alla BMW S1000RR, con un look sportivo pensato per dare carattere al tuo garage o alla tua collezione.",
    referenceCode: "PL-001",
    path: "Moto · BMW · S1000RR",
    size: "30 × 20 cm",
    price: "€ 42,00",
    tone: 0,
  },
  {
    name: "BMW S1000RR — Classic",
    description: "Una targa dal design classico dedicata alla BMW S1000RR, ideale per gli appassionati di moto e corse.",
    referenceCode: "PL-002",
    path: "Moto · BMW · S1000RR",
    size: "30 × 20 cm",
    price: "€ 38,00",
    tone: 1,
  },
  {
    name: "Rock Edition",
    description: "Targa decorativa a tema rock, perfetta per personalizzare uno studio musicale, una sala prove o il tuo angolo preferito.",
    referenceCode: "PL-003",
    path: "Musica · Rock",
    size: "40 × 30 cm",
    price: "€ 39,00",
    tone: 2,
  },
  {
    name: "PS5 Player One",
    description: "Un dettaglio decorativo dedicato al mondo PlayStation, per dare un tocco personale alla postazione gaming.",
    referenceCode: "PL-004",
    path: "Gaming · PlayStation · PS5",
    size: "30 × 20 cm",
    price: "€ 35,00",
    tone: 3,
  },
];

// ---- Panel de administración (DEMOSTRATIVO) ----
export type AdminState = "published" | "unavailable" | "draft";

export type AdminProduct = {
  /** Name shown first: the French one when written, otherwise the Italian base name. */
  name: string;
  /** Italian base name, when it differs from `name`. */
  italianName?: string;
  reference: string;
  imageUrl?: string | null;
  category: string;
  /** Paths of the second locations, if any. */
  extraCategories?: string[];
  price: number;
  size: string;
  qty: number | null;
  /** Times the product page was opened on the public site. */
  views?: number;
  state: AdminState;
};

export const adminProducts: AdminProduct[] = [
  {
    name: "BMW S1000RR — Garage Edition",
    reference: "PL-001",
    category: "Moto",
    price: 42,
    size: "30 × 20 cm",
    qty: 18,
    state: "published",
  },
  {
    name: "BMW S1000RR — Classic",
    reference: "PL-002",
    category: "Moto",
    price: 38,
    size: "30 × 20 cm",
    qty: 24,
    state: "published",
  },
  {
    name: "Rock Edition",
    reference: "PL-003",
    category: "Musica",
    price: 39,
    size: "40 × 30 cm",
    qty: 3,
    state: "published",
  },
  {
    name: "PS5 Player One",
    reference: "PL-004",
    category: "Gaming",
    price: 35,
    size: "30 × 20 cm",
    qty: 0,
    state: "unavailable",
  },
  {
    name: "Vintage Garage",
    reference: "PL-005",
    category: "Vintage",
    price: 36,
    size: "30 × 20 cm",
    qty: 11,
    state: "published",
  },
  {
    name: "Racing Style",
    reference: "PL-006",
    category: "Moto",
    price: 45,
    size: "40 × 30 cm",
    qty: null,
    state: "draft",
  },
];

export const adminSales = [
  { product: "BMW S1000RR — Garage Edition", qty: 2, unit: 42, date: "2026-09-30" },
  { product: "Rock Edition", qty: 1, unit: 39, date: "2026-09-29" },
  { product: "BMW S1000RR — Classic", qty: 1, unit: 38, date: "2026-09-28" },
  { product: "BMW S1000RR — Garage Edition", qty: 1, unit: 42, date: "2026-09-26" },
  { product: "Vintage Garage", qty: 2, unit: 36, date: "2026-09-24" },
];
