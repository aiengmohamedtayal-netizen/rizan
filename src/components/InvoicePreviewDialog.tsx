import { useState } from "react";
import { Printer, FileDown } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { buildInvoiceHtml, printOrderInvoicePdf } from "@/lib/invoicePdf";
import type { Order, StoreConfig } from "@/types/store";

interface InvoicePreviewDialogProps {
  order: Order | null;
  config: StoreConfig;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function InvoicePreviewDialog({
  order,
  config,
  open,
  onOpenChange,
}: InvoicePreviewDialogProps) {
  const [printing, setPrinting] = useState(false);

  if (!order) return null;

  const invoiceHtml = buildInvoiceHtml(order, config);

  const handlePrintPdf = async () => {
    setPrinting(true);
    try {
      await printOrderInvoicePdf(order, config);
    } catch {
      toast.error("تعذر فتح نافذة حفظ الفاتورة PDF");
    } finally {
      setPrinting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl p-4 sm:p-6">
        <DialogHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pl-8">
          <div>
            <DialogTitle>معاينة الفاتورة ({order.orderNumber})</DialogTitle>
            <DialogDescription>
              اختر «حفظ بتنسيق PDF» من نافذة الطباعة لحفظ الفاتورة بنفس التصميم
            </DialogDescription>
          </div>
          <Button onClick={handlePrintPdf} disabled={printing} size="sm">
            <FileDown className="h-4 w-4" />
            <span>{printing ? "جاري التجهيز..." : "حفظ / طباعة PDF"}</span>
          </Button>
        </DialogHeader>

        <div className="rounded-xl border border-border overflow-hidden bg-surface-subtle">
          <iframe
            title={`معاينة فاتورة ${order.orderNumber}`}
            srcDoc={invoiceHtml}
            className="w-full h-[65vh] border-0 bg-[#F7F2EA]"
          />
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            إغلاق
          </Button>
          <Button onClick={handlePrintPdf} disabled={printing}>
            <Printer className="h-4 w-4" />
            <span>حفظ / طباعة PDF</span>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
