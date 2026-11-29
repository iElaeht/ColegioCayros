"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Info,
  X,
} from "lucide-react";

export type ToastType = "success" | "warning" | "error" | "info";

interface ToastAlertProps {
  show?: boolean;
  message: string;
  type?: ToastType;
  duration?: number;
  onClose: () => void;
}

export default function ToastAlert({
  show = true,
  message,
  type = "success",
  duration = 4000,
  onClose,
}: ToastAlertProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [isRendered, setIsRendered] = useState(false);
  const [progressActive, setProgressActive] = useState(false);

  useEffect(() => {
    let showTimer: ReturnType<typeof setTimeout> | undefined;
    let rafId: number | undefined;
    let progressRafId: number | undefined;
    let hideTimer: ReturnType<typeof setTimeout> | undefined;

    if (show) {
      showTimer = setTimeout(() => {
        setIsRendered(true);
        setProgressActive(false);

        rafId = requestAnimationFrame(() => {
          setIsVisible(true);
          progressRafId = requestAnimationFrame(() => {
            setProgressActive(true);
          });
        });
      }, 0);
    } else {
      showTimer = setTimeout(() => {
        setIsVisible(false);
        setProgressActive(false);
      }, 0);

      hideTimer = setTimeout(() => {
        setIsRendered(false);
      }, 280);
    }

    return () => {
      if (showTimer) clearTimeout(showTimer);
      if (rafId !== undefined) cancelAnimationFrame(rafId);
      if (progressRafId !== undefined) cancelAnimationFrame(progressRafId);
      if (hideTimer) clearTimeout(hideTimer);
    };
  }, [show]);

  useEffect(() => {
    if (!show || duration <= 0) return;

    const timer = setTimeout(() => {
      onClose();
    }, duration);

    return () => clearTimeout(timer);
  }, [show, duration, onClose]);

  if (!isRendered) return null;

  const badgeConfig =
    type === "success"
      ? {
          iconBox: "bg-emerald-50 text-emerald-600 border-emerald-200/80",
          progressBar: "bg-emerald-500",
          label: "Éxito",
          icon: <CheckCircle2 className="w-4 h-4" />,
        }
      : type === "warning"
      ? {
          iconBox: "bg-amber-50 text-amber-600 border-amber-200/80",
          progressBar: "bg-amber-500",
          label: "Atención",
          icon: <AlertTriangle className="w-4 h-4" />,
        }
      : type === "info"
      ? {
          iconBox: "bg-blue-50 text-blue-600 border-blue-200/80",
          progressBar: "bg-blue-600",
          label: "Información",
          icon: <Info className="w-4 h-4" />,
        }
      : {
          iconBox: "bg-rose-50 text-rose-600 border-rose-200/80",
          progressBar: "bg-rose-500",
          label: "Error",
          icon: <XCircle className="w-4 h-4" />,
        };

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed top-4 inset-x-4 sm:inset-x-auto sm:top-5 sm:right-5 z-[99999] pointer-events-none flex justify-center sm:justify-end sm:w-full sm:max-w-sm transition-all duration-300 transform-gpu ${
        isVisible ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-3"
      }`}
    >
      <div className="pointer-events-auto relative overflow-hidden flex items-center gap-3 bg-white/95 border border-slate-200/90 shadow-lg px-4 py-3.5 rounded-2xl backdrop-blur-md w-full transform-gpu">
        <div
          className={`w-9 h-9 shrink-0 rounded-xl border flex items-center justify-center ${badgeConfig.iconBox}`}
        >
          {badgeConfig.icon}
        </div>

        <div className="flex flex-col flex-1 min-w-0 pr-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            {badgeConfig.label}
          </span>
          <p className="text-xs sm:text-[13px] font-semibold text-[#16275d] leading-snug break-words">
            {message}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="shrink-0 text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors duration-150 cursor-pointer p-1.5 rounded-lg select-none outline-none"
          aria-label="Cerrar alerta"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Barra de progreso inferior */}
        {duration > 0 && (
          <div className="absolute bottom-0 inset-x-0 h-[3px] bg-slate-100 overflow-hidden">
            <div
              className={`h-full w-full origin-left transform-gpu ${badgeConfig.progressBar}`}
              style={{
                transform: progressActive ? "scaleX(0)" : "scaleX(1)",
                transitionProperty: "transform",
                transitionTimingFunction: "linear",
                transitionDuration: progressActive ? `${duration}ms` : "0ms",
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}