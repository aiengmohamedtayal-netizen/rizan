import React from "react";
import { AlertTriangle, RotateCcw, Home } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage?: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message,
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error("Rizan ErrorBoundary caught error:", error, info);
  }

  handleReload = () => {
    window.location.reload();
  };

  handleGoHome = () => {
    window.location.href = "/";
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="min-h-screen bg-background text-foreground flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md finance-card p-8 text-center space-y-5">
            <div className="h-14 w-14 rounded-2xl bg-destructive/15 text-destructive border border-destructive/30 flex items-center justify-center mx-auto">
              <AlertTriangle className="h-7 w-7" />
            </div>
            <div className="space-y-1.5">
              <h1 className="text-xl font-bold text-foreground">
                حدث خطأ غير متوقع
              </h1>
              <p className="text-sm text-muted-foreground leading-relaxed">
                نعتذر عن هذا الخلل المؤقت. يمكنك إعادة تحميل الصفحة أو العودة إلى
                الصفحة الرئيسية.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <Button onClick={this.handleReload}>
                <RotateCcw className="h-4 w-4" />
                <span>إعادة تحميل الصفحة</span>
              </Button>
              <Button variant="outline" onClick={this.handleGoHome}>
                <Home className="h-4 w-4" />
                <span>الصفحة الرئيسية</span>
              </Button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
