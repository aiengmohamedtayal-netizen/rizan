export const EGYPT_GOVERNORATES: readonly string[] = [
  "القاهرة",
  "الجيزة",
  "الإسكندرية",
  "القليوبية",
  "الدقهلية",
  "الشرقية",
  "الغربية",
  "المنوفية",
  "البحيرة",
  "كفر الشيخ",
  "دمياط",
  "بورسعيد",
  "الإسماعيلية",
  "السويس",
  "الفيوم",
  "بني سويف",
  "المنيا",
  "أسيوط",
  "سوهاج",
  "قنا",
  "الأقصر",
  "أسوان",
  "البحر الأحمر",
  "الوادي الجديد",
  "مطروح",
  "شمال سيناء",
  "جنوب سيناء",
] as const;

export type PaymentMethodKey = "cod" | "instapay" | "vodafone_cash";

export const PAYMENT_METHOD_OPTIONS: {
  key: PaymentMethodKey;
  label: string;
  description: string;
}[] = [
  {
    key: "cod",
    label: "الدفع عند الاستلام (COD)",
    description: "ادفع نقداً للمندوب عند استلام طلبك بكل أمان",
  },
  {
    key: "instapay",
    label: "إنستا باي (InstaPay)",
    description: "تحويل فوري عبر InstaPay وتأكيد الإيصال عبر واتساب",
  },
  {
    key: "vodafone_cash",
    label: "فودافون كاش (Vodafone Cash)",
    description: "تحويل عبر محفظة Vodafone Cash وتأكيد عبر واتساب",
  },
];

/** Converts Arabic-Indic digits (٠-٩) to Western digits (0-9) and strips non-digits. */
export function extractDigits(raw: string): string {
  const ascii = raw.replace(/[٠-٩]/g, (d) =>
    String(d.charCodeAt(0) - 0x0660)
  );
  return ascii.replace(/[^\d]/g, "");
}

/** Normalizes Egyptian phone input (+20 / 20 / 0020) into local 11-digit 01xxxxxxxxx format. */
export function normalizeEgyptianPhone(raw: string): string {
  let digits = extractDigits(raw);
  if (digits.startsWith("0020")) {
    digits = digits.slice(3);
  } else if (digits.startsWith("20") && digits.length === 12) {
    digits = digits.slice(1);
  }
  return digits;
}

/** Strict validation for Egyptian mobile numbers: 010, 011, 012, 015 (11 digits). */
export function isValidEgyptianMobile(raw: string): boolean {
  const normalized = normalizeEgyptianPhone(raw);
  return /^01[0125]\d{8}$/.test(normalized);
}

/**
 * Verifies order ownership using either full phone number or the last 4 digits.
 */
export function verifyOrderPhone(inputRaw: string, orderPhoneRaw: string): boolean {
  const inputDigits = extractDigits(inputRaw);
  const orderNorm = normalizeEgyptianPhone(orderPhoneRaw);
  const orderDigits = extractDigits(orderPhoneRaw);

  if (inputDigits.length < 4 || orderDigits.length < 4) return false;

  const inputNorm = normalizeEgyptianPhone(inputRaw);
  if (inputNorm === orderNorm || inputDigits === orderDigits) return true;

  // Match last 4 digits if customer entered 4 digits
  if (inputDigits.length === 4) {
    return orderDigits.endsWith(inputDigits);
  }
  return false;
}
