"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, LucideIcon } from "lucide-react";

export type ViewMode = "grid" | "list";

export interface MetricCardConfig {
  key: string;
  label: string;
  description: string;
  cta: string;
  href: string;
  value: number | null;
  icon: LucideIcon;
  accentBarClass: string;
  badgeClass: string;
  hoverBorderClass: string;
}

interface DashboardMetricItemProps {
  item: MetricCardConfig;
  viewMode: ViewMode;
  loading: boolean;
}

export default function DashboardMetricItem({
  item,
  viewMode,
  loading,
}: DashboardMetricItemProps) {
  const Icon = item.icon;

  if (viewMode === "list") {
    return (
      <Link
        href={item.href}
        className={`group bg-white border border-slate-200/90 ${item.hoverBorderClass} rounded-2xl p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3.5 transition-all duration-200 hover:shadow-md relative overflow-hidden`}
      >
        <div
          className={`absolute top-0 left-0 w-1 h-full ${item.accentBarClass}`}
        />

        <div className="flex items-center gap-3.5 min-w-0 pl-1.5">
          <div
            className={`p-2.5 rounded-xl shrink-0 transition-colors ${item.badgeClass}`}
          >
            <Icon className="w-5 h-5" />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 truncate">
                {item.label}
              </h3>
            </div>
            <p className="text-xs text-slate-400 truncate mt-0.5">
              {item.description}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-5 pl-1.5 sm:pl-0 shrink-0">
          {loading || item.value === null ? (
            <div className="h-7 w-12 bg-slate-200 rounded-lg animate-pulse" />
          ) : (
            <span className="text-xl sm:text-2xl font-black text-[#16275d] tabular-nums">
              {item.value}
            </span>
          )}

          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#16275d] group-hover:text-amber-600 transition-colors">
            <span>{item.cta}</span>
            <ArrowRight className="w-4 h-4 transform group-hover:translate-x-1 transition-transform" />
          </span>
        </div>
      </Link>
    );
  }

  return (
    <Link
      href={item.href}
      className={`group bg-white border border-slate-200/90 ${item.hoverBorderClass} p-5 sm:p-6 rounded-3xl shadow-2xs hover:shadow-lg transition-all duration-200 relative overflow-hidden flex flex-col justify-between`}
    >
      <div
        className={`absolute top-0 left-0 w-1.5 h-full ${item.accentBarClass}`}
      />

      <div>
        <div className="flex items-center justify-between mb-4">
          <span className="text-slate-500 text-xs font-bold uppercase tracking-wider">
            {item.label}
          </span>
          <div className={`p-2.5 rounded-xl transition-colors ${item.badgeClass}`}>
            <Icon className="w-5 h-5" />
          </div>
        </div>

        {loading || item.value === null ? (
          <div className="h-10 w-20 bg-slate-200 rounded-xl animate-pulse my-1" />
        ) : (
          <p className="text-3xl sm:text-4xl font-black text-[#16275d] tabular-nums">
            {item.value}
          </p>
        )}

        <p className="text-xs text-slate-400 mt-2 font-medium">
          {item.description}
        </p>
      </div>

      <div className="mt-6 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-[#16275d] group-hover:text-amber-600 transition-colors">
        <span>{item.cta}</span>
        <ArrowRight className="w-4 h-4 transform group-hover:translate-x-1 transition-transform" />
      </div>
    </Link>
  );
}