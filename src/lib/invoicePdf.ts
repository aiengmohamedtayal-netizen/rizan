import type { Order, StoreConfig } from "@/types/store";
import { formatNumber } from "@/lib/format";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatInvoiceDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("ar-EG", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

export function buildInvoiceHtml(order: Order, config: StoreConfig): string {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const logoSrc = config.logoImage
    ? config.logoImage.startsWith("data:") || config.logoImage.startsWith("http")
      ? config.logoImage
      : `${origin}${config.logoImage}`
    : `${origin}/images/rizan-arch-logo.png`;

  const minRows = 10;
  const emptyRowsCount = Math.max(0, minRows - order.items.length);

  const itemRowsHtml = order.items
    .map((item) => {
      const lineTotal = item.unitPrice * item.quantity;
      return `
        <tr>
          <td class="col-desc">${escapeHtml(item.productName)} <span class="item-size">(${escapeHtml(item.sizeLabel)})</span></td>
          <td class="col-num">${formatNumber(item.quantity)}</td>
          <td class="col-num">${formatNumber(item.unitPrice)} ${escapeHtml(config.currency)}</td>
          <td class="col-num bold">${formatNumber(lineTotal)} ${escapeHtml(config.currency)}</td>
        </tr>
      `;
    })
    .join("");

  const emptyRowsHtml = Array.from({ length: emptyRowsCount })
    .map(
      () => `
        <tr class="empty-row">
          <td>&nbsp;</td>
          <td></td>
          <td></td>
          <td></td>
        </tr>
      `
    )
    .join("");

  const shippingText =
    order.shippingFee === 0
      ? "مجاني"
      : `${formatNumber(order.shippingFee)} ${escapeHtml(config.currency)}`;

  const discountRowHtml =
    order.discountAmount && order.discountAmount > 0
      ? `<div class="subtotal-row">
            <span>الخصم${order.couponCode ? ` (${escapeHtml(order.couponCode)})` : ""}</span>
            <span class="subtotal-val">-${formatNumber(order.discountAmount)} ${escapeHtml(config.currency)}</span>
          </div>`
      : "";

  const giftWrapRowHtml = order.giftWrap?.enabled
    ? `<div class="subtotal-row">
            <span>تغليف هدية</span>
            <span class="subtotal-val">${formatNumber(order.giftWrap.fee)} ${escapeHtml(config.currency)}</span>
          </div>`
    : "";

  const storeContactLine = [
    config.whatsappNumber ? `واتساب: ${escapeHtml(config.whatsappNumber)}` : "",
    config.phoneNumber && config.phoneNumber !== config.whatsappNumber
      ? `هاتف: ${escapeHtml(config.phoneNumber)}`
      : "",
  ]
    .filter(Boolean)
    .join(" • ");

  const notesHtml = order.customer.notes
    ? `<div class="line-field">
          <span class="line-label">ملاحظات:</span>
          <span class="line-value">${escapeHtml(order.customer.notes)}</span>
        </div>`
    : "";

  const giftMessageHtml =
    order.giftWrap?.enabled && order.giftWrap.message
      ? `<div class="line-field">
            <span class="line-label">رسالة الإهداء:</span>
            <span class="line-value">${escapeHtml(order.giftWrap.message)}</span>
          </div>`
      : "";

  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <title>فاتورة ${escapeHtml(order.orderNumber)} — ${escapeHtml(config.storeName)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <style>
    @font-face {
      font-family: "Fun Line Arabic";
      src: url("${origin}/fonts/fun-line-arabic/Fun_Line_Arabic_DEMO_Bold_Italic.ttf") format("truetype");
      font-weight: 100 900;
      font-style: normal;
      font-display: swap;
    }
    @font-face {
      font-family: "Norsal";
      src: url("${origin}/fonts/norsal/Norsal_Light.otf") format("opentype");
      font-weight: 400;
      font-style: normal;
      font-display: swap;
    }
    @font-face {
      font-family: "Norsal";
      src: url("${origin}/fonts/norsal/Norsal_Medium.otf") format("opentype");
      font-weight: 600;
      font-style: normal;
      font-display: swap;
    }
    @font-face {
      font-family: "Norsal";
      src: url("${origin}/fonts/norsal/Norsal_SemiBold.otf") format("opentype");
      font-weight: 700;
      font-style: normal;
      font-display: swap;
    }

    @page {
      size: A4 portrait;
      margin: 0;
    }

    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }

    html, body {
      margin: 0;
      padding: 0;
      width: 210mm;
      min-height: 297mm;
      background: #F7F2EA;
      color: #10261E;
      font-family: "Norsal", "IBM Plex Sans Arabic", sans-serif;
      direction: rtl;
    }

    .invoice-page {
      width: 210mm;
      min-height: 297mm;
      background: #F7F2EA;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }

    /* Header Banner */
    .invoice-banner {
      background: #145242;
      color: #F7F2EA;
      padding: 22px 34px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 4px solid #D99B38;
      position: relative;
    }

    .invoice-banner::after {
      content: "";
      position: absolute;
      left: 0;
      right: 0;
      bottom: -8px;
      height: 2px;
      background: #145242;
    }

    .brand-block {
      display: flex;
      align-items: center;
      gap: 14px;
    }

    .brand-logo-img {
      height: 62px;
      width: auto;
      object-fit: contain;
    }

    .brand-text {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .brand-name {
      font-family: "Fun Line Arabic", "Norsal", sans-serif;
      font-size: 30px;
      line-height: 1.1;
      color: #F7F2EA;
      font-weight: 400;
    }

    .brand-tagline {
      font-size: 13px;
      color: #ECA43B;
      font-weight: 600;
    }

    .invoice-word {
      font-size: 34px;
      font-weight: 700;
      color: #F7F2EA;
      letter-spacing: 0.01em;
    }

    /* Main Content */
    .invoice-body {
      padding: 32px 34px 28px;
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 24px;
    }

    .info-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 22px;
    }

    .info-card {
      background: #EAE0CE;
      border: 1.5px solid #145242;
      border-radius: 10px;
      padding: 14px 18px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .info-card-title {
      font-size: 16px;
      font-weight: 700;
      color: #10261E;
      text-align: center;
      margin: 0 0 2px;
    }

    .line-field {
      display: flex;
      align-items: baseline;
      gap: 8px;
      font-size: 13px;
      color: #10261E;
    }

    .line-label {
      font-weight: 600;
      white-space: nowrap;
    }

    .line-value {
      flex: 1;
      border-bottom: 1px solid #4C635A;
      padding-bottom: 2px;
      min-height: 20px;
      font-weight: 600;
    }

    .box-field {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      font-size: 13px;
    }

    .box-value {
      flex: 1;
      background: #F7F2EA;
      border: 1px solid #145242;
      border-radius: 4px;
      padding: 4px 10px;
      min-height: 28px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 700;
      direction: ltr;
      font-family: "IBM Plex Sans Arabic", sans-serif;
    }

    /* Table */
    .items-table {
      width: 100%;
      border-collapse: collapse;
      background: #FBF8F2;
      border: 1px solid #CFC3AC;
    }

    .items-table thead th {
      background: #145242;
      color: #F7F2EA;
      font-size: 14px;
      font-weight: 700;
      padding: 11px 12px;
      border-left: 1px solid rgba(247, 242, 234, 0.25);
      border-bottom: 2.5px solid #D99B38;
      text-align: center;
    }

    .items-table thead th:last-child {
      border-left: none;
    }

    .items-table tbody td {
      padding: 9px 12px;
      font-size: 13px;
      border-bottom: 1px solid #D8CEB8;
      border-left: 1px solid #D8CEB8;
      height: 34px;
      color: #10261E;
    }

    .items-table tbody tr:nth-child(even) {
      background: #F5EFE3;
    }

    .items-table tbody td:last-child {
      border-left: none;
    }

    .col-desc {
      width: 52%;
      text-align: right;
      font-weight: 600;
    }

    .item-size {
      font-size: 11.5px;
      color: #4C635A;
      font-weight: 400;
      direction: ltr;
      display: inline-block;
    }

    .col-num {
      width: 16%;
      text-align: center;
      direction: ltr;
      unicode-bidi: plaintext;
      font-family: "IBM Plex Sans Arabic", sans-serif;
      font-variant-numeric: tabular-nums;
    }

    .col-num.bold {
      font-weight: 700;
    }

    /* Footer Summary */
    .summary-footer {
      margin-top: auto;
      padding-top: 12px;
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      gap: 24px;
    }

    .brand-footer-note {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .brand-footer-copy {
      font-size: 13px;
      line-height: 1.7;
      color: #10261E;
      font-weight: 600;
    }

    .totals-box {
      width: 280px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .subtotal-row {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 12px;
      font-size: 14px;
      font-weight: 700;
      color: #10261E;
    }

    .subtotal-val {
      flex: 1;
      text-align: left;
      border-bottom: 1.5px solid #4C635A;
      padding-bottom: 3px;
      direction: ltr;
      font-family: "IBM Plex Sans Arabic", sans-serif;
    }

    .grand-total-box {
      background: #145242;
      color: #F7F2EA;
      border: 2px solid #D99B38;
      padding: 10px 16px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 17px;
      font-weight: 700;
    }

    .grand-total-val {
      direction: ltr;
      font-family: "IBM Plex Sans Arabic", sans-serif;
      color: #F7F2EA;
    }

    .ltr-inline {
      direction: ltr;
      unicode-bidi: plaintext;
      font-family: "IBM Plex Sans Arabic", sans-serif;
      display: inline-block;
    }
  </style>
</head>
<body>
  <div class="invoice-page">
    <header class="invoice-banner">
      <div class="brand-block">
        <img class="brand-logo-img" src="${logoSrc}" alt="${escapeHtml(config.storeName)}" />
        <div class="brand-text">
          <div class="brand-name">${escapeHtml(config.storeName)}</div>
          <div class="brand-tagline">${escapeHtml(config.tagline)}</div>
        </div>
      </div>
      <div class="invoice-word">فاتورة</div>
    </header>

    <main class="invoice-body">
      <section class="info-grid">
        <div class="info-card">
          <h2 class="info-card-title">بيانات العميل</h2>
          <div class="line-field">
            <span class="line-label">الاسم:</span>
            <span class="line-value">${escapeHtml(order.customer.fullName)}</span>
          </div>
          <div class="line-field">
            <span class="line-label">رقم الجوال:</span>
            <span class="line-value"><span class="ltr-inline">${escapeHtml(order.customer.phone)}</span></span>
          </div>
          <div class="line-field">
            <span class="line-label">المحافظة:</span>
            <span class="line-value">${escapeHtml(order.customer.governorate)}</span>
          </div>
          <div class="line-field">
            <span class="line-label">العنوان:</span>
            <span class="line-value">${escapeHtml(order.customer.address)}</span>
          </div>
          ${notesHtml}
          ${giftMessageHtml}
        </div>

        <div class="info-card">
          <h2 class="info-card-title">بيانات الفاتورة</h2>
          <div class="box-field">
            <span class="line-label">رقم الفاتورة:</span>
            <span class="box-value">${escapeHtml(order.orderNumber)}</span>
          </div>
          <div class="box-field">
            <span class="line-label">التاريخ:</span>
            <span class="box-value">${escapeHtml(formatInvoiceDate(order.createdAt))}</span>
          </div>
        </div>
      </section>

      <table class="items-table">
        <thead>
          <tr>
            <th>البيان</th>
            <th>الكمية</th>
            <th>السعر</th>
            <th>الإجمالي</th>
          </tr>
        </thead>
        <tbody>
          ${itemRowsHtml}
          ${emptyRowsHtml}
        </tbody>
      </table>

      <section class="summary-footer">
        <div class="brand-footer-note">
          <svg width="46" height="58" viewBox="0 0 60 76" fill="none" aria-hidden="true">
            <path d="M30 72 C30 50, 32 30, 36 10" stroke="#7FA38F" stroke-width="1.8" stroke-linecap="round"/>
            <path d="M33 20 C22 18, 16 10, 22 4 C28 6, 33 12, 33 20 Z" stroke="#7FA38F" stroke-width="1.4" fill="#EAE0CE"/>
            <path d="M35 28 C46 26, 52 18, 46 12 C40 14, 35 20, 35 28 Z" stroke="#7FA38F" stroke-width="1.4" fill="#EAE0CE"/>
            <path d="M32 38 C20 36, 14 28, 20 22 C26 24, 31 30, 32 38 Z" stroke="#7FA38F" stroke-width="1.4" fill="#EAE0CE"/>
            <path d="M32 48 C44 46, 50 38, 44 32 C38 34, 33 40, 32 48 Z" stroke="#7FA38F" stroke-width="1.4" fill="#EAE0CE"/>
            <circle cx="44" cy="48" r="2.8" fill="#ECA43B"/>
            <circle cx="38" cy="54" r="2.4" fill="#ECA43B"/>
            <circle cx="23" cy="45" r="2.3" fill="#ECA43B"/>
          </svg>
          <div class="brand-footer-copy">
            <div>دار عطور عربية معاصرة</div>
            <div>${escapeHtml(config.storeName)} — ${escapeHtml(config.tagline)}</div>
            ${
              storeContactLine
                ? `<div style="margin-top:4px;font-size:11px;color:#145242;direction:ltr;unicode-bidi:plaintext;">${storeContactLine}</div>`
                : ""
            }
          </div>
        </div>

        <div class="totals-box">
          <div class="subtotal-row">
            <span>المجموع الفرعي</span>
            <span class="subtotal-val">${formatNumber(order.subtotal)} ${escapeHtml(config.currency)}</span>
          </div>
          ${discountRowHtml}
          ${giftWrapRowHtml}
          <div class="subtotal-row">
            <span>الشحن</span>
            <span class="subtotal-val">${shippingText}</span>
          </div>
          <div class="grand-total-box">
            <span>الإجمالي</span>
            <span class="grand-total-val">${formatNumber(order.total)} ${escapeHtml(config.currency)}</span>
          </div>
        </div>
      </section>
    </main>
  </div>
</body>
</html>`;
}

export async function printOrderInvoicePdf(
  order: Order,
  config: StoreConfig
): Promise<void> {
  const html = buildInvoiceHtml(order, config);
  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  iframe.style.opacity = "0";
  iframe.setAttribute("aria-hidden", "true");
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc || !iframe.contentWindow) {
    iframe.remove();
    throw new Error("تعذر تجهيز ملف الفاتورة للطباعة");
  }

  doc.open();
  doc.write(html);
  doc.close();

  await new Promise<void>((resolve) => {
    const win = iframe.contentWindow!;
    const finishLoad = async () => {
      try {
        if (doc.fonts?.ready) {
          await doc.fonts.ready;
        }
        const imgs = Array.from(doc.images);
        await Promise.all(
          imgs.map(
            (img) =>
              img.complete ||
              new Promise<void>((res) => {
                img.onload = () => res();
                img.onerror = () => res();
              })
          )
        );
      } catch {
        // Proceed even if font/image wait rejects
      }
      setTimeout(() => {
        win.focus();
        win.print();
        setTimeout(() => {
          iframe.remove();
        }, 1500);
        resolve();
      }, 180);
    };

    if (doc.readyState === "complete") {
      void finishLoad();
    } else {
      win.addEventListener("load", () => void finishLoad(), { once: true });
    }
  });
}
