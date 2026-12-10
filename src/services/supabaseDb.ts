import { supabase } from "@/lib/supabase";
import type {
  CartItem,
  Category,
  Coupon,
  NewsletterSubscriber,
  Order,
  OrderCustomer,
  OrderStatus,
  PerfumeProduct,
  ProductReview,
  ProductVariant,
  StoreConfig,
  StoreSnapshot,
} from "@/types/store";

function requireClient() {
  if (!supabase) {
    throw new Error(
      "لم يتم ضبط متغيرات Supabase (VITE_SUPABASE_URL و VITE_SUPABASE_ANON_KEY)"
    );
  }
  return supabase;
}

function mapConfigFromRow(
  row: Record<string, unknown>,
  fallback: StoreConfig
): StoreConfig {
  return {
    storeName: String(row.store_name ?? fallback.storeName),
    tagline: String(row.tagline ?? fallback.tagline),
    logoLetter: String(row.logo_letter ?? fallback.logoLetter),
    logoImage: String(row.logo_image ?? fallback.logoImage),
    accentColor: String(row.accent_color ?? fallback.accentColor),
    announcementActive: Boolean(
      row.announcement_active ?? fallback.announcementActive
    ),
    announcementText: String(row.announcement_text ?? fallback.announcementText),
    heroTitle: String(row.hero_title ?? fallback.heroTitle),
    heroSubtitle: String(row.hero_subtitle ?? fallback.heroSubtitle),
    heroPrimaryCta: String(row.hero_primary_cta ?? fallback.heroPrimaryCta),
    heroSecondaryCta: String(
      row.hero_secondary_cta ?? fallback.heroSecondaryCta
    ),
    heroImage: String(row.hero_image ?? fallback.heroImage),
    storyTitle: String(row.story_title ?? fallback.storyTitle),
    storyParagraph1: String(row.story_paragraph1 ?? fallback.storyParagraph1),
    storyParagraph2: String(row.story_paragraph2 ?? fallback.storyParagraph2),
    storyHighlights:
      Array.isArray(row.story_highlights) && row.story_highlights.length > 0
        ? (row.story_highlights as StoreConfig["storyHighlights"])
        : fallback.storyHighlights,
    footerDescription: String(
      row.footer_description ?? fallback.footerDescription
    ),
    whatsappNumber: String(row.whatsapp_number ?? ""),
    phoneNumber: String(row.phone_number ?? ""),
    instagramUrl: String(row.instagram_url ?? ""),
    tiktokUrl: String(row.tiktok_url ?? ""),
    copyrightText: String(row.copyright_text ?? fallback.copyrightText),
    defaultTheme:
      row.default_theme === "dark" || row.default_theme === "light"
        ? row.default_theme
        : fallback.defaultTheme,
    currency: String(row.currency ?? fallback.currency),
    flatShippingRate: Number(row.flat_shipping_rate ?? fallback.flatShippingRate),
    freeShippingThreshold: Number(
      row.free_shipping_threshold ?? fallback.freeShippingThreshold
    ),
    giftWrapFee: Number(row.gift_wrap_fee ?? fallback.giftWrapFee),
  };
}

function mapConfigToRow(cfg: StoreConfig): Record<string, unknown> {
  return {
    id: "main",
    store_name: cfg.storeName,
    tagline: cfg.tagline,
    logo_letter: cfg.logoLetter,
    logo_image: cfg.logoImage,
    accent_color: cfg.accentColor,
    announcement_active: cfg.announcementActive,
    announcement_text: cfg.announcementText,
    hero_title: cfg.heroTitle,
    hero_subtitle: cfg.heroSubtitle,
    hero_primary_cta: cfg.heroPrimaryCta,
    hero_secondary_cta: cfg.heroSecondaryCta,
    hero_image: cfg.heroImage,
    story_title: cfg.storyTitle,
    story_paragraph1: cfg.storyParagraph1,
    story_paragraph2: cfg.storyParagraph2,
    story_highlights: cfg.storyHighlights,
    footer_description: cfg.footerDescription,
    whatsapp_number: cfg.whatsappNumber || "",
    phone_number: cfg.phoneNumber || "",
    instagram_url: cfg.instagramUrl || "",
    tiktok_url: cfg.tiktokUrl || "",
    copyright_text: cfg.copyrightText,
    default_theme: cfg.defaultTheme,
    currency: cfg.currency,
    flat_shipping_rate: cfg.flatShippingRate,
    free_shipping_threshold: cfg.freeShippingThreshold,
    gift_wrap_fee: cfg.giftWrapFee,
    updated_at: new Date().toISOString(),
  };
}

export async function fetchStoreSnapshotFromDb(
  fallbackConfig: StoreConfig
): Promise<StoreSnapshot> {
  const client = requireClient();

  const [
    cfgRes,
    catsRes,
    prodsRes,
    variantsRes,
    reviewsRes,
    couponsRes,
    ordersRes,
    orderItemsRes,
    subsRes,
  ] = await Promise.all([
    client.from("store_config").select("*").eq("id", "main").maybeSingle(),
    client.from("categories").select("*").order("sort_order", { ascending: true }),
    client.from("products").select("*").order("created_at", { ascending: false }),
    client.from("product_variants").select("*"),
    client.from("reviews").select("*").order("created_at", { ascending: false }),
    client.from("coupons").select("*").order("created_at", { ascending: false }),
    client.from("orders").select("*").order("created_at", { ascending: false }),
    client.from("order_items").select("*"),
    client.from("subscribers").select("*").order("created_at", { ascending: false }),
  ]);

  if (cfgRes.error) throw new Error(cfgRes.error.message);
  if (catsRes.error) throw new Error(catsRes.error.message);
  if (prodsRes.error) throw new Error(prodsRes.error.message);
  if (variantsRes.error) throw new Error(variantsRes.error.message);
  if (reviewsRes.error) throw new Error(reviewsRes.error.message);

  const config = cfgRes.data
    ? mapConfigFromRow(cfgRes.data as Record<string, unknown>, fallbackConfig)
    : { ...fallbackConfig };

  const categories: Category[] = (catsRes.data || []).map((r) => ({
    id: String(r.id),
    name: String(r.name),
    description: String(r.description || ""),
    order: Number(r.sort_order ?? 0),
    visible: Boolean(r.visible),
    createdAt: String(r.created_at),
  }));

  const variantsByProduct = new Map<string, ProductVariant[]>();
  for (const v of variantsRes.data || []) {
    const pid = String(v.product_id);
    const list = variantsByProduct.get(pid) || [];
    list.push({
      id: String(v.id),
      sizeLabel: String(v.size_label),
      price: Number(v.price),
      compareAtPrice:
        v.compare_at_price != null ? Number(v.compare_at_price) : undefined,
      stock: Number(v.stock ?? 0),
    });
    variantsByProduct.set(pid, list);
  }

  const products: PerfumeProduct[] = (prodsRes.data || []).map((p) => ({
    id: String(p.id),
    name: String(p.name),
    subtitle: String(p.subtitle || ""),
    description: String(p.description || ""),
    categoryId: String(p.category_id || ""),
    concentration: p.concentration as PerfumeProduct["concentration"],
    gender: p.gender as PerfumeProduct["gender"],
    notes: (p.notes as PerfumeProduct["notes"]) || {
      top: [],
      heart: [],
      base: [],
    },
    performance: (p.performance as PerfumeProduct["performance"]) || undefined,
    variants: variantsByProduct.get(String(p.id)) || [],
    mainImage: String(p.main_image || ""),
    gallery: Array.isArray(p.gallery) ? (p.gallery as string[]) : [],
    featured: Boolean(p.featured),
    published: Boolean(p.published),
    createdAt: String(p.created_at),
    updatedAt: String(p.updated_at),
  }));

  const reviews: ProductReview[] = (reviewsRes.data || []).map((r) => ({
    id: String(r.id),
    productId: String(r.product_id),
    customerName: String(r.customer_name),
    rating: Number(r.rating),
    comment: String(r.comment || ""),
    approved: Boolean(r.approved),
    createdAt: String(r.created_at),
  }));

  // Admin-only tables return empty arrays gracefully for anonymous storefront visitors
  const coupons: Coupon[] = couponsRes.error
    ? []
    : (couponsRes.data || []).map((c) => ({
        id: String(c.id),
        code: String(c.code),
        type: c.type as Coupon["type"],
        value: Number(c.value),
        minOrderAmount: Number(c.min_order_amount ?? 0),
        active: Boolean(c.active),
        expiresAt: c.expires_at ? String(c.expires_at) : undefined,
        usageCount: Number(c.usage_count ?? 0),
        createdAt: String(c.created_at),
      }));

  const itemsByOrder = new Map<string, CartItem[]>();
  if (!orderItemsRes.error) {
    for (const oi of orderItemsRes.data || []) {
      const oid = String(oi.order_id);
      const list = itemsByOrder.get(oid) || [];
      list.push({
        productId: String(oi.product_id),
        variantId: String(oi.variant_id),
        productName: String(oi.product_name),
        sizeLabel: String(oi.size_label),
        unitPrice: Number(oi.unit_price),
        quantity: Number(oi.quantity),
        image: String(oi.image || ""),
      });
      itemsByOrder.set(oid, list);
    }
  }

  const orders: Order[] = ordersRes.error
    ? []
    : (ordersRes.data || []).map((o) => ({
        id: String(o.id),
        orderNumber: String(o.order_number),
        customer: {
          fullName: String(o.customer_name),
          phone: String(o.customer_phone),
          governorate: String(o.customer_governorate),
          address: String(o.customer_address),
          notes: o.customer_notes ? String(o.customer_notes) : undefined,
        },
        items: itemsByOrder.get(String(o.id)) || [],
        subtotal: Number(o.subtotal),
        discountAmount:
          Number(o.discount_amount ?? 0) > 0
            ? Number(o.discount_amount)
            : undefined,
        couponCode: o.coupon_code ? String(o.coupon_code) : undefined,
        giftWrap: o.gift_wrap_enabled
          ? {
              enabled: true,
              fee: Number(o.gift_wrap_fee ?? 0),
              message: o.gift_wrap_message
                ? String(o.gift_wrap_message)
                : undefined,
            }
          : undefined,
        shippingFee: Number(o.shipping_fee ?? 0),
        total: Number(o.total),
        status: o.status as OrderStatus,
        createdAt: String(o.created_at),
        updatedAt: String(o.updated_at),
      }));

  const subscribers: NewsletterSubscriber[] = subsRes.error
    ? []
    : (subsRes.data || []).map((s) => ({
        id: String(s.id),
        email: String(s.email),
        createdAt: String(s.created_at),
      }));

  return {
    version: 2,
    config,
    categories,
    products,
    orders,
    coupons,
    reviews,
    subscribers,
  };
}

export async function dbUpsertConfig(cfg: StoreConfig): Promise<void> {
  const client = requireClient();
  const { error } = await client
    .from("store_config")
    .upsert(mapConfigToRow(cfg), { onConflict: "id" });
  if (error) throw new Error(error.message);
}

export async function dbUpsertCategory(cat: Category): Promise<void> {
  const client = requireClient();
  const { error } = await client.from("categories").upsert(
    {
      id: cat.id,
      name: cat.name,
      description: cat.description,
      sort_order: cat.order,
      visible: cat.visible,
      created_at: cat.createdAt,
    },
    { onConflict: "id" }
  );
  if (error) throw new Error(error.message);
}

export async function dbDeleteCategory(id: string): Promise<void> {
  const client = requireClient();
  const { error } = await client.from("categories").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function dbUpsertProduct(prod: PerfumeProduct): Promise<void> {
  const client = requireClient();
  const { error: prodErr } = await client.from("products").upsert(
    {
      id: prod.id,
      name: prod.name,
      subtitle: prod.subtitle,
      description: prod.description,
      category_id: prod.categoryId || null,
      concentration: prod.concentration,
      gender: prod.gender,
      notes: prod.notes,
      performance: prod.performance ?? null,
      main_image: prod.mainImage,
      gallery: prod.gallery,
      featured: prod.featured,
      published: prod.published,
      created_at: prod.createdAt,
      updated_at: prod.updatedAt,
    },
    { onConflict: "id" }
  );
  if (prodErr) throw new Error(prodErr.message);

  // Sync variants cleanly
  const { error: delErr } = await client
    .from("product_variants")
    .delete()
    .eq("product_id", prod.id);
  if (delErr) throw new Error(delErr.message);

  if (prod.variants.length > 0) {
    const { error: insErr } = await client.from("product_variants").insert(
      prod.variants.map((v) => ({
        id: v.id,
        product_id: prod.id,
        size_label: v.sizeLabel,
        price: v.price,
        compare_at_price: v.compareAtPrice ?? null,
        stock: v.stock,
      }))
    );
    if (insErr) throw new Error(insErr.message);
  }
}

export async function dbDeleteProduct(id: string): Promise<void> {
  const client = requireClient();
  const { error } = await client.from("products").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function dbUpsertCoupon(coupon: Coupon): Promise<void> {
  const client = requireClient();
  const { error } = await client.from("coupons").upsert(
    {
      id: coupon.id,
      code: coupon.code,
      type: coupon.type,
      value: coupon.value,
      min_order_amount: coupon.minOrderAmount,
      active: coupon.active,
      expires_at: coupon.expiresAt || null,
      usage_count: coupon.usageCount,
      created_at: coupon.createdAt,
    },
    { onConflict: "id" }
  );
  if (error) throw new Error(error.message);
}

export async function dbDeleteCoupon(id: string): Promise<void> {
  const client = requireClient();
  const { error } = await client.from("coupons").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function dbValidateCouponRpc(
  code: string,
  subtotal: number
): Promise<
  | { valid: true; coupon: Coupon; discountAmount: number }
  | { valid: false; error: string }
> {
  const client = requireClient();
  const { data, error } = await client.rpc("validate_coupon_code", {
    p_code: code,
    p_subtotal: subtotal,
  });
  if (error || !data) {
    return { valid: false, error: error?.message || "تعذر التحقق من كود الخصم" };
  }
  const res = data as {
    valid: boolean;
    error?: string;
    discountAmount?: number;
    coupon?: {
      id: string;
      code: string;
      type: "percent" | "fixed";
      value: number;
      minOrderAmount: number;
    };
  };
  if (!res.valid || !res.coupon) {
    return { valid: false, error: res.error || "كود الخصم غير صالح" };
  }
  return {
    valid: true,
    discountAmount: Number(res.discountAmount ?? 0),
    coupon: {
      ...res.coupon,
      active: true,
      usageCount: 0,
      createdAt: "",
    },
  };
}

export async function dbPlaceOrderRpc(
  customer: OrderCustomer,
  items: CartItem[],
  options?: {
    couponCode?: string;
    giftWrap?: { enabled: boolean; message?: string };
  }
): Promise<Order> {
  const client = requireClient();
  const { data, error } = await client.rpc("place_order", {
    p_customer: customer,
    p_items: items.map((i) => ({
      productId: i.productId,
      variantId: i.variantId,
      quantity: i.quantity,
    })),
    p_coupon_code: options?.couponCode || null,
    p_gift_wrap_enabled: Boolean(options?.giftWrap?.enabled),
    p_gift_wrap_message: options?.giftWrap?.message || null,
  });
  if (error) {
    throw new Error(error.message || "تعذر تسجيل الطلب على الخادم");
  }
  return data as Order;
}

export async function dbTrackOrderRpc(
  orderNumber: string,
  phone: string
): Promise<Order | null> {
  const client = requireClient();
  const { data, error } = await client.rpc("track_order_public", {
    p_order_number: orderNumber,
    p_phone: phone,
  });
  if (error || !data) return null;
  return data as Order;
}

export async function dbUpdateOrderStatus(
  id: string,
  status: OrderStatus
): Promise<void> {
  const client = requireClient();
  const { error } = await client
    .from("orders")
    .update({ status })
    .eq("id", id);
  if (error) throw new Error(error.message);
}

export async function dbDeleteOrder(id: string): Promise<void> {
  const client = requireClient();
  const { error } = await client.from("orders").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function dbInsertReview(review: ProductReview): Promise<void> {
  const client = requireClient();
  const { error } = await client.from("reviews").insert({
    id: review.id,
    product_id: review.productId,
    customer_name: review.customerName,
    rating: review.rating,
    comment: review.comment,
    approved: false,
    created_at: review.createdAt,
  });
  if (error) throw new Error(error.message);
}

export async function dbApproveReview(
  id: string,
  approved: boolean
): Promise<void> {
  const client = requireClient();
  const { error } = await client
    .from("reviews")
    .update({ approved })
    .eq("id", id);
  if (error) throw new Error(error.message);
}

export async function dbDeleteReview(id: string): Promise<void> {
  const client = requireClient();
  const { error } = await client.from("reviews").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function dbInsertSubscriber(
  sub: NewsletterSubscriber
): Promise<void> {
  const client = requireClient();
  const { error } = await client
    .from("subscribers")
    .upsert(
      { id: sub.id, email: sub.email, created_at: sub.createdAt },
      { onConflict: "email" }
    );
  if (error) throw new Error(error.message);
}
