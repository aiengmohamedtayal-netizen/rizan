-- ============================================================================
-- Rizan (ريزان) Perfume E-Commerce — Production PostgreSQL Schema (Supabase)
-- Includes: Normalized Tables, Strict RLS, Atomic place_order RPC,
--           Stock Restoration Trigger, Public Tracking RPC, Storage Bucket.
-- ============================================================================

-- 1. Admin Users Table & Helper
CREATE TABLE IF NOT EXISTS public.admin_users (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admin_users WHERE user_id = auth.uid()
  );
$$;

CREATE POLICY "Admins can view admin_users"
  ON public.admin_users FOR SELECT
  TO authenticated
  USING (public.is_admin());

-- 2. Store Configuration (Public Storefront Settings Only — NO secrets/PINs)
CREATE TABLE IF NOT EXISTS public.store_config (
  id text PRIMARY KEY DEFAULT 'main',
  store_name text NOT NULL DEFAULT 'ريزان',
  tagline text NOT NULL DEFAULT 'لكل عطر قصة',
  logo_letter text NOT NULL DEFAULT 'ر',
  logo_image text NOT NULL DEFAULT '/images/rizan-arch-logo.png',
  accent_color text NOT NULL DEFAULT '#145242',
  announcement_active boolean NOT NULL DEFAULT true,
  announcement_text text NOT NULL DEFAULT 'شحن مجاني للطلبات فوق الحد المحدد — تصفح أحدث الإصدارات العطرية',
  hero_title text NOT NULL DEFAULT 'عطور فاخرة تُصاغ بهدوء وتُحفر في الذاكرة',
  hero_subtitle text NOT NULL DEFAULT 'دار عطور عربية معاصرة تجمع بين نقاء الزيوت العطرية وأصالة العود والعنبر والمسك في توليفات متوازنة تدوم طويلاً.',
  hero_primary_cta text NOT NULL DEFAULT 'تصفح المتجر',
  hero_secondary_cta text NOT NULL DEFAULT 'قصة الدار',
  hero_image text NOT NULL DEFAULT '/images/rizan-hero.webp',
  story_title text NOT NULL DEFAULT 'حرفية صناعة العطر',
  story_paragraph1 text NOT NULL DEFAULT 'نؤمن بأن العطر ليس مجرد رائحة، بل توقيع شخصي يعكس ذوقك وحضورك في كل لحظة.',
  story_paragraph2 text NOT NULL DEFAULT 'نختار كل مكوّن بعناية فائقة لنقدم لك تجربة عطرية استثنائية تليق بذوقك الرفيع في كل مناسبة.',
  story_highlights jsonb NOT NULL DEFAULT '[]'::jsonb,
  footer_description text NOT NULL DEFAULT 'دار ريزان للعطور الفاخرة — توليفات عربية وعالمية مختارة بعناية لتمنحك حضوراً لا يُنسى.',
  whatsapp_number text NOT NULL DEFAULT '',
  phone_number text NOT NULL DEFAULT '',
  instagram_url text NOT NULL DEFAULT '',
  tiktok_url text NOT NULL DEFAULT '',
  copyright_text text NOT NULL DEFAULT 'جميع الحقوق محفوظة لمتجر ريزان للعطور',
  default_theme text NOT NULL DEFAULT 'light' CHECK (default_theme IN ('dark', 'light')),
  currency text NOT NULL DEFAULT 'ج.م',
  flat_shipping_rate numeric(10, 2) NOT NULL DEFAULT 60 CHECK (flat_shipping_rate >= 0),
  free_shipping_threshold numeric(10, 2) NOT NULL DEFAULT 1500 CHECK (free_shipping_threshold >= 0),
  gift_wrap_fee numeric(10, 2) NOT NULL DEFAULT 50 CHECK (gift_wrap_fee >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.store_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can read store_config"
  ON public.store_config FOR SELECT
  USING (true);

CREATE POLICY "Admins can manage store_config"
  ON public.store_config FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

INSERT INTO public.store_config (id)
VALUES ('main')
ON CONFLICT (id) DO NOTHING;

-- 3. Categories
CREATE TABLE IF NOT EXISTS public.categories (
  id text PRIMARY KEY,
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  sort_order integer NOT NULL DEFAULT 0,
  visible boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can read visible categories"
  ON public.categories FOR SELECT
  USING (visible = true OR public.is_admin());

CREATE POLICY "Admins can manage categories"
  ON public.categories FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 4. Products & Variants
CREATE TABLE IF NOT EXISTS public.products (
  id text PRIMARY KEY,
  name text NOT NULL,
  subtitle text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  category_id text REFERENCES public.categories(id) ON DELETE SET NULL,
  concentration text NOT NULL DEFAULT 'Eau de Parfum',
  gender text NOT NULL DEFAULT 'unisex' CHECK (gender IN ('men', 'women', 'unisex')),
  notes jsonb NOT NULL DEFAULT '{"top":[],"heart":[],"base":[]}'::jsonb,
  performance jsonb,
  main_image text NOT NULL DEFAULT '',
  gallery jsonb NOT NULL DEFAULT '[]'::jsonb,
  featured boolean NOT NULL DEFAULT false,
  published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.product_variants (
  id text PRIMARY KEY,
  product_id text NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  size_label text NOT NULL,
  price numeric(10, 2) NOT NULL CHECK (price >= 0),
  compare_at_price numeric(10, 2) CHECK (compare_at_price IS NULL OR compare_at_price >= 0),
  stock integer NOT NULL DEFAULT 0 CHECK (stock >= 0)
);

CREATE INDEX IF NOT EXISTS idx_products_category ON public.products(category_id);
CREATE INDEX IF NOT EXISTS idx_variants_product ON public.product_variants(product_id);

ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can read published products"
  ON public.products FOR SELECT
  USING (published = true OR public.is_admin());

CREATE POLICY "Admins can manage products"
  ON public.products FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Public can read variants of published products"
  ON public.product_variants FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = product_variants.product_id AND (p.published = true OR public.is_admin())
    )
  );

CREATE POLICY "Admins can manage product_variants"
  ON public.product_variants FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 5. Coupons
CREATE TABLE IF NOT EXISTS public.coupons (
  id text PRIMARY KEY,
  code text NOT NULL UNIQUE,
  type text NOT NULL CHECK (type IN ('percent', 'fixed')),
  value numeric(10, 2) NOT NULL CHECK (value > 0),
  min_order_amount numeric(10, 2) NOT NULL DEFAULT 0 CHECK (min_order_amount >= 0),
  active boolean NOT NULL DEFAULT true,
  expires_at date,
  usage_count integer NOT NULL DEFAULT 0 CHECK (usage_count >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage coupons"
  ON public.coupons FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Public coupon validation RPC (does not leak full coupon list)
CREATE OR REPLACE FUNCTION public.validate_coupon_code(
  p_code text,
  p_subtotal numeric
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_coupon public.coupons%ROWTYPE;
  v_discount numeric := 0;
BEGIN
  SELECT * INTO v_coupon
  FROM public.coupons
  WHERE upper(code) = upper(trim(p_code))
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('valid', false, 'error', 'كود الخصم غير صحيح');
  END IF;

  IF NOT v_coupon.active THEN
    RETURN jsonb_build_object('valid', false, 'error', 'كود الخصم غير مفعّل حالياً');
  END IF;

  IF v_coupon.expires_at IS NOT NULL AND CURRENT_DATE > v_coupon.expires_at THEN
    RETURN jsonb_build_object('valid', false, 'error', 'انتهت صلاحية كود الخصم');
  END IF;

  IF v_coupon.min_order_amount > 0 AND p_subtotal < v_coupon.min_order_amount THEN
    RETURN jsonb_build_object(
      'valid', false,
      'error', 'الحد الأدنى لاستخدام الكود هو ' || v_coupon.min_order_amount::text
    );
  END IF;

  IF v_coupon.type = 'percent' THEN
    v_discount := LEAST(p_subtotal, ROUND((p_subtotal * v_coupon.value) / 100.0));
  ELSE
    v_discount := LEAST(p_subtotal, GREATEST(0, v_coupon.value));
  END IF;

  RETURN jsonb_build_object(
    'valid', true,
    'discountAmount', v_discount,
    'coupon', jsonb_build_object(
      'id', v_coupon.id,
      'code', v_coupon.code,
      'type', v_coupon.type,
      'value', v_coupon.value,
      'minOrderAmount', v_coupon.min_order_amount
    )
  );
END;
$$;

-- 6. Orders & Order Items
CREATE SEQUENCE IF NOT EXISTS public.order_number_seq START 1001;

CREATE TABLE IF NOT EXISTS public.orders (
  id text PRIMARY KEY,
  order_number text NOT NULL UNIQUE,
  customer_name text NOT NULL,
  customer_phone text NOT NULL,
  customer_governorate text NOT NULL,
  customer_address text NOT NULL,
  customer_notes text,
  subtotal numeric(10, 2) NOT NULL CHECK (subtotal >= 0),
  discount_amount numeric(10, 2) NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
  coupon_code text,
  gift_wrap_enabled boolean NOT NULL DEFAULT false,
  gift_wrap_fee numeric(10, 2) NOT NULL DEFAULT 0 CHECK (gift_wrap_fee >= 0),
  gift_wrap_message text,
  shipping_fee numeric(10, 2) NOT NULL DEFAULT 0 CHECK (shipping_fee >= 0),
  total numeric(10, 2) NOT NULL CHECK (total >= 0),
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'preparing', 'shipped', 'completed', 'cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.order_items (
  id text PRIMARY KEY,
  order_id text NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id text NOT NULL,
  variant_id text NOT NULL,
  product_name text NOT NULL,
  size_label text NOT NULL,
  unit_price numeric(10, 2) NOT NULL CHECK (unit_price >= 0),
  quantity integer NOT NULL CHECK (quantity > 0),
  image text NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_orders_created_at ON public.orders(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_number ON public.orders(order_number);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON public.order_items(order_id);

ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;

-- Strict PII protection: only authenticated admins can read/update/delete orders
CREATE POLICY "Admins can manage orders"
  ON public.orders FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can manage order_items"
  ON public.order_items FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Atomic Server-Side Order Creation RPC
-- Validates stock, computes authoritative prices/coupons/shipping, deducts stock, generates ORD-1001+
CREATE OR REPLACE FUNCTION public.place_order(
  p_customer jsonb,
  p_items jsonb,
  p_coupon_code text DEFAULT NULL,
  p_gift_wrap_enabled boolean DEFAULT false,
  p_gift_wrap_message text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_cfg public.store_config%ROWTYPE;
  v_item jsonb;
  v_variant public.product_variants%ROWTYPE;
  v_product public.products%ROWTYPE;
  v_qty integer;
  v_subtotal numeric := 0;
  v_discount numeric := 0;
  v_applied_coupon text := NULL;
  v_coupon public.coupons%ROWTYPE;
  v_discounted_subtotal numeric := 0;
  v_gift_fee numeric := 0;
  v_shipping numeric := 0;
  v_total numeric := 0;
  v_order_id text;
  v_order_num text;
  v_now timestamptz := now();
  v_items_out jsonb := '[]'::jsonb;
  v_customer_name text := trim(COALESCE(p_customer->>'fullName', ''));
  v_customer_phone text := trim(COALESCE(p_customer->>'phone', ''));
  v_customer_gov text := trim(COALESCE(p_customer->>'governorate', ''));
  v_customer_addr text := trim(COALESCE(p_customer->>'address', ''));
  v_customer_notes text := NULLIF(trim(COALESCE(p_customer->>'notes', '')), '');
BEGIN
  IF v_customer_name = '' OR v_customer_phone = '' OR v_customer_gov = '' OR v_customer_addr = '' THEN
    RAISE EXCEPTION 'يرجى استكمال جميع بيانات الشحن المطلوبة';
  END IF;

  IF jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'السلة فارغة';
  END IF;

  SELECT * INTO v_cfg FROM public.store_config WHERE id = 'main';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'إعدادات المتجر غير مهيأة';
  END IF;

  v_order_id := 'ord_' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 10);
  v_order_num := 'ORD-' || nextval('public.order_number_seq')::text;

  -- First pass: lock variants, verify published + stock, calculate authoritative subtotal
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_qty := COALESCE((v_item->>'quantity')::integer, 0);
    IF v_qty <= 0 THEN
      RAISE EXCEPTION 'كمية غير صالحة لأحد المنتجات';
    END IF;

    SELECT * INTO v_variant
    FROM public.product_variants
    WHERE id = (v_item->>'variantId') AND product_id = (v_item->>'productId')
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'أحد المنتجات المختارة غير متوفر حالياً';
    END IF;

    SELECT * INTO v_product
    FROM public.products
    WHERE id = v_variant.product_id AND published = true;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'أحد المنتجات غير متاح للبيع حالياً';
    END IF;

    IF v_variant.stock < v_qty THEN
      RAISE EXCEPTION 'الكمية المطلوبة من % (%) غير متوفرة في المخزون (المتبقي: %)',
        v_product.name, v_variant.size_label, v_variant.stock;
    END IF;

    v_subtotal := v_subtotal + (v_variant.price * v_qty);
  END LOOP;

  -- Coupon validation & usage increment
  IF p_coupon_code IS NOT NULL AND trim(p_coupon_code) <> '' THEN
    SELECT * INTO v_coupon
    FROM public.coupons
    WHERE upper(code) = upper(trim(p_coupon_code))
      AND active = true
      AND (expires_at IS NULL OR CURRENT_DATE <= expires_at)
      AND (min_order_amount <= 0 OR v_subtotal >= min_order_amount)
    FOR UPDATE;

    IF FOUND THEN
      IF v_coupon.type = 'percent' THEN
        v_discount := LEAST(v_subtotal, ROUND((v_subtotal * v_coupon.value) / 100.0));
      ELSE
        v_discount := LEAST(v_subtotal, GREATEST(0, v_coupon.value));
      END IF;
      v_applied_coupon := v_coupon.code;
      UPDATE public.coupons SET usage_count = usage_count + 1 WHERE id = v_coupon.id;
    END IF;
  END IF;

  v_discounted_subtotal := GREATEST(0, v_subtotal - v_discount);
  v_gift_fee := CASE WHEN p_gift_wrap_enabled THEN COALESCE(v_cfg.gift_wrap_fee, 0) ELSE 0 END;
  v_shipping := CASE
    WHEN v_cfg.free_shipping_threshold > 0 AND v_discounted_subtotal >= v_cfg.free_shipping_threshold THEN 0
    ELSE v_cfg.flat_shipping_rate
  END;
  v_total := v_discounted_subtotal + v_gift_fee + v_shipping;

  INSERT INTO public.orders (
    id, order_number,
    customer_name, customer_phone, customer_governorate, customer_address, customer_notes,
    subtotal, discount_amount, coupon_code,
    gift_wrap_enabled, gift_wrap_fee, gift_wrap_message,
    shipping_fee, total, status, created_at, updated_at
  ) VALUES (
    v_order_id, v_order_num,
    v_customer_name, v_customer_phone, v_customer_gov, v_customer_addr, v_customer_notes,
    v_subtotal, v_discount, v_applied_coupon,
    p_gift_wrap_enabled, v_gift_fee, NULLIF(trim(COALESCE(p_gift_wrap_message, '')), ''),
    v_shipping, v_total, 'new', v_now, v_now
  );

  -- Second pass: insert order_items and deduct stock
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_qty := (v_item->>'quantity')::integer;
    SELECT * INTO v_variant FROM public.product_variants WHERE id = (v_item->>'variantId');
    SELECT * INTO v_product FROM public.products WHERE id = v_variant.product_id;

    UPDATE public.product_variants
    SET stock = stock - v_qty
    WHERE id = v_variant.id;

    INSERT INTO public.order_items (
      id, order_id, product_id, variant_id, product_name, size_label, unit_price, quantity, image
    ) VALUES (
      'oi_' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 10),
      v_order_id, v_product.id, v_variant.id, v_product.name, v_variant.size_label,
      v_variant.price, v_qty, v_product.main_image
    );

    v_items_out := v_items_out || jsonb_build_object(
      'productId', v_product.id,
      'variantId', v_variant.id,
      'productName', v_product.name,
      'sizeLabel', v_variant.size_label,
      'unitPrice', v_variant.price,
      'quantity', v_qty,
      'image', v_product.main_image
    );
  END LOOP;

  RETURN jsonb_build_object(
    'id', v_order_id,
    'orderNumber', v_order_num,
    'customer', jsonb_build_object(
      'fullName', v_customer_name,
      'phone', v_customer_phone,
      'governorate', v_customer_gov,
      'address', v_customer_addr,
      'notes', v_customer_notes
    ),
    'items', v_items_out,
    'subtotal', v_subtotal,
    'discountAmount', CASE WHEN v_discount > 0 THEN v_discount ELSE NULL END,
    'couponCode', v_applied_coupon,
    'giftWrap', CASE WHEN p_gift_wrap_enabled THEN jsonb_build_object(
      'enabled', true,
      'fee', v_gift_fee,
      'message', NULLIF(trim(COALESCE(p_gift_wrap_message, '')), '')
    ) ELSE NULL END,
    'shippingFee', v_shipping,
    'total', v_total,
    'status', 'new',
    'createdAt', v_now,
    'updatedAt', v_now
  );
END;
$$;

-- Trigger: Restore stock automatically when an order is marked 'cancelled'
CREATE OR REPLACE FUNCTION public.handle_order_status_stock()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF OLD.status <> 'cancelled' AND NEW.status = 'cancelled' THEN
    UPDATE public.product_variants pv
    SET stock = pv.stock + oi.quantity
    FROM public.order_items oi
    WHERE oi.order_id = NEW.id AND pv.id = oi.variant_id;
  ELSIF OLD.status = 'cancelled' AND NEW.status <> 'cancelled' THEN
    UPDATE public.product_variants pv
    SET stock = GREATEST(0, pv.stock - oi.quantity)
    FROM public.order_items oi
    WHERE oi.order_id = NEW.id AND pv.id = oi.variant_id;
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_order_status_stock ON public.orders;
CREATE TRIGGER trg_order_status_stock
  BEFORE UPDATE OF status ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_order_status_stock();

-- Public Order Tracking RPC (requires BOTH order_number AND full normalized phone number to protect customer PII)
CREATE OR REPLACE FUNCTION public.track_order_public(
  p_order_number text,
  p_phone text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_ord public.orders%ROWTYPE;
  v_items jsonb;
  v_input_digits text := regexp_replace(
    translate(COALESCE(p_phone, ''), '٠١٢٣٤٥٦٧٨٩', '0123456789'),
    '\D',
    '',
    'g'
  );
  v_ord_digits text;
BEGIN
  IF v_input_digits LIKE '0020%' THEN
    v_input_digits := substr(v_input_digits, 4);
  ELSIF v_input_digits LIKE '20%' AND length(v_input_digits) = 12 THEN
    v_input_digits := substr(v_input_digits, 2);
  END IF;

  IF length(v_input_digits) < 10 THEN
    RETURN NULL;
  END IF;

  SELECT * INTO v_ord
  FROM public.orders
  WHERE upper(order_number) = upper(trim(p_order_number))
     OR upper(replace(order_number, 'ORD-', '')) = upper(replace(trim(p_order_number), 'ORD-', ''))
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  v_ord_digits := regexp_replace(
    translate(COALESCE(v_ord.customer_phone, ''), '٠١٢٣٤٥٦٧٨٩', '0123456789'),
    '\D',
    '',
    'g'
  );
  IF v_ord_digits LIKE '0020%' THEN
    v_ord_digits := substr(v_ord_digits, 4);
  ELSIF v_ord_digits LIKE '20%' AND length(v_ord_digits) = 12 THEN
    v_ord_digits := substr(v_ord_digits, 2);
  END IF;

  IF v_ord_digits <> v_input_digits THEN
    RETURN NULL;
  END IF;

  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'productId', product_id,
    'variantId', variant_id,
    'productName', product_name,
    'sizeLabel', size_label,
    'unitPrice', unit_price,
    'quantity', quantity,
    'image', image
  )), '[]'::jsonb)
  INTO v_items
  FROM public.order_items
  WHERE order_id = v_ord.id;

  RETURN jsonb_build_object(
    'id', v_ord.id,
    'orderNumber', v_ord.order_number,
    'customer', jsonb_build_object(
      'fullName', v_ord.customer_name,
      'phone', v_ord.customer_phone,
      'governorate', v_ord.customer_governorate,
      'address', v_ord.customer_address,
      'notes', v_ord.customer_notes
    ),
    'items', v_items,
    'subtotal', v_ord.subtotal,
    'discountAmount', CASE WHEN v_ord.discount_amount > 0 THEN v_ord.discount_amount ELSE NULL END,
    'couponCode', v_ord.coupon_code,
    'giftWrap', CASE WHEN v_ord.gift_wrap_enabled THEN jsonb_build_object(
      'enabled', true,
      'fee', v_ord.gift_wrap_fee,
      'message', v_ord.gift_wrap_message
    ) ELSE NULL END,
    'shippingFee', v_ord.shipping_fee,
    'total', v_ord.total,
    'status', v_ord.status,
    'createdAt', v_ord.created_at,
    'updatedAt', v_ord.updated_at
  );
END;
$$;

-- 7. Reviews
CREATE TABLE IF NOT EXISTS public.reviews (
  id text PRIMARY KEY,
  product_id text NOT NULL,
  customer_name text NOT NULL,
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment text NOT NULL DEFAULT '',
  approved boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_reviews_product ON public.reviews(product_id);

ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can read approved reviews"
  ON public.reviews FOR SELECT
  USING (approved = true OR public.is_admin());

CREATE POLICY "Public can submit unapproved reviews"
  ON public.reviews FOR INSERT
  WITH CHECK (approved = false);

CREATE POLICY "Admins can manage reviews"
  ON public.reviews FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can delete reviews"
  ON public.reviews FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- 8. Newsletter Subscribers
CREATE TABLE IF NOT EXISTS public.subscribers (
  id text PRIMARY KEY,
  email text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.subscribers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can subscribe to newsletter"
  ON public.subscribers FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Admins can view and delete subscribers"
  ON public.subscribers FOR SELECT
  TO authenticated
  USING (public.is_admin());

CREATE POLICY "Admins can delete subscribers"
  ON public.subscribers FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- 9. Public Storage Bucket for Product & Brand Assets
INSERT INTO storage.buckets (id, name, public)
VALUES ('store-assets', 'store-assets', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public can view store assets"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'store-assets');

CREATE POLICY "Admins can upload store assets"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'store-assets' AND public.is_admin());

CREATE POLICY "Admins can update store assets"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'store-assets' AND public.is_admin());

CREATE POLICY "Admins can delete store assets"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'store-assets' AND public.is_admin());
