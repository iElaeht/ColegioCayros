"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function SysPanelEntryPage() {
  const router = useRouter();

  useEffect(() => {
    try {
      const token = sessionStorage.getItem("sys_token");
      router.replace(token ? "/syspanel/dashboard" : "/syspanel/login");
    } catch {
      router.replace("/syspanel/login");
    }
  }, [router]);

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center text-white text-xs font-medium">
      Redirigiendo al sistema...
    </div>
  );
}