import React, { useState } from "react";
import { Plus, Pencil, Trash2, Layers, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { useStore } from "@/context/StoreContext";
import type { Category } from "@/types/store";

export function AdminCategoriesPage() {
  const {
    categories,
    products,
    createCategory,
    updateCategory,
    deleteCategory,
  } = useStore();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [order, setOrder] = useState("1");
  const [visible, setVisible] = useState(true);

  const sortedCategories = [...categories].sort((a, b) => a.order - b.order);

  const openCreate = () => {
    setEditing(null);
    setName("");
    setDescription("");
    setOrder(String(categories.length + 1));
    setVisible(true);
    setDialogOpen(true);
  };

  const openEdit = (cat: Category) => {
    setEditing(cat);
    setName(cat.name);
    setDescription(cat.description);
    setOrder(String(cat.order));
    setVisible(cat.visible);
    setDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("يرجى إدخال اسم القسم");
      return;
    }
    const payload = {
      name: name.trim(),
      description: description.trim(),
      order: Number(order) || 0,
      visible,
    };

    if (editing) {
      await updateCategory(editing.id, payload);
      toast.success(`تم تحديث قسم "${payload.name}"`);
    } else {
      await createCategory(payload);
      toast.success(`تمت إضافة قسم "${payload.name}"`);
    }
    setDialogOpen(false);
  };

  const handleToggleVisible = async (cat: Category) => {
    await updateCategory(cat.id, { visible: !cat.visible });
    toast.success(
      cat.visible ? `تم إخفاء قسم "${cat.name}"` : `تم إظهار قسم "${cat.name}"`
    );
  };

  const handleDelete = async (cat: Category) => {
    if (!window.confirm(`هل أنت متأكد من حذف قسم "${cat.name}"؟`)) return;
    await deleteCategory(cat.id);
    toast.success(`تم حذف قسم "${cat.name}"`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">الأقسام العطرية</h1>
          <p className="text-sm text-muted-foreground mt-1">
            أنشئ ورتّب أقسام متجرك وتحكم في ظهورها للعملاء
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          <span>إضافة قسم جديد</span>
        </Button>
      </div>

      {sortedCategories.length === 0 ? (
        <div className="finance-card p-12 text-center flex flex-col items-center justify-center gap-4">
          <div className="h-14 w-14 rounded-2xl bg-surface-subtle border border-border flex items-center justify-center text-primary">
            <Layers className="h-7 w-7" />
          </div>
          <div className="space-y-1 max-w-sm">
            <h2 className="text-base font-bold text-foreground">
              لا توجد أقسام مضافة حتى الآن
            </h2>
            <p className="text-xs text-muted-foreground">
              أضف أول قسم (مثل: العطور الشرقية، عطور النيش، المسك والعود) لتنظيم منتجاتك.
            </p>
          </div>
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            <span>إضافة أول قسم</span>
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {sortedCategories.map((cat) => {
            const count = products.filter((p) => p.categoryId === cat.id).length;
            return (
              <div
                key={cat.id}
                className="finance-card p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-bold text-foreground">
                          {cat.name}
                        </h3>
                        <Badge variant={cat.visible ? "success" : "secondary"}>
                          {cat.visible ? "ظاهر" : "مخفي"}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        الترتيب:{" "}
                        <span className="finance-numbers font-semibold text-foreground">
                          {cat.order}
                        </span>{" "}
                        • العطور المرتبطة:{" "}
                        <span className="finance-numbers font-semibold text-foreground">
                          {count}
                        </span>
                      </p>
                    </div>
                  </div>
                  {cat.description && (
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {cat.description}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-border-subtle">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleToggleVisible(cat)}
                  >
                    {cat.visible ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" />
                        <span>إخفاء</span>
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5" />
                        <span>إظهار</span>
                      </>
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openEdit(cat)}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>تعديل</span>
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => handleDelete(cat)}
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

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editing ? "تعديل القسم" : "إضافة قسم جديد"}
            </DialogTitle>
            <DialogDescription>
              أدخل تفاصيل القسم العطري وترتيب ظهوره في المتجر
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="catName">اسم القسم *</Label>
              <Input
                id="catName"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="مثال: عطور النيش"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="catDesc">وصف مختصر</Label>
              <Textarea
                id="catDesc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="نبذة قصيرة تظهر في بطاقة القسم..."
              />
            </div>

            <div className="grid grid-cols-2 gap-4 items-center">
              <div className="space-y-2">
                <Label htmlFor="catOrder">ترتيب العرض</Label>
                <Input
                  id="catOrder"
                  type="number"
                  value={order}
                  onChange={(e) => setOrder(e.target.value)}
                  className="finance-numbers"
                />
              </div>

              <div className="flex items-center justify-between rounded-xl border border-border-subtle bg-surface-subtle p-3 mt-5">
                <Label htmlFor="catVisible" className="text-xs">
                  ظاهر في المتجر
                </Label>
                <Switch
                  id="catVisible"
                  checked={visible}
                  onCheckedChange={setVisible}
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
                {editing ? "حفظ التعديلات" : "إضافة القسم"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
