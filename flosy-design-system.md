# Flosy (فلوسي) — Frontend Design System

> نظام التصميم الكامل للواجهة الأمامية لمشروع **فلوسي (Flosy)** لإدارة المصروفات الشخصية، مستخرج من الكود الفعلي في `client/`.

---

## 1. المبادئ الأساسية (Core Principles)

- **اللغة والاتجاه:** عربي مصري بالكامل (`lang="ar"`، `dir="rtl"`).
- **الوضوح المالي (Financial Clarity):** الأرقام والعملات تُعرض بتنسيق LTR وأرقام متساوية العرض (`tabular-nums lining-nums`) لضمان محاذاة دقيقة وسهولة القراءة.
- **الهدوء البصري (Low-Noise Surfaces):** ألوان داكنة فحمية هادئة (Neutral Charcoal) في الوضع الليلي، وألوان دافئة ناعمة (Warm-Neutral Canvas) في الوضع النهاري.
- **الاعتمادية وإتاحة الوصول (Accessibility & Motion):** دعم كامل لـ `prefers-reduced-motion` وتركيز لوحة المفاتيح (`focus-ring`) وتوافق مع شاشات الموبايل (Capacitor Android/iOS Safe Areas).

---

## 2. التقنيات والأدوات (Tech Stack)

- **الإطار:** React 19 + TypeScript + Vite
- **التنسيق:** Tailwind CSS v4 (`@tailwindcss/vite`) + متغيرات CSS (`@theme inline`)
- **مكتبة المكونات:** shadcn/ui (نمط `new-york`، اللون الأساسي `neutral`) معتمدة على Radix UI
- **الأيقونات:** `lucide-react`
- **الرسوم البيانية:** `recharts`
- **الحركة:** `framer-motion` + CSS transitions
- **التنبيهات:** `sonner`
- **التوجيه:** `wouter`

---

## 3. الهوية البصرية والشعار (Brand Identity)

- **اسم التطبيق:** `فلوسي`
- **الشعار اللفظي (Tagline):** `خلّي كل جنيه له قيمة`
- **الأيقونة ([`BrandLogo`](file:///home/antigravity/aiengmohamedtayal-netizen/flosy/client/src/components/BrandLogo.tsx)):**
  - شكل مربع بحواف دائرية (`rx="22"` داخل `72×72`) بخلفية داكنة `#10203d` وتدرج أزرق أساسي:
    - `#5f9dff` → `#347be8` (58%) → `#1f56b5`
  - حرف **"ف"** أبيض في المنتصف بخط `IBM Plex Sans Arabic` (`font-size: 34`, `font-weight: 700`).
  - ورقة نبات خضراء نعناعية (`#72e3c1` مع ضلع `#3f9f81`) في الزاوية العلوية اليمنى رمزاً للنمو والادخار.
- **الأحجام:**
  - `compact`: `28×28px` (`h-7 w-7`) + نص `text-sm`
  - `inline` (الافتراضي): `40×40px` (`h-10 w-10`) + نص `text-2xl`
  - `stacked`: `78×78px` (`sm:88×88px`) + نص `23px`

---

## 4. لوحة الألوان (Color Tokens)

### أ) الوضع الداكن — Dark Mode (الافتراضي `:root`)

| الدور (Token) | القيمة | الاستخدام |
|---|---|---|
| `--background` | `#141619` | الخلفية الرئيسية للتطبيق |
| `--foreground` | `#f0efec` | لون النص الأساسي |
| `--surface` | `#191c20` | السطح العام الثانوي |
| `--surface-subtle` | `#17191c` | حقول الإدخال والبطاقات الهادئة |
| `--surface-elevated` | `#20242a` | الشريط الجانبي والهيدر وشريط الموبايل |
| `--card` | `#1c1f23` | خلفية البطاقات الرئيسية (`.finance-card`) |
| `--card-foreground` | `#f0efec` | نص البطاقات |
| `--popover` | `#252a30` | القوائم المنبثقة والـ Popovers |
| `--popover-foreground` | `#f0efec` | نص القوائم المنبثقة |
| `--primary` | `#5876b8` | اللون الأساسي للأزرار والعناصر الفعّالة |
| `--primary-foreground` | `#ffffff` | نص فوق اللون الأساسي |
| `--secondary` | `#2a3037` | الأزرار والأسطح الثانوية |
| `--secondary-foreground` | `#e6e5e1` | نص العناصر الثانوية |
| `--muted` | `#25292e` | الخلفيات الخافتة |
| `--muted-foreground` | `#a4a8af` | النصوص الفرعية والتوضيحية |
| `--accent` | `#273750` | خلفية التمييز / الـ Hover الخفيف |
| `--accent-foreground` | `#dce7fb` | نص التمييز |
| `--success` | `#59ae83` | الدخل / النجاح / الحالة الإيجابية |
| `--success-foreground` | `#e7f7ed` | نص حالات النجاح |
| `--warning` | `#d1a34e` | التنبيهات واقتراب حد الميزانية |
| `--warning-foreground` | `#fff5dd` | نص التنبيهات |
| `--destructive` | `#d36f6f` | الحذف / الأخطاء / تجاوز الميزانية |
| `--destructive-foreground` | `#fff0f0` | نص الأخطاء |
| `--info` | `#7895c6` | المعلومات التوضيحية |
| `--info-foreground` | `#eaf1ff` | نص المعلومات |
| `--border` | `rgba(232, 230, 224, 0.11)` | الحدود القياسية |
| `--border-subtle` | `rgba(232, 230, 224, 0.07)` | الحدود الخفيفة للفواصل |
| `--input` | `#252a30` | خلفية حقول الإدخال |
| `--ring` | `#91a9da` | حلقة التركيز (Focus Ring) |

### ب) الوضع الفاتح — Light Mode (`:root:not(.dark)`)

| الدور (Token) | القيمة |
|---|---|
| `--background` | `#f7f6f2` |
| `--foreground` | `#22262b` |
| `--surface` | `#f0efeb` |
| `--surface-subtle` | `#f5f4f0` |
| `--surface-elevated` | `#ffffff` |
| `--card` | `#fcfcfa` |
| `--card-foreground` | `#22262b` |
| `--popover` | `#ffffff` |
| `--popover-foreground` | `#22262b` |
| `--primary` | `#d8e1f0` |
| `--primary-foreground` | `#26364d` |
| `--secondary` | `#e9e8e3` |
| `--secondary-foreground` | `#34393f` |
| `--muted` | `#edebe6` |
| `--muted-foreground` | `#68717c` |
| `--accent` | `#e7edf7` |
| `--accent-foreground` | `#3f588c` |
| `--success` | `#dcefe4` |
| `--success-foreground` | `#245c42` |
| `--warning` | `#f3e4c8` |
| `--warning-foreground` | `#704c0c` |
| `--destructive` | `#f5dddd` |
| `--destructive-foreground` | `#813737` |
| `--info` | `#e0e9f7` |
| `--info-foreground` | `#36578b` |
| `--border` | `#dedcd5` |
| `--border-subtle` | `#e9e7e0` |
| `--input` | `#d6d5ce` |
| `--ring` | `#5976af` |

### ج) ألوان الرسوم البيانية (Charts)

| المتغير | الوضع الداكن | الوضع الفاتح |
|---|---|---|
| `--chart-primary` | `#7895c6` | `#5478ad` |
| `--chart-positive` | `#59ae83` | `#3e8b63` |
| `--chart-axis` | `#9aa1aa` | `#6d7580` |

---

## 5. الخطوط والطباعة (Typography)

- **الخط الأساسي:** `"IBM Plex Sans Arabic", ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`
- **الأوزان المحملة (Google Fonts):** `400`, `500`, `600`, `700`
- **تنعيم النص:** `-webkit-font-smoothing: antialiased; text-rendering: optimizeLegibility;`

### فئات الأرقام والعملات (RTL Finance Helpers)
- `.finance-numbers`:
  ```css
  direction: ltr;
  unicode-bidi: plaintext;
  font-variant-numeric: tabular-nums lining-nums;
  letter-spacing: -0.02em;
  ```
- `.currency-ltr`: `direction: ltr; unicode-bidi: isolate; white-space: nowrap;`
- `.money-display`: `display: inline-flex; align-items: baseline; justify-content: flex-end; min-width: 0;`

---

## 6. الزوايا والظلال (Radius & Elevation)

### أ) أنصاف الأقطار (Border Radius)
- `--radius-sm`: `0.25rem` (`4px`)
- `--radius-md`: `0.5rem` (`8px`)
- `--radius-lg`: `0.75rem` (`12px`)
- `--radius-xl`: `1rem` (`16px`)

### ب) البطاقات والأسطح الجاهزة
- **`.finance-card`**:
  - `border: 1px solid var(--border)`
  - `background: var(--card)`
  - `box-shadow: 0 1px 2px rgba(16, 20, 26, 0.12), 0 8px 24px rgba(16, 20, 26, 0.04)`
- **`.finance-card-soft`**: `border: 1px solid var(--border-subtle); background: var(--surface-subtle);`
- **`.field-surface`**: حقل إدخال بحدود `var(--border)` وخلفية `var(--surface-subtle)`، ويتغير لون الحدود عند التركيز إلى `var(--ring)`.
- **`.interactive-surface`**: سطح قابل للنقر بخلفية `var(--surface-subtle)` ويتحول عند الـ Hover إلى `var(--secondary)`.
- **`.focus-ring:focus-visible`**: `outline: 2px solid var(--ring); outline-offset: 3px;`

---

## 7. الحركة والتفاعل (Motion & Micro-interactions)

- **منحنى الحركة المعتمد:** `cubic-bezier(0.23, 1, 0.32, 1)` (Ease-out سريع وسلس).
- **`.pressable`**:
  - انتقال لمدة `160ms` للتحول والألوان.
  - عند الضغط (`:active`): `transform: scale(0.97)`.
- **`.sheet-enter`**:
  - دخول اللوحات السفلية (Bottom Sheets) لمدة `250ms` من `translateY(28px)` + `opacity: 0` إلى `0` + `1`.
- **شاشة التحميل ([`AppLoadingScreen`](file:///home/antigravity/aiengmohamedtayal-netizen/flosy/client/src/components/AppLoadingScreen.tsx))**:
  - `.app-loading-logo`: نبض لطيف لمدة `1.8s`.
  - `.app-loading-orbit`: حلقة دوران `30×30px` بلون `--primary` وبداخلها نقطة بلون `--success`.
- **احترام تفضيل تقليل الحركة:**
  - تحت `@media (prefers-reduced-motion: reduce)` يتم تعطيل جميع الحركات والانتقالات تلقائياً (`0.01ms`).

---

## 8. هيكل التخطيط والتنقل (Layout & Navigation)

- **سطح المكتب (`lg:` ≥ 1024px):**
  - شريط جانبي ثابت على اليمين (`.app-sidebar`) بعرض `258px`، بخلفية `--surface-elevated` وحدود يسرى `--border-subtle`.
  - أقسام القائمة:
    1. **نظرة عامة:** نظرة عامة (`/`)، المصروفات (`/transactions`)، الميزانية (`/budget`)، التحليلات (`/analytics`)، الرؤى (`/insights`)، المساعد الذكي (`/ai`).
    2. **إدارة:** الدخل (`/income`)، المصروفات المتكررة (`/recurring`)، الإعدادات (`/settings`)، ولوحة الإدارة (`/admin` للمشرفين فقط).
- **الموبايل (`< 1024px`):**
  - شريط تنقل سفلي ثابت (`.app-mobile-nav`) بارتفاع أدنى `4.25rem` مع دعم `env(safe-area-inset-bottom)`.
  - زر إضافة سريعة (Quick Add) + قائمة "المزيد" عبر [`MobileMoreSheet`](file:///home/antigravity/aiengmohamedtayal-netizen/flosy/client/src/components/MobileMoreSheet.tsx).
- **دعم RTL للأيقونات والمفاتيح:**
  - `.rtl-icon`: `transform: scaleX(-1)` لعكس أسهم الاتجاه.
  - `.rtl-switch-thumb`: تحريك مفتاح التبديل لليسار (`translateX(-1.25rem)`) عند التفعيل.

---

## 9. مكونات واجهة المستخدم (UI Components Inventory)

### أ) المكونات الأساسية (`client/src/components/ui/`)
`accordion`, `alert`, `alert-dialog`, `aspect-ratio`, `avatar`, `badge`, `breadcrumb`, `button`, `button-group`, `calendar`, `card`, `carousel`, `chart`, `checkbox`, `collapsible`, `command`, `context-menu`, `dialog`, `drawer`, `dropdown-menu`, `empty`, `field`, `form`, `hover-card`, `input`, `input-group`, `input-otp`, `item`, `kbd`, `label`, `menubar`, `navigation-menu`, `pagination`, `popover`, `progress`, `radio-group`, `resizable`, `scroll-area`, `select`, `separator`, `sheet`, `sidebar`, `skeleton`, `slider`, `sonner`, `spinner`, `switch`, `table`, `tabs`, `textarea`, `toggle`, `toggle-group`, `tooltip`.

### ب) مكونات التطبيق (`client/src/components/`)
- [`DashboardLayout`](file:///home/antigravity/aiengmohamedtayal-netizen/flosy/client/src/components/DashboardLayout.tsx) & [`DashboardLayoutSkeleton`](file:///home/antigravity/aiengmohamedtayal-netizen/flosy/client/src/components/DashboardLayoutSkeleton.tsx)
- [`BrandLogo`](file:///home/antigravity/aiengmohamedtayal-netizen/flosy/client/src/components/BrandLogo.tsx) & [`AppLoadingScreen`](file:///home/antigravity/aiengmohamedtayal-netizen/flosy/client/src/components/AppLoadingScreen.tsx)
- [`QuickAddExpense`](file:///home/antigravity/aiengmohamedtayal-netizen/flosy/client/src/components/QuickAddExpense.tsx) & [`MobileMoreSheet`](file:///home/antigravity/aiengmohamedtayal-netizen/flosy/client/src/components/MobileMoreSheet.tsx)
- [`FinanceManagementViews`](file:///home/antigravity/aiengmohamedtayal-netizen/flosy/client/src/components/FinanceManagementViews.tsx) & [`SettingsView`](file:///home/antigravity/aiengmohamedtayal-netizen/flosy/client/src/components/SettingsView.tsx)
- [`AIChatBox`](file:///home/antigravity/aiengmohamedtayal-netizen/flosy/client/src/components/AIChatBox.tsx)
- [`CustomerReviewCard`](file:///home/antigravity/aiengmohamedtayal-netizen/flosy/client/src/components/CustomerReviewCard.tsx) & [`PublicReviews`](file:///home/antigravity/aiengmohamedtayal-netizen/flosy/client/src/components/PublicReviews.tsx)
- [`AdminUsersSection`](file:///home/antigravity/aiengmohamedtayal-netizen/flosy/client/src/components/AdminUsersSection.tsx) & [`AdminReviewsSection`](file:///home/antigravity/aiengmohamedtayal-netizen/flosy/client/src/components/AdminReviewsSection.tsx)
