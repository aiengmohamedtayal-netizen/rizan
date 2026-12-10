import {
  ORDER_STATUS_LABELS,
  type CartItem,
  type Order,
  type PerfumeProduct,
  type ProductVariant,
} from "@/types/store";
import { formatNumber } from "@/lib/format";

export function buildWhatsAppUrl(phone: string, message: string): string | null {
  let digits = phone.replace(/[^\d]/g, "");
  if (!digits) return null;
  // Normalize Egyptian local 01xxxxxxxxx to 201xxxxxxxxx
  if (digits.startsWith("01") && digits.length === 11) {
    digits = `2${digits}`;
  }
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function buildProductWhatsAppMessage(
  product: PerfumeProduct,
  variant: ProductVariant,
  quantity: number,
  currency: string,
  storeName = "ريزان"
): string {
  const total = variant.price * quantity;
  return [
    `مرحباً متجر ${storeName}، أود طلب العطر التالي:`,
    `• المنتج: ${product.name}`,
    `• الحجم: ${variant.sizeLabel}`,
    `• الكمية: ${quantity}`,
    `• السعر: ${formatNumber(total)} ${currency}`,
  ].join("\n");
}

export function buildCartWhatsAppMessage(
  cart: CartItem[],
  subtotal: number,
  shippingFee: number,
  total: number,
  currency: string,
  storeName = "ريزان"
): string {
  const lines = cart.map(
    (item, idx) =>
      `${idx + 1}. ${item.productName} (${item.sizeLabel}) × ${item.quantity} = ${formatNumber(
        item.unitPrice * item.quantity
      )} ${currency}`
  );
  return [
    `مرحباً متجر ${storeName}، أود إتمام الطلب التالي:`,
    ...lines,
    `----------------`,
    `المجموع الفرعي: ${formatNumber(subtotal)} ${currency}`,
    `الشحن: ${shippingFee === 0 ? "مجاني" : `${formatNumber(shippingFee)} ${currency}`}`,
    `الإجمالي: ${formatNumber(total)} ${currency}`,
  ].join("\n");
}

export function buildOrderConfirmationWhatsAppMessage(
  order: Order,
  currency: string,
  storeName = "ريزان",
  paymentMethodLabel?: string
): string {
  const lines = order.items.map(
    (item, idx) =>
      `${idx + 1}. ${item.productName} (${item.sizeLabel}) × ${item.quantity} = ${formatNumber(
        item.unitPrice * item.quantity
      )} ${currency}`
  );
  return [
    `مرحباً متجر ${storeName}، أؤكد طلبي رقم *${order.orderNumber}*:`,
    `• الاسم: ${order.customer.fullName}`,
    `• الهاتف: ${order.customer.phone}`,
    `• المحافظة: ${order.customer.governorate}`,
    ...(paymentMethodLabel ? [`• طريقة الدفع: ${paymentMethodLabel}`] : []),
    `----------------`,
    ...lines,
    `----------------`,
    ...(order.discountAmount
      ? [`الخصم (${order.couponCode || ""}): -${formatNumber(order.discountAmount)} ${currency}`]
      : []),
    ...(order.giftWrap?.enabled
      ? [`تغليف هدية: ${formatNumber(order.giftWrap.fee)} ${currency}`]
      : []),
    `الشحن: ${
      order.shippingFee === 0
        ? "مجاني"
        : `${formatNumber(order.shippingFee)} ${currency}`
    }`,
    `الإجمالي المطلوب: *${formatNumber(order.total)} ${currency}*`,
  ].join("\n");
}

export function buildOrderTrackingWhatsAppMessage(
  order: Order,
  storeName: string,
  origin: string
): string {
  const trackUrl = `${origin}/track-order?id=${encodeURIComponent(order.orderNumber)}`;
  return [
    `مرحباً ${order.customer.fullName}،`,
    `تحديث بخصوص طلبك من متجر ${storeName} رقم *${order.orderNumber}*:`,
    `الحالة الحالية: *${ORDER_STATUS_LABELS[order.status]}*`,
    `يمكنك متابعة حالة طلبك مباشرة عبر الرابط التالي:`,
    trackUrl,
  ].join("\n");
}
