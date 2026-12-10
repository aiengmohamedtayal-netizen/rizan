import React, { useState } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  Package,
  Upload,
  X,
  Star,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { MoneyDisplay } from "@/components/MoneyDisplay";
import { useStore } from "@/context/StoreContext";
import { uploadStoreImage } from "@/lib/imageUpload";
import {
  CONCENTRATION_OPTIONS,
  GENDER_LABELS,
  SCENT_FAMILY_LABELS,
  SEASON_LABELS,
  TIME_OF_DAY_LABELS,
  type PerfumeConcentration,
  type PerfumeGender,
  type PerfumeProduct,
  type PerfumeSeason,
  type PerfumeTimeOfDay,
  type ProductVariant,
  type ScentFamily,
} from "@/types/store";

interface ProductFormState {
  name: string;
  subtitle: string;
  description: string;
  categoryId: string;
  concentration: PerfumeConcentration;
  gender: PerfumeGender;
  topNotesText: string;
  heartNotesText: string;
  baseNotesText: string;
  longevity: number;
  sillage: number;
  season: PerfumeSeason;
  timeOfDay: PerfumeTimeOfDay;
  scentFamily: ScentFamily;
  variants: ProductVariant[];
  mainImage: string;
  gallery: string[];
  featured: boolean;
  published: boolean;
}

function makeVariant(sizeLabel = "50ml", price = 0): ProductVariant {
  return {
    id: `var_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    sizeLabel,
    price,
    compareAtPrice: undefined,
    stock: 10,
  };
}

function createInitialForm(): ProductFormState {
  return {
    name: "",
    subtitle: "",
    description: "",
    categoryId: "none",
    concentration: "Eau de Parfum",
    gender: "unisex",
    topNotesText: "",
    heartNotesText: "",
    baseNotesText: "",
    longevity: 4,
    sillage: 4,
    season: "all",
    timeOfDay: "both",
    scentFamily: "oud",
    variants: [makeVariant("50ml", 0)],
    mainImage: "",
    gallery: [],
    featured: false,
    published: true,
  };
}

function parseNotesList(raw: string): string[] {
  return raw
    .split(/[،,\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function AdminProductsPage() {
  const {
    products,
    categories,
    config,
    createProduct,
    updateProduct,
    deleteProduct,
  } = useStore();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<PerfumeProduct | null>(null);
  const [form, setForm] = useState<ProductFormState>(createInitialForm);
  const [galleryUrlInput, setGalleryUrlInput] = useState("");

  const openCreate = () => {
    setEditing(null);
    setForm(createInitialForm());
    setGalleryUrlInput("");
    setDialogOpen(true);
  };

  const openEdit = (product: PerfumeProduct) => {
    setEditing(product);
    setForm({
      name: product.name,
      subtitle: product.subtitle,
      description: product.description,
      categoryId: product.categoryId || "none",
      concentration: product.concentration,
      gender: product.gender,
      topNotesText: product.notes.top.join("، "),
      heartNotesText: product.notes.heart.join("، "),
      baseNotesText: product.notes.base.join("، "),
      longevity: product.performance?.longevity ?? 4,
      sillage: product.performance?.sillage ?? 4,
      season: product.performance?.season ?? "all",
      timeOfDay: product.performance?.timeOfDay ?? "both",
      scentFamily: product.performance?.scentFamily ?? "oud",
      variants:
        product.variants.length > 0
          ? product.variants.map((v) => ({ ...v }))
          : [makeVariant("50ml", 0)],
      mainImage: product.mainImage,
      gallery: [...product.gallery],
      featured: product.featured,
      published: product.published,
    });
    setGalleryUrlInput("");
    setDialogOpen(true);
  };

  const handleMainImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const cdnUrl = await uploadStoreImage(file, "products", {
        maxDimension: 1200,
        quality: 0.82,
      });
      setForm((prev) => ({ ...prev, mainImage: cdnUrl }));
      toast.success("تم ضغط الصورة الرئيسية ورفعها بنجاح");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذر رفع الصورة");
    } finally {
      e.target.value = "";
    }
  };

  const handleGalleryUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    try {
      const urls: string[] = [];
      for (const file of files) {
        const cdnUrl = await uploadStoreImage(file, "products", {
          maxDimension: 1200,
          quality: 0.82,
        });
        urls.push(cdnUrl);
      }
      setForm((prev) => ({ ...prev, gallery: [...prev.gallery, ...urls] }));
      toast.success(`تم ضغط ورفع ${urls.length} صورة للمعرض`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذر رفع الصور");
    } finally {
      e.target.value = "";
    }
  };

  const addGalleryUrl = () => {
    const trimmed = galleryUrlInput.trim();
    if (!trimmed) return;
    setForm((prev) => ({ ...prev, gallery: [...prev.gallery, trimmed] }));
    setGalleryUrlInput("");
  };

  const updateVariant = (
    id: string,
    patch: Partial<ProductVariant>
  ) => {
    setForm((prev) => ({
      ...prev,
      variants: prev.variants.map((v) => (v.id === id ? { ...v, ...patch } : v)),
    }));
  };

  const removeVariant = (id: string) => {
    if (form.variants.length <= 1) {
      toast.error("يجب وجود حجم واحد على الأقل للعطر");
      return;
    }
    setForm((prev) => ({
      ...prev,
      variants: prev.variants.filter((v) => v.id !== id),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error("يرجى إدخال اسم العطر");
      return;
    }
    const validVariants = form.variants
      .map((v) => ({
        ...v,
        sizeLabel: v.sizeLabel.trim() || "50ml",
        price: Number(v.price) || 0,
        compareAtPrice:
          v.compareAtPrice && Number(v.compareAtPrice) > 0
            ? Number(v.compareAtPrice)
            : undefined,
        stock: Math.max(0, Number(v.stock) || 0),
      }))
      .filter((v) => v.sizeLabel);

    if (validVariants.length === 0) {
      toast.error("أضف حجماً واحداً على الأقل للعطر");
      return;
    }

    const payload = {
      name: form.name.trim(),
      subtitle: form.subtitle.trim(),
      description: form.description.trim(),
      categoryId: form.categoryId === "none" ? "" : form.categoryId,
      concentration: form.concentration,
      gender: form.gender,
      notes: {
        top: parseNotesList(form.topNotesText),
        heart: parseNotesList(form.heartNotesText),
        base: parseNotesList(form.baseNotesText),
      },
      performance: {
        longevity: form.longevity,
        sillage: form.sillage,
        season: form.season,
        timeOfDay: form.timeOfDay,
        scentFamily: form.scentFamily,
      },
      variants: validVariants,
      mainImage: form.mainImage.trim(),
      gallery: form.gallery.filter(Boolean),
      featured: form.featured,
      published: form.published,
    };

    if (editing) {
      await updateProduct(editing.id, payload);
      toast.success(`تم تحديث العطر "${payload.name}"`);
    } else {
      await createProduct(payload);
      toast.success(`تمت إضافة العطر "${payload.name}" بنجاح`);
    }
    setDialogOpen(false);
  };

  const handleDelete = async (product: PerfumeProduct) => {
    if (!window.confirm(`هل أنت متأكد من حذف العطر "${product.name}"؟`)) return;
    await deleteProduct(product.id);
    toast.success(`تم حذف "${product.name}"`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">
            إدارة العطور والمنتجات
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            أضف عطورك وحدد الأحجام والأسعار والمخزون والهرم العطري
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          <span>إضافة عطر جديد</span>
        </Button>
      </div>

      {products.length === 0 ? (
        <div className="finance-card p-12 text-center flex flex-col items-center justify-center gap-4">
          <div className="h-14 w-14 rounded-2xl bg-surface-subtle border border-border flex items-center justify-center text-primary">
            <Package className="h-7 w-7" />
          </div>
          <div className="space-y-1 max-w-sm">
            <h2 className="text-base font-bold text-foreground">
              لا توجد عطور مضافة بعد
            </h2>
            <p className="text-xs text-muted-foreground">
              ابدأ بإضافة أول عطر مع أحجامه وأسعاره ونوتاته العطرية ليظهر مباشرة في المتجر.
            </p>
          </div>
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            <span>إضافة أول عطر</span>
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {products.map((product) => {
            const cat = categories.find((c) => c.id === product.categoryId);
            const prices = product.variants.map((v) => v.price);
            const minPrice = prices.length ? Math.min(...prices) : 0;
            const totalStock = product.variants.reduce(
              (sum, v) => sum + v.stock,
              0
            );
            return (
              <div
                key={product.id}
                className="finance-card p-4 flex flex-col justify-between gap-4"
              >
                <div className="flex gap-4">
                  <div className="h-20 w-20 rounded-xl overflow-hidden bg-surface-subtle border border-border-subtle shrink-0 flex items-center justify-center">
                    {product.mainImage ? (
                      <img
                        src={product.mainImage}
                        alt={product.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <Sparkles className="h-6 w-6 text-primary" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-base font-bold text-foreground truncate">
                        {product.name}
                      </h3>
                      <div className="flex items-center gap-1 shrink-0">
                        {product.featured && (
                          <Badge variant="default" className="gap-1">
                            <Star className="h-3 w-3" />
                            <span>مميز</span>
                          </Badge>
                        )}
                        <Badge
                          variant={product.published ? "success" : "secondary"}
                        >
                          {product.published ? "منشور" : "مسودة"}
                        </Badge>
                      </div>
                    </div>

                    <p className="text-xs text-muted-foreground truncate">
                      {cat?.name || "بدون قسم"} • {GENDER_LABELS[product.gender]} •{" "}
                      <span className="finance-numbers">{product.concentration}</span>
                    </p>

                    <div className="flex flex-wrap items-center gap-3 text-xs pt-1">
                      <MoneyDisplay
                        amount={minPrice}
                        currency={config.currency}
                        className="font-bold text-foreground"
                      />
                      <span className="text-muted-foreground">
                        الأحجام:{" "}
                        <span className="finance-numbers text-foreground">
                          {product.variants.length}
                        </span>
                      </span>
                      <span className="text-muted-foreground">
                        المخزون:{" "}
                        <span className="finance-numbers text-foreground">
                          {totalStock}
                        </span>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-border-subtle">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openEdit(product)}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>تعديل</span>
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => handleDelete(product)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>حذف</span>
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Product Add / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>
              {editing ? `تعديل العطر: ${editing.name}` : "إضافة عطر جديد"}
            </DialogTitle>
            <DialogDescription>
              أدخل بيانات العطر والهرم العطري والأحجام المتوفرة والصور
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Basic Info */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="prodName">اسم العطر *</Label>
                <Input
                  id="prodName"
                  required
                  value={form.name}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, name: e.target.value }))
                  }
                  placeholder="مثال: عود ملكي"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="prodSub">العنوان الفرعي / الخط العطري</Label>
                <Input
                  id="prodSub"
                  value={form.subtitle}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, subtitle: e.target.value }))
                  }
                  placeholder="مثال: إصدار شرقي دافئ للمساء"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>القسم</Label>
                <Select
                  value={form.categoryId}
                  onValueChange={(v) =>
                    setForm((p) => ({ ...p, categoryId: v }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="اختر القسم" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">بدون قسم</SelectItem>
                    {categories.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id}>
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>التركيز العطري</Label>
                <Select
                  value={form.concentration}
                  onValueChange={(v) =>
                    setForm((p) => ({
                      ...p,
                      concentration: v as PerfumeConcentration,
                    }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CONCENTRATION_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>التصنيف</Label>
                <Select
                  value={form.gender}
                  onValueChange={(v) =>
                    setForm((p) => ({ ...p, gender: v as PerfumeGender }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.keys(GENDER_LABELS) as PerfumeGender[]).map(
                      (key) => (
                        <SelectItem key={key} value={key}>
                          {GENDER_LABELS[key]}
                        </SelectItem>
                      )
                    )}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="prodDesc">وصف العطر</Label>
              <Textarea
                id="prodDesc"
                value={form.description}
                onChange={(e) =>
                  setForm((p) => ({ ...p, description: e.target.value }))
                }
                placeholder="اوصف طابع العطر وثباته والمناسبات الملائمة له..."
              />
            </div>

            {/* Fragrance Pyramid */}
            <div className="finance-card-soft p-4 space-y-3">
              <div>
                <h3 className="text-sm font-bold text-foreground">
                  الهرم العطري (افصل بين النوتات بفاصلة)
                </h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="topNotes" className="text-xs">
                    النوتات العليا (الافتتاحية)
                  </Label>
                  <Input
                    id="topNotes"
                    value={form.topNotesText}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, topNotesText: e.target.value }))
                    }
                    placeholder="برغموت، زعفران، هيل"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="heartNotes" className="text-xs">
                    قلب العطر (النوتات الوسطى)
                  </Label>
                  <Input
                    id="heartNotes"
                    value={form.heartNotesText}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, heartNotesText: e.target.value }))
                    }
                    placeholder="ورد طائفي، عنبر، ياسمين"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="baseNotes" className="text-xs">
                    قاعدة العطر
                  </Label>
                  <Input
                    id="baseNotes"
                    value={form.baseNotesText}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, baseNotesText: e.target.value }))
                    }
                    placeholder="عود كمبودي، مسك، صندل"
                  />
                </div>
              </div>
            </div>

            {/* Performance & Occasion */}
            <div className="finance-card-soft p-4 space-y-3">
              <h3 className="text-sm font-bold text-foreground">
                مؤشرات الأداء والطابع العطري
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">الثبات (1 - 5)</Label>
                  <Input
                    type="number"
                    min={1}
                    max={5}
                    value={form.longevity}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        longevity: Math.max(1, Math.min(5, Number(e.target.value) || 1)),
                      }))
                    }
                    className="finance-numbers h-9"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">الفوحان (1 - 5)</Label>
                  <Input
                    type="number"
                    min={1}
                    max={5}
                    value={form.sillage}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        sillage: Math.max(1, Math.min(5, Number(e.target.value) || 1)),
                      }))
                    }
                    className="finance-numbers h-9"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">الموسم</Label>
                  <Select
                    value={form.season}
                    onValueChange={(v) =>
                      setForm((p) => ({ ...p, season: v as PerfumeSeason }))
                    }
                  >
                    <SelectTrigger className="h-9 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(Object.keys(SEASON_LABELS) as PerfumeSeason[]).map((k) => (
                        <SelectItem key={k} value={k}>
                          {SEASON_LABELS[k]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">الوقت</Label>
                  <Select
                    value={form.timeOfDay}
                    onValueChange={(v) =>
                      setForm((p) => ({
                        ...p,
                        timeOfDay: v as PerfumeTimeOfDay,
                      }))
                    }
                  >
                    <SelectTrigger className="h-9 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(Object.keys(TIME_OF_DAY_LABELS) as PerfumeTimeOfDay[]).map(
                        (k) => (
                          <SelectItem key={k} value={k}>
                            {TIME_OF_DAY_LABELS[k]}
                          </SelectItem>
                        )
                      )}
                    </SelectContent>
                  </Select>
                </div>
                <div className="col-span-2 sm:col-span-1 space-y-1.5">
                  <Label className="text-xs">العائلة</Label>
                  <Select
                    value={form.scentFamily}
                    onValueChange={(v) =>
                      setForm((p) => ({ ...p, scentFamily: v as ScentFamily }))
                    }
                  >
                    <SelectTrigger className="h-9 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(Object.keys(SCENT_FAMILY_LABELS) as ScentFamily[]).map(
                        (k) => (
                          <SelectItem key={k} value={k}>
                            {SCENT_FAMILY_LABELS[k]}
                          </SelectItem>
                        )
                      )}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            {/* Size & Price Variants Builder */}
            <div className="finance-card-soft p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-foreground">
                  الأحجام والأسعار والمخزون
                </h3>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setForm((p) => ({
                      ...p,
                      variants: [...p.variants, makeVariant("100ml", 0)],
                    }))
                  }
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>إضافة حجم</span>
                </Button>
              </div>

              <div className="space-y-2.5">
                {form.variants.map((variant) => (
                  <div
                    key={variant.id}
                    className="grid grid-cols-2 sm:grid-cols-12 gap-2 items-end rounded-lg border border-border-subtle bg-card p-3"
                  >
                    <div className="sm:col-span-3 space-y-1">
                      <Label className="text-[11px]">الحجم</Label>
                      <Input
                        value={variant.sizeLabel}
                        onChange={(e) =>
                          updateVariant(variant.id, { sizeLabel: e.target.value })
                        }
                        placeholder="50ml"
                        className="finance-numbers h-9"
                      />
                    </div>
                    <div className="sm:col-span-3 space-y-1">
                      <Label className="text-[11px]">
                        السعر ({config.currency})
                      </Label>
                      <Input
                        type="number"
                        min={0}
                        value={variant.price}
                        onChange={(e) =>
                          updateVariant(variant.id, {
                            price: Number(e.target.value),
                          })
                        }
                        className="finance-numbers h-9"
                      />
                    </div>
                    <div className="sm:col-span-3 space-y-1">
                      <Label className="text-[11px]">السعر قبل الخصم</Label>
                      <Input
                        type="number"
                        min={0}
                        value={variant.compareAtPrice ?? ""}
                        onChange={(e) =>
                          updateVariant(variant.id, {
                            compareAtPrice: e.target.value
                              ? Number(e.target.value)
                              : undefined,
                          })
                        }
                        placeholder="اختياري"
                        className="finance-numbers h-9"
                      />
                    </div>
                    <div className="sm:col-span-2 space-y-1">
                      <Label className="text-[11px]">المخزون</Label>
                      <Input
                        type="number"
                        min={0}
                        value={variant.stock}
                        onChange={(e) =>
                          updateVariant(variant.id, {
                            stock: Number(e.target.value),
                          })
                        }
                        className="finance-numbers h-9"
                      />
                    </div>
                    <div className="col-span-2 sm:col-span-1 flex justify-end">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-9 w-9 text-muted-foreground hover:text-destructive"
                        onClick={() => removeVariant(variant.id)}
                        title="حذف الحجم"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Images */}
            <div className="finance-card-soft p-4 space-y-4">
              <h3 className="text-sm font-bold text-foreground">صور العطر</h3>

              <div className="space-y-2">
                <Label className="text-xs">الصورة الرئيسية (رابط أو رفع)</Label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <Input
                    value={form.mainImage}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, mainImage: e.target.value }))
                    }
                    placeholder="https://..."
                    className="finance-numbers text-right"
                  />
                  <label className="inline-flex items-center justify-center gap-2 px-3 h-10 rounded-lg border border-border bg-card hover:bg-secondary text-xs font-medium cursor-pointer shrink-0 pressable">
                    <Upload className="h-3.5 w-3.5" />
                    <span>رفع صورة</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleMainImageUpload}
                    />
                  </label>
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-xs">صور المعرض الإضافية</Label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <Input
                    value={galleryUrlInput}
                    onChange={(e) => setGalleryUrlInput(e.target.value)}
                    placeholder="أضف رابط صورة للمعرض..."
                    className="finance-numbers text-right"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-10"
                    onClick={addGalleryUrl}
                  >
                    إضافة رابط
                  </Button>
                  <label className="inline-flex items-center justify-center gap-2 px-3 h-10 rounded-lg border border-border bg-card hover:bg-secondary text-xs font-medium cursor-pointer shrink-0 pressable">
                    <Upload className="h-3.5 w-3.5" />
                    <span>رفع صور</span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={handleGalleryUpload}
                    />
                  </label>
                </div>

                {form.gallery.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-2">
                    {form.gallery.map((img, idx) => (
                      <div
                        key={idx}
                        className="relative h-16 w-16 rounded-lg overflow-hidden border border-border"
                      >
                        <img
                          src={img}
                          alt={`معرض ${idx + 1}`}
                          className="h-full w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setForm((p) => ({
                              ...p,
                              gallery: p.gallery.filter((_, i) => i !== idx),
                            }))
                          }
                          className="absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-black/70 text-white flex items-center justify-center cursor-pointer"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Toggles */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex items-center justify-between rounded-xl border border-border-subtle bg-surface-subtle p-3.5">
                <div>
                  <Label className="text-sm">عطر مميز (Featured)</Label>
                  <p className="text-[11px] text-muted-foreground">
                    إبرازه في الصفحة الرئيسية
                  </p>
                </div>
                <Switch
                  checked={form.featured}
                  onCheckedChange={(checked) =>
                    setForm((p) => ({ ...p, featured: checked }))
                  }
                />
              </div>

              <div className="flex items-center justify-between rounded-xl border border-border-subtle bg-surface-subtle p-3.5">
                <div>
                  <Label className="text-sm">حالة النشر</Label>
                  <p className="text-[11px] text-muted-foreground">
                    {form.published ? "منشور وظاهر للعملاء" : "مسودة مخفية"}
                  </p>
                </div>
                <Switch
                  checked={form.published}
                  onCheckedChange={(checked) =>
                    setForm((p) => ({ ...p, published: checked }))
                  }
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
              >
                إلغاء
              </Button>
              <Button type="submit">
                {editing ? "حفظ التعديلات" : "إضافة العطر"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
