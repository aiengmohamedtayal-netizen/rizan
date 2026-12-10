import type {
  CartItem,
  Category,
  Coupon,
  NewsletterSubscriber,
  Order,
  OrderCustomer,
  OrderStatus,
  PerfumePerformance,
  PerfumeProduct,
  ProductReview,
  StoreConfig,
  StoreSnapshot,
} from "@/types/store";
import { isSupabaseConfigured } from "@/lib/supabase";
import { verifyOrderPhone } from "@/lib/egypt";
import {
  dbApproveReview,
  dbDeleteCategory,
  dbDeleteCoupon,
  dbDeleteOrder,
  dbDeleteProduct,
  dbDeleteReview,
  dbInsertReview,
  dbInsertSubscriber,
  dbPlaceOrderRpc,
  dbTrackOrderRpc,
  dbUpdateOrderStatus,
  dbUpsertCategory,
  dbUpsertConfig,
  dbUpsertCoupon,
  dbUpsertProduct,
  dbValidateCouponRpc,
  fetchStoreSnapshotFromDb,
} from "@/services/supabaseDb";

const STORAGE_KEY = "perfume_store_snapshot_v1";
const CART_STORAGE_KEY = "perfume_store_cart_v1";
const WISHLIST_STORAGE_KEY = "perfume_store_wishlist_v1";
const BLUE_DIAMOND_SYNC_KEY = "perfume_store_added_blue_diamond_v1";
const SEA_BREEZE_SYNC_KEY = "perfume_store_added_sea_breeze_v1";
const MINI_DIAMOND_SYNC_KEY = "perfume_store_added_mini_diamond_v1";
const TOBACCO_DUO_SYNC_KEY = "perfume_store_added_tobacco_duo_v1";
const HERO_IMAGE_SYNC_KEY = "perfume_store_added_hero_v1";
const BRAND_REFRESH_SYNC_KEY = "perfume_store_rizan_palette_v1";
const PERFORMANCE_SYNC_KEY = "perfume_store_added_performance_v1";

const DEFAULT_PERFORMANCE_BY_ID: Record<string, PerfumePerformance> = {
  prod_blue_diamond_ibraq: {
    longevity: 5,
    sillage: 4,
    season: "all",
    timeOfDay: "both",
    scentFamily: "amber",
  },
  prod_sea_breeze_ibraq: {
    longevity: 4,
    sillage: 4,
    season: "summer",
    timeOfDay: "day",
    scentFamily: "fresh",
  },
  prod_mini_diamond_ibraq: {
    longevity: 4,
    sillage: 4,
    season: "all",
    timeOfDay: "both",
    scentFamily: "oud",
  },
  prod_arabian_tobacco_ibraq: {
    longevity: 5,
    sillage: 5,
    season: "winter",
    timeOfDay: "night",
    scentFamily: "tobacco",
  },
  prod_dominican_tobacco_ibraq: {
    longevity: 5,
    sillage: 5,
    season: "winter",
    timeOfDay: "night",
    scentFamily: "tobacco",
  },
};

const BOXES_CATEGORY: Category = {
  id: "cat_boxes",
  name: "بوكسات ومجموعات عطرية",
  description: "بوكسات عطرية فاخرة مثالية للاقتناء والإهداء",
  order: 1,
  visible: true,
  createdAt: "2026-12-10T15:20:00.000Z",
};

const BLUE_DIAMOND_PRODUCT: PerfumeProduct = {
  id: "prod_blue_diamond_ibraq",
  name: "بوكس بلو دايموند من ابراق",
  subtitle: "مجموعة فاخرة من 3 عطور — إصدار بلو دايموند",
  description:
    "بوكس بلو دايموند المميز من إبراق (إبراهيم القرشي) يضم 3 زجاجات عطرية بتصميم الماس الأنيق، مثالي للاقتناء اليومي أو كهدية فاخرة.",
  categoryId: "cat_boxes",
  concentration: "Eau de Parfum",
  gender: "unisex",
  notes: {
    top: ["برغموت", "حمضيات منعشة", "نوتات أروماتيك"],
    heart: ["أزهار بيضاء", "عنبر", "توابل ناعمة"],
    base: ["أخشاب فاخرة", "مسك", "فانيليا دافئة"],
  },
  performance: DEFAULT_PERFORMANCE_BY_ID.prod_blue_diamond_ibraq,
  variants: [
    {
      id: "var_blue_diamond_box",
      sizeLabel: "بوكس كامل (3 عطور)",
      price: 2600,
      stock: 15,
    },
  ],
  mainImage: "/images/products/blue-diamond-box-ibraq.jpg",
  gallery: [],
  featured: true,
  published: true,
  createdAt: "2026-12-10T15:20:00.000Z",
  updatedAt: "2026-12-10T15:20:00.000Z",
};

const IBRAQ_PERFUMES_CATEGORY: Category = {
  id: "cat_ibraq_perfumes",
  name: "عطور ابراق",
  description: "إصدارات إبراق الفاخرة بروائح منعشة وثبات يدوم طويلاً",
  order: 2,
  visible: true,
  createdAt: "2026-12-10T15:46:00.000Z",
};

const SEA_BREEZE_PRODUCT: PerfumeProduct = {
  id: "prod_sea_breeze_ibraq",
  name: "عطر سي بريز من ابراق (Sea Breeze)",
  subtitle: "نسيم بحري منعش — إصدار إبراق المميز",
  description:
    "عطر سي بريز من إبراق (IBRAQ) بتوليفة منعشة مستوحاة من نسيم البحر وأشعة الشمس، يجمع بين الانتعاش الصيفي والأناقة اليومية بثبات عالٍ.",
  categoryId: "cat_ibraq_perfumes",
  concentration: "Eau de Parfum",
  gender: "unisex",
  notes: {
    top: ["نسيم البحر", "برغموت", "حمضيات منعشة"],
    heart: ["لافندر", "زهور بيضاء", "نوتات مائية"],
    base: ["مسك أبيض", "أخشاب الأرز", "عنبر ناعم"],
  },
  performance: DEFAULT_PERFORMANCE_BY_ID.prod_sea_breeze_ibraq,
  variants: [
    {
      id: "var_sea_breeze_100ml",
      sizeLabel: "100ml",
      price: 1400,
      stock: 20,
    },
  ],
  mainImage: "/images/products/sea-breeze-ibraq.jpg",
  gallery: [],
  featured: true,
  published: true,
  createdAt: "2026-12-10T15:46:00.000Z",
  updatedAt: "2026-12-10T15:46:00.000Z",
};

const MINI_DIAMOND_PRODUCT: PerfumeProduct = {
  id: "prod_mini_diamond_ibraq",
  name: "بوكس الميني دايموند من ابراق",
  subtitle: "مجموعة ميني فاخرة — إصدارات دايموند من إبراق",
  description:
    "بوكس الميني دايموند المميز من إبراق (IBRAQ) يضم تشكيلة من العطور المصغرة بتصميم الألماس الفاخر لتجربة روائح متعددة طوال اليوم أو كهدية أنيقة.",
  categoryId: "cat_boxes",
  concentration: "Eau de Parfum",
  gender: "unisex",
  notes: {
    top: ["برغموت", "زعفران", "فواكه منعشة"],
    heart: ["ورد", "عنبر", "ياسمين"],
    base: ["عود", "مسك", "خشب الصندل"],
  },
  performance: DEFAULT_PERFORMANCE_BY_ID.prod_mini_diamond_ibraq,
  variants: [
    {
      id: "var_mini_diamond_box",
      sizeLabel: "بوكس ميني دايموند كامل",
      price: 1650,
      stock: 18,
    },
  ],
  mainImage: "/images/products/mini-diamond-box-ibraq.jpg",
  gallery: [],
  featured: true,
  published: true,
  createdAt: "2026-12-10T15:52:00.000Z",
  updatedAt: "2026-12-10T15:52:00.000Z",
};

const ARABIAN_TOBACCO_PRODUCT: PerfumeProduct = {
  id: "prod_arabian_tobacco_ibraq",
  name: "عطر اريبيان توباكو من ابراق",
  subtitle: "تركيز إكستريت دو بارفيوم — طابع شرقي دافئ بالتبغ والعود",
  description:
    "عطر اريبيان توباكو (Arabian Tobacco) من إبراق بتركيز Extrait de Parfum وحجم عملي 20ml، يجمع بين دفء أوراق التبغ العربية والعنبر والتوابل الفاخرة بثبات يدوم طويلاً.",
  categoryId: "cat_ibraq_perfumes",
  concentration: "Extrait de Parfum",
  gender: "unisex",
  notes: {
    top: ["هيل", "زعفران", "قرفة"],
    heart: ["تبغ عربي", "عنبر", "ورد دمشقي"],
    base: ["عود", "فانيليا", "خشب الصندل"],
  },
  performance: DEFAULT_PERFORMANCE_BY_ID.prod_arabian_tobacco_ibraq,
  variants: [
    {
      id: "var_arabian_tobacco_20ml",
      sizeLabel: "20ml",
      price: 450,
      stock: 25,
    },
  ],
  mainImage: "/images/products/arabian-tobacco-ibraq.jpg",
  gallery: [],
  featured: true,
  published: true,
  createdAt: "2026-12-10T15:55:00.000Z",
  updatedAt: "2026-12-10T15:55:00.000Z",
};

const DOMINICAN_TOBACCO_PRODUCT: PerfumeProduct = {
  id: "prod_dominican_tobacco_ibraq",
  name: "عطر دومينيكان توباكو من ابراق",
  subtitle: "تركيز إكستريت دو بارفيوم — فخامة التبغ الدومينيكاني الداكن",
  description:
    "عطر دومينيكان توباكو (Dominican Tobacco) من إبراق بتركيز Extrait de Parfum وحجم 20ml، توليفة عميقة غنية بأوراق التبغ الدومينيكاني والكاكاو والأخشاب الدافئة.",
  categoryId: "cat_ibraq_perfumes",
  concentration: "Extrait de Parfum",
  gender: "unisex",
  notes: {
    top: ["فلفل أسود", "برغموت", "توابل دافئة"],
    heart: ["تبغ دومينيكاني", "كاكاو", "تونكا"],
    base: ["أخشاب داكنة", "باتشولي", "مسك"],
  },
  performance: DEFAULT_PERFORMANCE_BY_ID.prod_dominican_tobacco_ibraq,
  variants: [
    {
      id: "var_dominican_tobacco_20ml",
      sizeLabel: "20ml",
      price: 450,
      stock: 25,
    },
  ],
  mainImage: "/images/products/dominican-tobacco-ibraq.jpg",
  gallery: [],
  featured: true,
  published: true,
  createdAt: "2026-12-10T15:55:00.000Z",
  updatedAt: "2026-12-10T15:55:00.000Z",
};

export const DEFAULT_STORE_CONFIG: StoreConfig = {
  storeName: "ريزان",
  tagline: "لكل عطر قصة",
  logoLetter: "ر",
  logoImage: "/images/rizan-arch-logo.png",
  accentColor: "#145242",
  announcementActive: true,
  announcementText: "شحن مجاني للطلبات فوق الحد المحدد — تصفح أحدث الإصدارات العطرية",
  heroTitle: "عطور فاخرة تُصاغ بهدوء وتُحفر في الذاكرة",
  heroSubtitle:
    "دار عطور عربية معاصرة تجمع بين نقاء الزيوت العطرية وأصالة العود والعنبر والمسك في توليفات متوازنة تدوم طويلاً.",
  heroPrimaryCta: "تصفح المتجر",
  heroSecondaryCta: "قصة الدار",
  heroImage: "/images/rizan-hero.webp",
  storyTitle: "حرفية صناعة العطر",
  storyParagraph1:
    "نؤمن بأن العطر ليس مجرد رائحة، بل توقيع شخصي يعكس ذوقك وحضورك في كل لحظة. نعتني بأدق تفاصيل التوليف والتعتيق لضمان ثبات وفوحان راقٍ.",
  storyParagraph2:
    "نختار كل مكوّن بعناية فائقة لنقدم لك تجربة عطرية استثنائية تليق بذوقك الرفيع في كل مناسبة.",
  storyHighlights: [
    {
      title: "زيوت عطرية نقية",
      description: "توليفات مختارة بعناية بأعلى درجات النقاء والثبات.",
    },
    {
      title: "تغليف فاخر للإهداء",
      description: "زجاجات أنيقة وتقديم يليق بالمناسبات الخاصة.",
    },
    {
      title: "توصيل سريع وآمن",
      description: "شحن موثوق لجميع المحافظات مع متابعة مستمرة للطلب.",
    },
  ],
  footerDescription:
    "دار ريزان للعطور الفاخرة — توليفات عربية وعالمية مختارة بعناية لتمنحك حضوراً لا يُنسى.",
  whatsappNumber: "",
  phoneNumber: "",
  instagramUrl: "",
  tiktokUrl: "",
  copyrightText: "جميع الحقوق محفوظة لمتجر ريزان للعطور",
  defaultTheme: "light",
  currency: "ج.م",
  flatShippingRate: 60,
  freeShippingThreshold: 1500,
  giftWrapFee: 50,
};

export function createInitialSnapshot(): StoreSnapshot {
  return {
    version: 1,
    config: { ...DEFAULT_STORE_CONFIG },
    categories: [BOXES_CATEGORY, IBRAQ_PERFUMES_CATEGORY],
    products: [
      ARABIAN_TOBACCO_PRODUCT,
      DOMINICAN_TOBACCO_PRODUCT,
      MINI_DIAMOND_PRODUCT,
      SEA_BREEZE_PRODUCT,
      BLUE_DIAMOND_PRODUCT,
    ],
    orders: [],
    coupons: [],
    reviews: [],
  };
}

export function createEmptySnapshot(): StoreSnapshot {
  return {
    version: 1,
    config: { ...DEFAULT_STORE_CONFIG },
    categories: [],
    products: [],
    orders: [],
    coupons: [],
    reviews: [],
  };
}

function generateId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export type CouponValidationResult =
  | { valid: true; coupon: Coupon; discountAmount: number }
  | { valid: false; error: string };

type Listener = () => void;

class StoreRepository {
  private listeners = new Set<Listener>();

  constructor() {
    if (typeof window !== "undefined") {
      window.addEventListener("storage", (event) => {
        if (
          event.key === STORAGE_KEY ||
          event.key === CART_STORAGE_KEY ||
          event.key === WISHLIST_STORAGE_KEY
        ) {
          this.notify();
        }
      });
    }
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify(): void {
    this.listeners.forEach((fn) => fn());
  }

  private normalizeSnapshot(parsed: Partial<StoreSnapshot>): StoreSnapshot {
    return {
      version: 1,
      config: {
        ...DEFAULT_STORE_CONFIG,
        ...(parsed.config ?? {}),
        storyHighlights:
          Array.isArray(parsed.config?.storyHighlights) &&
          parsed.config.storyHighlights.length > 0
            ? parsed.config.storyHighlights
            : DEFAULT_STORE_CONFIG.storyHighlights,
      },
      categories: Array.isArray(parsed.categories) ? parsed.categories : [],
      products: Array.isArray(parsed.products) ? parsed.products : [],
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      coupons: Array.isArray(parsed.coupons) ? parsed.coupons : [],
      reviews: Array.isArray(parsed.reviews) ? parsed.reviews : [],
      subscribers: Array.isArray(parsed.subscribers) ? parsed.subscribers : [],
    };
  }

  getSnapshotSync(): StoreSnapshot {
    if (typeof window === "undefined") return createInitialSnapshot();
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        if (isSupabaseConfigured) {
          return { ...createEmptySnapshot(), version: 2 };
        }
        const initial = createInitialSnapshot();
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
        window.localStorage.setItem(BLUE_DIAMOND_SYNC_KEY, "1");
        window.localStorage.setItem(SEA_BREEZE_SYNC_KEY, "1");
        window.localStorage.setItem(MINI_DIAMOND_SYNC_KEY, "1");
        window.localStorage.setItem(TOBACCO_DUO_SYNC_KEY, "1");
        window.localStorage.setItem(HERO_IMAGE_SYNC_KEY, "1");
        window.localStorage.setItem(BRAND_REFRESH_SYNC_KEY, "1");
        window.localStorage.setItem(PERFORMANCE_SYNC_KEY, "1");
        return initial;
      }
      const parsed = JSON.parse(raw) as Partial<StoreSnapshot>;
      const categories = Array.isArray(parsed.categories) ? [...parsed.categories] : [];
      let products = Array.isArray(parsed.products) ? [...parsed.products] : [];
      let needsSave = false;

      // Legacy local-only seed migrations (skipped when Supabase is configured)
      if (!isSupabaseConfigured && parsed.version !== 2) {
        if (!window.localStorage.getItem(BLUE_DIAMOND_SYNC_KEY)) {
          if (!categories.some((c) => c.id === BOXES_CATEGORY.id)) {
            categories.push(BOXES_CATEGORY);
          }
          if (!products.some((p) => p.id === BLUE_DIAMOND_PRODUCT.id)) {
            products.unshift(BLUE_DIAMOND_PRODUCT);
          }
          window.localStorage.setItem(BLUE_DIAMOND_SYNC_KEY, "1");
          needsSave = true;
        }

        if (!window.localStorage.getItem(SEA_BREEZE_SYNC_KEY)) {
          if (!categories.some((c) => c.id === IBRAQ_PERFUMES_CATEGORY.id)) {
            categories.push(IBRAQ_PERFUMES_CATEGORY);
          }
          if (!products.some((p) => p.id === SEA_BREEZE_PRODUCT.id)) {
            products.unshift(SEA_BREEZE_PRODUCT);
          }
          window.localStorage.setItem(SEA_BREEZE_SYNC_KEY, "1");
          needsSave = true;
        }

        if (!window.localStorage.getItem(MINI_DIAMOND_SYNC_KEY)) {
          if (!categories.some((c) => c.id === BOXES_CATEGORY.id)) {
            categories.push(BOXES_CATEGORY);
          }
          if (!products.some((p) => p.id === MINI_DIAMOND_PRODUCT.id)) {
            products.unshift(MINI_DIAMOND_PRODUCT);
          }
          window.localStorage.setItem(MINI_DIAMOND_SYNC_KEY, "1");
          needsSave = true;
        }

        if (!window.localStorage.getItem(TOBACCO_DUO_SYNC_KEY)) {
          if (!categories.some((c) => c.id === IBRAQ_PERFUMES_CATEGORY.id)) {
            categories.push(IBRAQ_PERFUMES_CATEGORY);
          }
          if (!products.some((p) => p.id === DOMINICAN_TOBACCO_PRODUCT.id)) {
            products.unshift(DOMINICAN_TOBACCO_PRODUCT);
          }
          if (!products.some((p) => p.id === ARABIAN_TOBACCO_PRODUCT.id)) {
            products.unshift(ARABIAN_TOBACCO_PRODUCT);
          }
          window.localStorage.setItem(TOBACCO_DUO_SYNC_KEY, "1");
          needsSave = true;
        }

        if (!window.localStorage.getItem(PERFORMANCE_SYNC_KEY)) {
          products = products.map((p) => {
            if (!p.performance && DEFAULT_PERFORMANCE_BY_ID[p.id]) {
              needsSave = true;
              return { ...p, performance: DEFAULT_PERFORMANCE_BY_ID[p.id] };
            }
            return p;
          });
          window.localStorage.setItem(PERFORMANCE_SYNC_KEY, "1");
        }
      }

      const mergedConfig: StoreConfig = {
        ...DEFAULT_STORE_CONFIG,
        ...(parsed.config ?? {}),
        storyHighlights:
          Array.isArray(parsed.config?.storyHighlights) &&
          parsed.config.storyHighlights.length > 0
            ? parsed.config.storyHighlights
            : DEFAULT_STORE_CONFIG.storyHighlights,
      };
      if (mergedConfig.tagline === "حكاية فخامة في كل نفحة") {
        mergedConfig.tagline = DEFAULT_STORE_CONFIG.tagline;
        needsSave = true;
      }
      if (mergedConfig.storyParagraph2.includes("لوحة التحكم")) {
        mergedConfig.storyParagraph2 = DEFAULT_STORE_CONFIG.storyParagraph2;
        needsSave = true;
      }
      if (mergedConfig.footerDescription.includes("لوحة التحكم")) {
        mergedConfig.footerDescription = DEFAULT_STORE_CONFIG.footerDescription;
        needsSave = true;
      }
      if (mergedConfig.heroImage === "/images/rizan-hero.jpeg") {
        mergedConfig.heroImage = "/images/rizan-hero.webp";
        needsSave = true;
      }
      if (!window.localStorage.getItem(BRAND_REFRESH_SYNC_KEY)) {
        if (
          !mergedConfig.logoImage ||
          mergedConfig.logoImage === "/images/rizan-logo.jpeg"
        ) {
          mergedConfig.logoImage = DEFAULT_STORE_CONFIG.logoImage;
          needsSave = true;
        }
        if (
          mergedConfig.accentColor === "#0f4c3a" ||
          mergedConfig.accentColor === "#5876b8"
        ) {
          mergedConfig.accentColor = DEFAULT_STORE_CONFIG.accentColor;
          needsSave = true;
        }
        if (mergedConfig.defaultTheme === "dark") {
          mergedConfig.defaultTheme = "light";
          needsSave = true;
        }
        window.localStorage.removeItem("perfume_store_theme_override");
        window.localStorage.setItem(BRAND_REFRESH_SYNC_KEY, "1");
      }
      // Scrub any legacy client-stored secrets from localStorage snapshots
      const legacy = mergedConfig as unknown as Record<string, unknown>;
      for (const secretKey of [
        "aiApiKey",
        "adminPin",
        "supabaseAnonKey",
        "supabaseUrl",
        "supabaseTable",
        "supabaseAutoSync",
        "aiProvider",
        "aiBaseUrl",
        "aiModel",
      ]) {
        if (secretKey in legacy) {
          delete legacy[secretKey];
          needsSave = true;
        }
      }

      const snap: StoreSnapshot = {
        version: parsed.version === 2 ? 2 : 1,
        config: mergedConfig,
        categories,
        products,
        orders: Array.isArray(parsed.orders) ? parsed.orders : [],
        coupons: Array.isArray(parsed.coupons) ? parsed.coupons : [],
        reviews: Array.isArray(parsed.reviews) ? parsed.reviews : [],
        subscribers: Array.isArray(parsed.subscribers) ? parsed.subscribers : [],
      };

      if (needsSave) {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snap));
      }
      return snap;
    } catch {
      return createInitialSnapshot();
    }
  }

  private saveSnapshot(snapshot: StoreSnapshot): void {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
    this.notify();
  }

  async getSnapshot(): Promise<StoreSnapshot> {
    if (isSupabaseConfigured) {
      await this.refreshFromDatabase();
    }
    return this.getSnapshotSync();
  }

  // ---- Normalized Database Sync (Supabase) ----
  async refreshFromDatabase(): Promise<boolean> {
    if (!isSupabaseConfigured) return false;
    const remote = await fetchStoreSnapshotFromDb(DEFAULT_STORE_CONFIG);
    this.saveSnapshot(remote);
    return true;
  }

  // ---- Config ----
  async updateConfig(patch: Partial<StoreConfig>): Promise<StoreConfig> {
    const snap = this.getSnapshotSync();
    const updated: StoreConfig = { ...snap.config, ...patch };
    if (isSupabaseConfigured) {
      await dbUpsertConfig(updated);
    }
    this.saveSnapshot({ ...snap, config: updated });
    return updated;
  }

  // ---- Categories ----
  async createCategory(
    input: Omit<Category, "id" | "createdAt">
  ): Promise<Category> {
    const snap = this.getSnapshotSync();
    const category: Category = {
      ...input,
      id: generateId("cat"),
      createdAt: new Date().toISOString(),
    };
    if (isSupabaseConfigured) {
      await dbUpsertCategory(category);
    }
    this.saveSnapshot({
      ...snap,
      categories: [...snap.categories, category],
    });
    return category;
  }

  async updateCategory(
    id: string,
    patch: Partial<Omit<Category, "id" | "createdAt">>
  ): Promise<Category | null> {
    const snap = this.getSnapshotSync();
    let updatedItem: Category | null = null;
    const categories = snap.categories.map((cat) => {
      if (cat.id !== id) return cat;
      updatedItem = { ...cat, ...patch };
      return updatedItem;
    });
    if (!updatedItem) return null;
    if (isSupabaseConfigured) {
      await dbUpsertCategory(updatedItem);
    }
    this.saveSnapshot({ ...snap, categories });
    return updatedItem;
  }

  async deleteCategory(id: string): Promise<void> {
    const snap = this.getSnapshotSync();
    if (isSupabaseConfigured) {
      await dbDeleteCategory(id);
    }
    const categories = snap.categories.filter((c) => c.id !== id);
    const products = snap.products.map((p) =>
      p.categoryId === id ? { ...p, categoryId: "" } : p
    );
    this.saveSnapshot({ ...snap, categories, products });
  }

  // ---- Products ----
  async createProduct(
    input: Omit<PerfumeProduct, "id" | "createdAt" | "updatedAt">
  ): Promise<PerfumeProduct> {
    const snap = this.getSnapshotSync();
    const now = new Date().toISOString();
    const product: PerfumeProduct = {
      ...input,
      id: generateId("prod"),
      createdAt: now,
      updatedAt: now,
    };
    if (isSupabaseConfigured) {
      await dbUpsertProduct(product);
    }
    this.saveSnapshot({
      ...snap,
      products: [product, ...snap.products],
    });
    return product;
  }

  async updateProduct(
    id: string,
    patch: Partial<Omit<PerfumeProduct, "id" | "createdAt">>
  ): Promise<PerfumeProduct | null> {
    const snap = this.getSnapshotSync();
    let updatedItem: PerfumeProduct | null = null;
    const products = snap.products.map((prod) => {
      if (prod.id !== id) return prod;
      updatedItem = {
        ...prod,
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      return updatedItem;
    });
    if (!updatedItem) return null;
    if (isSupabaseConfigured) {
      await dbUpsertProduct(updatedItem);
    }
    this.saveSnapshot({ ...snap, products });
    return updatedItem;
  }

  async deleteProduct(id: string): Promise<void> {
    const snap = this.getSnapshotSync();
    if (isSupabaseConfigured) {
      await dbDeleteProduct(id);
    }
    const products = snap.products.filter((p) => p.id !== id);
    this.saveSnapshot({ ...snap, products });
  }

  // ---- Coupons ----
  async createCoupon(
    input: Omit<Coupon, "id" | "usageCount" | "createdAt">
  ): Promise<Coupon> {
    const snap = this.getSnapshotSync();
    const cleanCode = input.code.trim().toUpperCase();
    if (snap.coupons.some((c) => c.code.toUpperCase() === cleanCode)) {
      throw new Error("يوجد كود خصم بنفس الاسم مسبقاً");
    }
    const coupon: Coupon = {
      ...input,
      code: cleanCode,
      id: generateId("cpn"),
      usageCount: 0,
      createdAt: new Date().toISOString(),
    };
    if (isSupabaseConfigured) {
      await dbUpsertCoupon(coupon);
    }
    this.saveSnapshot({
      ...snap,
      coupons: [coupon, ...snap.coupons],
    });
    return coupon;
  }

  async updateCoupon(
    id: string,
    patch: Partial<Omit<Coupon, "id" | "createdAt">>
  ): Promise<Coupon | null> {
    const snap = this.getSnapshotSync();
    let updated: Coupon | null = null;
    const coupons = snap.coupons.map((c) => {
      if (c.id !== id) return c;
      updated = {
        ...c,
        ...patch,
        code: patch.code ? patch.code.trim().toUpperCase() : c.code,
      };
      return updated;
    });
    if (!updated) return null;
    if (isSupabaseConfigured) {
      await dbUpsertCoupon(updated);
    }
    this.saveSnapshot({ ...snap, coupons });
    return updated;
  }

  async deleteCoupon(id: string): Promise<void> {
    const snap = this.getSnapshotSync();
    if (isSupabaseConfigured) {
      await dbDeleteCoupon(id);
    }
    this.saveSnapshot({
      ...snap,
      coupons: snap.coupons.filter((c) => c.id !== id),
    });
  }

  async validateCouponAsync(
    rawCode: string,
    subtotal: number
  ): Promise<CouponValidationResult> {
    if (isSupabaseConfigured) {
      return dbValidateCouponRpc(rawCode, subtotal);
    }
    return this.validateCoupon(rawCode, subtotal);
  }

  validateCoupon(rawCode: string, subtotal: number): CouponValidationResult {
    const clean = rawCode.trim().toUpperCase();
    if (!clean) {
      return { valid: false, error: "يرجى إدخال كود الخصم" };
    }
    const snap = this.getSnapshotSync();
    const coupon = snap.coupons.find((c) => c.code.toUpperCase() === clean);
    if (!coupon) {
      return { valid: false, error: "كود الخصم غير صحيح" };
    }
    if (!coupon.active) {
      return { valid: false, error: "كود الخصم غير مفعّل حالياً" };
    }
    if (coupon.expiresAt) {
      const endOfDay = new Date(`${coupon.expiresAt}T23:59:59`);
      if (!Number.isNaN(endOfDay.getTime()) && Date.now() > endOfDay.getTime()) {
        return { valid: false, error: "انتهت صلاحية كود الخصم" };
      }
    }
    if (coupon.minOrderAmount > 0 && subtotal < coupon.minOrderAmount) {
      return {
        valid: false,
        error: `الحد الأدنى لاستخدام الكود هو ${coupon.minOrderAmount} ${snap.config.currency}`,
      };
    }
    const discountAmount =
      coupon.type === "percent"
        ? Math.min(subtotal, Math.round((subtotal * coupon.value) / 100))
        : Math.min(subtotal, Math.max(0, coupon.value));
    return { valid: true, coupon, discountAmount };
  }

  // ---- Reviews ----
  async createReview(
    input: Omit<ProductReview, "id" | "approved" | "createdAt">
  ): Promise<ProductReview> {
    const snap = this.getSnapshotSync();
    const review: ProductReview = {
      ...input,
      id: generateId("rev"),
      rating: Math.max(1, Math.min(5, Math.round(input.rating))),
      approved: false,
      createdAt: new Date().toISOString(),
    };
    if (isSupabaseConfigured) {
      await dbInsertReview(review);
    }
    this.saveSnapshot({
      ...snap,
      reviews: [review, ...snap.reviews],
    });
    return review;
  }

  async approveReview(id: string, approved: boolean): Promise<void> {
    const snap = this.getSnapshotSync();
    if (isSupabaseConfigured) {
      await dbApproveReview(id, approved);
    }
    this.saveSnapshot({
      ...snap,
      reviews: snap.reviews.map((r) => (r.id === id ? { ...r, approved } : r)),
    });
  }

  async deleteReview(id: string): Promise<void> {
    const snap = this.getSnapshotSync();
    if (isSupabaseConfigured) {
      await dbDeleteReview(id);
    }
    this.saveSnapshot({
      ...snap,
      reviews: snap.reviews.filter((r) => r.id !== id),
    });
  }

  // ---- Newsletter Subscribers ----
  async addSubscriber(email: string): Promise<NewsletterSubscriber> {
    const snap = this.getSnapshotSync();
    const clean = email.trim().toLowerCase();
    const list = Array.isArray(snap.subscribers) ? snap.subscribers : [];
    const existing = list.find((s) => s.email === clean);
    if (existing) return existing;
    const item: NewsletterSubscriber = {
      id: generateId("sub"),
      email: clean,
      createdAt: new Date().toISOString(),
    };
    if (isSupabaseConfigured) {
      await dbInsertSubscriber(item);
    }
    this.saveSnapshot({
      ...snap,
      subscribers: [item, ...list],
    });
    return item;
  }

  // ---- Orders ----
  async createOrder(
    customer: OrderCustomer,
    items: CartItem[],
    options?: {
      couponCode?: string;
      giftWrap?: { enabled: boolean; message?: string };
    }
  ): Promise<Order> {
    if (isSupabaseConfigured) {
      const order = await dbPlaceOrderRpc(customer, items, options);
      void this.refreshFromDatabase().catch(() => {});
      return order;
    }

    const snap = this.getSnapshotSync();

    // Authoritative stock + price validation (even in local mode)
    const authoritativeItems: CartItem[] = items.map((item) => {
      const prod = snap.products.find((p) => p.id === item.productId && p.published);
      if (!prod) {
        throw new Error(`المنتج "${item.productName}" غير متاح حالياً`);
      }
      const variant = prod.variants.find((v) => v.id === item.variantId);
      if (!variant) {
        throw new Error(`الحجم المختار من "${prod.name}" غير متوفر حالياً`);
      }
      if (variant.stock < item.quantity) {
        throw new Error(
          `الكمية المطلوبة من ${prod.name} (${variant.sizeLabel}) غير متوفرة (المتبقي: ${variant.stock})`
        );
      }
      return {
        ...item,
        productName: prod.name,
        sizeLabel: variant.sizeLabel,
        unitPrice: variant.price,
        image: prod.mainImage,
      };
    });

    const subtotal = authoritativeItems.reduce(
      (sum, item) => sum + item.unitPrice * item.quantity,
      0
    );

    let discountAmount = 0;
    let appliedCouponCode: string | undefined;
    let coupons = snap.coupons;

    if (options?.couponCode) {
      const check = this.validateCoupon(options.couponCode, subtotal);
      if (check.valid) {
        discountAmount = check.discountAmount;
        appliedCouponCode = check.coupon.code;
        coupons = snap.coupons.map((c) =>
          c.id === check.coupon.id ? { ...c, usageCount: c.usageCount + 1 } : c
        );
      }
    }

    const discountedSubtotal = Math.max(0, subtotal - discountAmount);
    const giftWrapEnabled = Boolean(options?.giftWrap?.enabled);
    const giftWrapFee = giftWrapEnabled ? snap.config.giftWrapFee || 0 : 0;

    const shippingFee =
      snap.config.freeShippingThreshold > 0 &&
      discountedSubtotal >= snap.config.freeShippingThreshold
        ? 0
        : snap.config.flatShippingRate;
    const total = discountedSubtotal + giftWrapFee + shippingFee;
    const now = new Date().toISOString();
    const maxSeq = snap.orders.reduce((max, o) => {
      const n = Number(o.orderNumber.replace(/^ORD-/i, ""));
      return Number.isFinite(n) && n > max ? n : max;
    }, 1000);
    const sequence = maxSeq + 1;
    const order: Order = {
      id: generateId("ord"),
      orderNumber: `ORD-${sequence}`,
      customer,
      items: authoritativeItems,
      subtotal,
      discountAmount: discountAmount > 0 ? discountAmount : undefined,
      couponCode: appliedCouponCode,
      giftWrap: giftWrapEnabled
        ? {
            enabled: true,
            fee: giftWrapFee,
            message: options?.giftWrap?.message?.trim() || undefined,
          }
        : undefined,
      shippingFee,
      total,
      status: "new",
      createdAt: now,
      updatedAt: now,
    };

    const products = snap.products.map((prod) => {
      const matchingItems = authoritativeItems.filter((i) => i.productId === prod.id);
      if (matchingItems.length === 0) return prod;
      return {
        ...prod,
        variants: prod.variants.map((v) => {
          const ordered = matchingItems.find((i) => i.variantId === v.id);
          if (!ordered) return v;
          return { ...v, stock: Math.max(0, v.stock - ordered.quantity) };
        }),
      };
    });

    this.saveSnapshot({
      ...snap,
      products,
      coupons,
      orders: [order, ...snap.orders],
    });
    return order;
  }

  async trackOrder(orderNumber: string, phone: string): Promise<Order | null> {
    const clean = orderNumber.trim();
    const cleanPhone = phone.trim();
    if (!clean || !cleanPhone) return null;
    if (isSupabaseConfigured) {
      return dbTrackOrderRpc(clean, cleanPhone);
    }
    const snap = this.getSnapshotSync();
    const normalized = clean.toUpperCase().replace(/^ORD-/, "");
    const matched =
      snap.orders.find(
        (o) =>
          o.orderNumber.toUpperCase() === clean.toUpperCase() ||
          o.orderNumber.toUpperCase().replace(/^ORD-/, "") === normalized
      ) ?? null;
    if (!matched) return null;
    return verifyOrderPhone(cleanPhone, matched.customer.phone) ? matched : null;
  }

  async updateOrderStatus(id: string, status: OrderStatus): Promise<Order | null> {
    const snap = this.getSnapshotSync();
    const prevOrder = snap.orders.find((o) => o.id === id);
    if (!prevOrder) return null;

    if (isSupabaseConfigured) {
      await dbUpdateOrderStatus(id, status);
      await this.refreshFromDatabase();
      return this.getSnapshotSync().orders.find((o) => o.id === id) ?? null;
    }

    let updatedItem: Order | null = null;
    const orders = snap.orders.map((ord) => {
      if (ord.id !== id) return ord;
      updatedItem = {
        ...ord,
        status,
        updatedAt: new Date().toISOString(),
      };
      return updatedItem;
    });
    if (!updatedItem) return null;

    // Restore stock when transitioning to cancelled (or re-deduct if uncancelled)
    let products = snap.products;
    if (prevOrder.status !== "cancelled" && status === "cancelled") {
      products = snap.products.map((prod) => ({
        ...prod,
        variants: prod.variants.map((v) => {
          const matched = prevOrder.items.find(
            (i) => i.productId === prod.id && i.variantId === v.id
          );
          return matched ? { ...v, stock: v.stock + matched.quantity } : v;
        }),
      }));
    } else if (prevOrder.status === "cancelled" && status !== "cancelled") {
      products = snap.products.map((prod) => ({
        ...prod,
        variants: prod.variants.map((v) => {
          const matched = prevOrder.items.find(
            (i) => i.productId === prod.id && i.variantId === v.id
          );
          return matched
            ? { ...v, stock: Math.max(0, v.stock - matched.quantity) }
            : v;
        }),
      }));
    }

    this.saveSnapshot({ ...snap, products, orders });
    return updatedItem;
  }

  async deleteOrder(id: string): Promise<void> {
    const snap = this.getSnapshotSync();
    if (isSupabaseConfigured) {
      await dbDeleteOrder(id);
    }
    this.saveSnapshot({
      ...snap,
      orders: snap.orders.filter((o) => o.id !== id),
    });
  }

  // ---- Backup & Restore ----
  exportJson(): string {
    const snap = this.getSnapshotSync();
    return JSON.stringify(
      { ...snap, exportedAt: new Date().toISOString() },
      null,
      2
    );
  }

  async importJson(rawJson: string): Promise<StoreSnapshot> {
    const parsed = JSON.parse(rawJson) as Partial<StoreSnapshot>;
    if (!parsed || typeof parsed !== "object") {
      throw new Error("ملف النسخة الاحتياطية غير صالح");
    }
    const next = this.normalizeSnapshot(parsed);
    this.saveSnapshot(next);
    return next;
  }

  async resetAll(): Promise<void> {
    this.saveSnapshot(createEmptySnapshot());
  }

  // ---- Cart ----
  getCartSync(): CartItem[] {
    if (typeof window === "undefined") return [];
    try {
      const raw = window.localStorage.getItem(CART_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  saveCart(items: CartItem[]): void {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    this.notify();
  }

  // ---- Wishlist ----
  getWishlistSync(): string[] {
    if (typeof window === "undefined") return [];
    try {
      const raw = window.localStorage.getItem(WISHLIST_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  saveWishlist(ids: string[]): void {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(ids));
    this.notify();
  }
}

export const storeRepository = new StoreRepository();
