"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";

export type ToastVariant = "success" | "error" | "info";

export interface ToastItem {
  id: string;
  title?: string;
  message: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  showToast: (options: {
    message: string;
    title?: string;
    variant?: ToastVariant;
    durationMs?: number;
  }) => void;
  dismissToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

let toastSequence = 0;
function nextToastId(): string {
  toastSequence += 1;
  return `toast-${toastSequence}`;
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    ({
      message,
      title,
      variant = "info",
      durationMs = 5000,
    }: {
      message: string;
      title?: string;
      variant?: ToastVariant;
      durationMs?: number;
    }) => {
      const id = nextToastId();
      setToasts((prev) => [...prev.slice(-3), { id, title, message, variant }]);

      if (durationMs > 0) {
        window.setTimeout(() => {
          setToasts((prev) => prev.filter((item) => item.id !== id));
        }, durationMs);
      }
    },
    []
  );

  const value = useMemo<ToastContextValue>(
    () => ({ showToast, dismissToast }),
    [showToast, dismissToast]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}

      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="pointer-events-none fixed inset-x-3 bottom-4 z-50 flex flex-col gap-2 sm:inset-x-auto sm:right-5 sm:bottom-5 sm:w-full sm:max-w-sm"
        >
          {toasts.map((toast) => {
            const styles =
              toast.variant === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                : toast.variant === "error"
                  ? "border-rose-200 bg-rose-50 text-rose-900"
                  : "border-slate-200 bg-white text-slate-900";

            return (
              <div
                key={toast.id}
                role={toast.variant === "error" ? "alert" : "status"}
                className={`pointer-events-auto flex items-start justify-between gap-3 rounded-2xl border p-3.5 shadow-lg ${styles}`}
              >
                <div className="min-w-0 flex-1">
                  {toast.title && (
                    <p className="text-xs font-semibold">{toast.title}</p>
                  )}
                  <p className="mt-0.5 break-words text-xs leading-relaxed">
                    {toast.message}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => dismissToast(toast.id)}
                  aria-label="Dismiss notification"
                  className="shrink-0 rounded-md px-1 text-xs font-semibold opacity-70 transition-opacity hover:opacity-100"
                >
                  ✕
                </button>
              </div>
            );
          })}
        </div>
      )}
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return context;
}
