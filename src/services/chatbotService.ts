import {
  GENDER_LABELS,
  ORDER_STATUS_LABELS,
  SEASON_LABELS,
  type Order,
  type PerfumeProduct,
  type StoreConfig,
} from "@/types/store";
import { formatNumber } from "@/lib/format";

export interface ChatTurn {
  role: "user" | "assistant";
  text: string;
}

export interface ChatbotContextData {
  config: StoreConfig;
  products: PerfumeProduct[];
  orders: Order[];
}

export interface ChatbotReply {
  text: string;
  matchedProducts: PerfumeProduct[];
  usedApi: boolean;
}

function buildSystemPrompt(ctx: ChatbotContextData): string {
  const published = ctx.products.filter((p) => p.published);
  const catalogLines = published.map((p) => {
    const variants = p.variants
      .map((v) => `${v.sizeLabel}: ${v.price} ${ctx.config.currency} (المخزون: ${v.stock})`)
      .join(" | ");
    const season = p.performance ? SEASON_LABELS[p.performance.season] : "طوال العام";
    return `- ${p.name} (${p.concentration}، ${GENDER_LABELS[p.gender]}، موسم: ${season}) — ${variants}. النوتات: ${[
      ...p.notes.top,
      ...p.notes.heart,
      ...p.notes.base,
    ].join("، ")}`;
  });

  return `أنت مساعد عطور عربي فاخر وودود لمتجر "${ctx.config.storeName}" (${ctx.config.tagline}).
أجب دائماً باللغة العربية بأسلوب أنيق ومختصر ومفيد، وبنص عربي طبيعي بدون رموز تنسيق مثل ** أو #.
سياسة الشحن: تكلفة الشحن ${ctx.config.flatShippingRate} ${ctx.config.currency}، والشحن مجاني للطلبات فوق ${ctx.config.freeShippingThreshold} ${ctx.config.currency}. تغليف الهدية الفاخر متاح بـ ${ctx.config.giftWrapFee} ${ctx.config.currency}.
العطور المتوفرة حالياً في المتجر:
${catalogLines.join("\n") || "لا توجد عطور مضافة حالياً."}
لا تخترع منتجات غير موجودة في القائمة أعلاه.`;
}

function findReferencedProducts(
  query: string,
  replyText: string,
  products: PerfumeProduct[]
): PerfumeProduct[] {
  const published = products.filter((p) => p.published);
  const combined = `${query} ${replyText}`.toLowerCase();
  return published
    .filter((p) => {
      const nameParts = p.name
        .toLowerCase()
        .split(/\s+/)
        .filter((w) => w.length > 2 && w !== "عطر" && w !== "بوكس" && w !== "ابراق");
      return nameParts.some((part) => combined.includes(part));
    })
    .slice(0, 3);
}

function buildLocalFallbackReply(
  query: string,
  ctx: ChatbotContextData
): ChatbotReply {
  const q = query.trim().toLowerCase();
  const published = ctx.products.filter((p) => p.published);
  const currency = ctx.config.currency;

  // 1. Order tracking lookup (e.g., ORD-1001 or 1001)
  const ordMatch = q.match(/ord-?\d+|\b1\d{3}\b/i);
  if (ordMatch || q.includes("تتبع") || q.includes("حالة طلب") || q.includes("طلبي")) {
    if (ordMatch) {
      const num = ordMatch[0].toLowerCase().replace(/^ord-?/i, "");
      const found = ctx.orders.find(
        (o) => o.orderNumber.toLowerCase().replace("ord-", "") === num
      );
      if (found) {
        return {
          text: `طلبك رقم ${found.orderNumber} حالته الحالية هي «${ORDER_STATUS_LABELS[found.status]}»، بإجمالي ${formatNumber(found.total)} ${currency}. يمكنك متابعة تفاصيله أو تحميل الفاتورة من صفحة تتبع الطلب.`,
          matchedProducts: [],
          usedApi: false,
        };
      }
      return {
        text: `لم أجد طلباً مسجلاً برقم ${ordMatch[0].toUpperCase()}. تأكد من الرقم الصحيح أو راجع صفحة «تتبع حالة طلبك» في الشريط العلوي.`,
        matchedProducts: [],
        usedApi: false,
      };
    }
    return {
      text: `لمتابعة حالة طلبك اكتب لي رقم الطلب مثل ORD-1001 هنا مباشرة، أو استخدم صفحة «تتبع حالة طلبك» من الأعلى.`,
      matchedProducts: [],
      usedApi: false,
    };
  }

  // 2. Shipping / Gift wrap / Discounts
  if (q.includes("شحن") || q.includes("توصيل")) {
    return {
      text: `تكلفة الشحن الثابتة هي ${formatNumber(ctx.config.flatShippingRate)} ${currency}، وتحصل على شحن مجاني تماماً للطلبات التي تصل إلى ${formatNumber(ctx.config.freeShippingThreshold)} ${currency} أو أكثر.`,
      matchedProducts: [],
      usedApi: false,
    };
  }

  if (q.includes("تغليف") || q.includes("هدية") || q.includes("هدايا") || q.includes("بوكس")) {
    const boxes = published.filter(
      (p) => p.categoryId === "cat_boxes" || p.name.includes("بوكس")
    );
    const listText = boxes
      .map((b) => `${b.name} (${formatNumber(Math.min(...b.variants.map((v) => v.price)))} ${currency})`)
      .join("، ");
    return {
      text: boxes.length
        ? `للهدايا الفاخرة نرشّح لك: ${listText}. كما يمكنك تفعيل خيار تغليف الهدية الفاخر مع رسالة إهداء خاصة عند إتمام الطلب مقابل ${formatNumber(ctx.config.giftWrapFee)} ${currency}.`
        : `نوفر خيار تغليف هدايا فاخر مع كارت إهداء برسالتك الخاصة عند إتمام الطلب مقابل ${formatNumber(ctx.config.giftWrapFee)} ${currency}.`,
      matchedProducts: boxes.slice(0, 3),
      usedApi: false,
    };
  }

  // 3. Summer / Fresh recommendation
  if (q.includes("صيف") || q.includes("منعش") || q.includes("بحر") || q.includes("نهار") || q.includes("بريز")) {
    const fresh = published.filter(
      (p) =>
        p.performance?.season === "summer" ||
        p.performance?.scentFamily === "fresh" ||
        p.name.includes("بريز")
    );
    const picks = fresh.length ? fresh : published.slice(0, 2);
    return {
      text: picks.length
        ? `لأجواء الصيف والانتعاش النهاري نرشّح لك ${picks[0].name} بسعر ${formatNumber(Math.min(...picks[0].variants.map((v) => v.price)))} ${currency} بنوتات منعشة وثبات راقٍ طوال اليوم.`
        : `يمكنك تصفح صفحة المتجر لاكتشاف أحدث العطور الصيفية المتاحة حالياً.`,
      matchedProducts: picks.slice(0, 3),
      usedApi: false,
    };
  }

  // 4. Winter / Night / Tobacco / Oud recommendation
  if (q.includes("شتو") || q.includes("مساء") || q.includes("ليل") || q.includes("توباكو") || q.includes("تبغ") || q.includes("عود") || q.includes("فواح") || q.includes("ثبات")) {
    const warm = published.filter(
      (p) =>
        p.performance?.season === "winter" ||
        p.performance?.scentFamily === "tobacco" ||
        p.performance?.scentFamily === "oud" ||
        p.name.includes("توباكو")
    );
    const picks = warm.length ? warm : published.slice(0, 2);
    return {
      text: picks.length
        ? `لعشاق الثبات العالي والفخامة الدافئة نرشّح لك: ${picks
            .slice(0, 2)
            .map(
              (p) =>
                `${p.name} (${formatNumber(Math.min(...p.variants.map((v) => v.price)))} ${currency})`
            )
            .join(" و ")}.`
        : `تصفح قسم العطور الشرقية والشتوية في المتجر لاختيار عطرك المفضل.`,
      matchedProducts: picks.slice(0, 3),
      usedApi: false,
    };
  }

  // 5. Prices / Catalog overview / Cheapest
  if (q.includes("سعر") || q.includes("اسعار") || q.includes("أسعار") || q.includes("رخيص") || q.includes("اقل") || q.includes("أقل") || q.includes("متاح") || q.includes("عندك")) {
    if (published.length === 0) {
      return {
        text: `لا توجد عطور منشورة في المتجر حالياً. ترقبوا الإطلاق قريباً!`,
        matchedProducts: [],
        usedApi: false,
      };
    }
    const sorted = [...published].sort(
      (a, b) =>
        Math.min(...a.variants.map((v) => v.price)) -
        Math.min(...b.variants.map((v) => v.price))
    );
    const summary = sorted
      .slice(0, 4)
      .map(
        (p) =>
          `${p.name} (${formatNumber(Math.min(...p.variants.map((v) => v.price)))} ${currency})`
      )
      .join("، ");
    return {
      text: `إليك أبرز العطور المتاحة حالياً في ${ctx.config.storeName} مرتبة من الأقل سعراً: ${summary}. اضغط على أي عطر أدناه لعرض التفاصيل والهرم العطري.`,
      matchedProducts: sorted.slice(0, 3),
      usedApi: false,
    };
  }

  // 6. Direct product keyword search
  const directMatches = published.filter((p) => {
    const hay = `${p.name} ${p.subtitle} ${p.description} ${p.notes.top.join(" ")} ${p.notes.heart.join(" ")} ${p.notes.base.join(" ")}`.toLowerCase();
    return q
      .split(/\s+/)
      .filter((w) => w.length > 2)
      .some((word) => hay.includes(word));
  });

  if (directMatches.length > 0) {
    const first = directMatches[0];
    const minPrice = Math.min(...first.variants.map((v) => v.price));
    return {
      text: `وجدنا لك ${first.name} بسعر ${formatNumber(minPrice)} ${currency} (${first.concentration}). ${first.subtitle || first.description.slice(0, 90)}`,
      matchedProducts: directMatches.slice(0, 3),
      usedApi: false,
    };
  }

  // Default welcoming concierge reply
  return {
    text: `أهلاً بك في متجر ${ctx.config.storeName}! يمكنني مساعدتك في ترشيح عطر صيفي أو شتوي، اقتراح بوكسات الهدايا، معرفة الأسعار وتفاصيل الشحن، أو تتبع حالة طلبك برقم الطلب.`,
    matchedProducts: published.slice(0, 2),
    usedApi: false,
  };
}

export async function askRizanAssistant(
  query: string,
  history: ChatTurn[],
  ctx: ChatbotContextData,
  signal?: AbortSignal
): Promise<ChatbotReply> {
  const systemPrompt = buildSystemPrompt(ctx);

  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal,
      body: JSON.stringify({
        systemPrompt,
        messages: [
          ...history.slice(-6).map((m) => ({
            role: m.role,
            content: m.text,
          })),
          { role: "user", content: query },
        ],
      }),
    });

    if (!res.ok) {
      throw new Error(`AI proxy HTTP ${res.status}`);
    }

    const data = (await res.json()) as { text?: string };
    const text = (data?.text || "").trim();
    if (!text) {
      throw new Error("Empty response from /api/chat");
    }

    return {
      text,
      matchedProducts: findReferencedProducts(query, text, ctx.products),
      usedApi: true,
    };
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw err;
    }
    return buildLocalFallbackReply(query, ctx);
  }
}
