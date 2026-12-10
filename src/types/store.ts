export type PerfumeConcentration =
  | "Extrait de Parfum"
  | "Eau de Parfum"
  | "Eau de Toilette"
  | "Pure Oil";

export type PerfumeGender = "men" | "women" | "unisex";

export type PerfumeSeason = "summer" | "winter" | "all";
export type PerfumeTimeOfDay = "day" | "night" | "both";
export type ScentFamily =
  | "oud"
  | "tobacco"
  | "fresh"
  | "floral"
  | "amber"
  | "woody";

export type OrderStatus =
  | "new"
  | "preparing"
  | "shipped"
  | "completed"
  | "cancelled";

export const CONCENTRATION_OPTIONS: {
  value: PerfumeConcentration;
  label: string;
}[] = [
  { value: "Extrait de Parfum", label: "Extrait de Parfum (إكستريت دو بارفيوم)" },
  { value: "Eau de Parfum", label: "Eau de Parfum (أو دو بارفيوم)" },
  { value: "Eau de Toilette", label: "Eau de Toilette (أو دو تواليت)" },
  { value: "Pure Oil", label: "Pure Oil / مسك وعود" },
];

export const GENDER_LABELS: Record<PerfumeGender, string> = {
  men: "رجالي",
  women: "نسائي",
  unisex: "للجنسين",
};

export const SEASON_LABELS: Record<PerfumeSeason, string> = {
  summer: "صيفي",
  winter: "شتوي",
  all: "طوال العام",
};

export const TIME_OF_DAY_LABELS: Record<PerfumeTimeOfDay, string> = {
  day: "نهاري",
  night: "مسائي",
  both: "نهاري ومسائي",
};

export const SCENT_FAMILY_LABELS: Record<ScentFamily, string> = {
  oud: "عود وشرقيات",
  tobacco: "تبغ وتوابل دافئة",
  fresh: "منعش وبحري",
  floral: "زهري ناعم",
  amber: "عنبر وفانيليا",
  woody: "أخشاب ومسك",
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  new: "جديد",
  preparing: "قيد التجهيز",
  shipped: "تم الشحن",
  completed: "مكتمل",
  cancelled: "ملغي",
};

export interface FragranceNotes {
  top: string[];
  heart: string[];
  base: string[];
}

export interface PerfumePerformance {
  longevity: number;
  sillage: number;
  season: PerfumeSeason;
  timeOfDay: PerfumeTimeOfDay;
  scentFamily: ScentFamily;
}

export interface ProductVariant {
  id: string;
  sizeLabel: string;
  price: number;
  compareAtPrice?: number;
  stock: number;
}

export interface PerfumeProduct {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  categoryId: string;
  concentration: PerfumeConcentration;
  gender: PerfumeGender;
  notes: FragranceNotes;
  performance?: PerfumePerformance;
  variants: ProductVariant[];
  mainImage: string;
  gallery: string[];
  featured: boolean;
  published: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  name: string;
  description: string;
  order: number;
  visible: boolean;
  createdAt: string;
}

export interface Coupon {
  id: string;
  code: string;
  type: "percent" | "fixed";
  value: number;
  minOrderAmount: number;
  expiresAt?: string;
  active: boolean;
  usageCount: number;
  createdAt: string;
}

export interface ProductReview {
  id: string;
  productId: string;
  customerName: string;
  rating: number;
  comment: string;
  approved: boolean;
  createdAt: string;
}

export interface NewsletterSubscriber {
  id: string;
  email: string;
  createdAt: string;
}

export interface CartItem {
  productId: string;
  variantId: string;
  productName: string;
  sizeLabel: string;
  unitPrice: number;
  quantity: number;
  image: string;
}

export interface OrderCustomer {
  fullName: string;
  phone: string;
  governorate: string;
  address: string;
  notes?: string;
}

export interface OrderGiftWrap {
  enabled: boolean;
  fee: number;
  message?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  customer: OrderCustomer;
  items: CartItem[];
  subtotal: number;
  discountAmount?: number;
  couponCode?: string;
  giftWrap?: OrderGiftWrap;
  shippingFee: number;
  total: number;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
}

export interface StoryHighlight {
  title: string;
  description: string;
}

export interface StoreConfig {
  storeName: string;
  tagline: string;
  logoLetter: string;
  logoImage: string;
  accentColor: string;
  announcementActive: boolean;
  announcementText: string;
  heroTitle: string;
  heroSubtitle: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  heroImage: string;
  storyTitle: string;
  storyParagraph1: string;
  storyParagraph2: string;
  storyHighlights: StoryHighlight[];
  footerDescription: string;
  whatsappNumber: string;
  phoneNumber?: string;
  instagramUrl: string;
  tiktokUrl: string;
  copyrightText: string;
  defaultTheme: "dark" | "light";
  currency: string;
  flatShippingRate: number;
  freeShippingThreshold: number;
  giftWrapFee: number;
}

export interface StoreSnapshot {
  version: number;
  exportedAt?: string;
  config: StoreConfig;
  categories: Category[];
  products: PerfumeProduct[];
  orders: Order[];
  coupons: Coupon[];
  reviews: ProductReview[];
  subscribers?: NewsletterSubscriber[];
}
