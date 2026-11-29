"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { Search, ArrowUpDown, Check, ChevronDown, X } from "lucide-react";
import CustomDatePicker from "../../../../../components/ui/CustomDatePicker";

export type SortOption = "oldest" | "newest" | "az" | "za";

interface HeroFiltersProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  selectedDate: string;
  onDateChange: (date: string) => void;
  sortOption: SortOption;
  onSortChange: (option: SortOption) => void;
}

const SORT_OPTIONS: ReadonlyArray<{ id: SortOption; label: string }> = [
  { id: "oldest", label: "Más antiguos primero" },
  { id: "newest", label: "Más recientes primero" },
  { id: "az", label: "Nombre (A - Z)" },
  { id: "za", label: "Nombre (Z - A)" },
];

const SORT_LABELS: Record<SortOption, string> = {
  oldest: "Antiguos",
  newest: "Recientes",
  az: "A - Z",
  za: "Z - A",
};

export default function HeroFilters({
  searchQuery,
  onSearchChange,
  selectedDate,
  onDateChange,
  sortOption,
  onSortChange,
}: HeroFiltersProps) {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const closeDropdown = useCallback(() => {
    setIsDropdownOpen(false);
  }, []);

  useEffect(() => {
    if (!isDropdownOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        closeDropdown();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        closeDropdown();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown, { capture: true });

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown, { capture: true });
    };
  }, [isDropdownOpen, closeDropdown]);

  return (
    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 w-full select-none">
      <div className="relative flex-1 min-w-0">
        <Search className="w-4 h-4 text-slate-400 shrink-0 pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={searchQuery ?? ""}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Buscar por título..."
          className="w-full bg-slate-50/70 focus:bg-white text-slate-800 text-xs sm:text-sm pl-10 pr-9 py-2.5 rounded-xl border border-slate-200/90 focus:border-[#16275d] focus:ring-2 focus:ring-[#16275d]/10 outline-none transition-colors font-medium"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => onSearchChange("")}
            aria-label="Limpiar búsqueda"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      <div className="flex items-center gap-2.5 flex-wrap sm:flex-nowrap shrink-0">
        <div className="flex-1 sm:flex-initial">
          <CustomDatePicker
            selectedDate={selectedDate}
            onChange={onDateChange}
          />
        </div>

        <div className="relative flex-1 sm:flex-initial" ref={dropdownRef}>
          <button
            type="button"
            aria-expanded={isDropdownOpen}
            onClick={(e) => {
              if (isDropdownOpen) {
                e.currentTarget.blur();
                closeDropdown();
              } else {
                setIsDropdownOpen(true);
              }
            }}
            className={`w-full sm:w-auto flex items-center justify-between sm:justify-start gap-2.5 px-3.5 py-2.5 border rounded-xl text-xs font-semibold transition-colors cursor-pointer bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16275d]/20 ${
              isDropdownOpen
                ? "border-[#16275d] text-[#16275d] ring-2 ring-[#16275d]/10"
                : "border-slate-200/90 hover:bg-slate-50 text-slate-700"
            }`}
          >
            <div className="flex items-center gap-2 truncate">
              <ArrowUpDown className="w-3.5 h-3.5 text-[#16275d] shrink-0" />
              <span className="truncate">{SORT_LABELS[sortOption]}</span>
            </div>
            <ChevronDown
              className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-150 shrink-0 ${
                isDropdownOpen ? "rotate-180 text-[#16275d]" : ""
              }`}
            />
          </button>

          {isDropdownOpen && (
            <div className="absolute right-0 mt-2 w-56 bg-white border border-slate-200/90 rounded-2xl shadow-lg z-50 p-1.5">
              {SORT_OPTIONS.map((option) => {
                const isSelected = sortOption === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onSortChange(option.id);
                      closeDropdown();
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                      isSelected
                        ? "text-[#16275d] bg-[#16275d]/8 font-bold"
                        : "text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <span className="truncate">{option.label}</span>
                    {isSelected && (
                      <Check className="w-3.5 h-3.5 text-[#16275d] shrink-0 ml-2" />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}