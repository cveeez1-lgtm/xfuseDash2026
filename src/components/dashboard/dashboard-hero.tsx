"use client";

import { motion } from "motion/react";
import { NotificationBellDropdown } from "@/components/notifications/notification-bell-dropdown";
import { useEffect, useState } from "react";
import { createBrowserClient } from "@/lib/supabase/client";

export function DashboardHero() {
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    const getUserId = async () => {
      const supabase = createBrowserClient();
      const { data: { user: authUser } } = await supabase.auth.getUser();

      if (authUser) {
        const { data: user } = await supabase
          .from('users')
          .select('id')
          .eq('uid', authUser.id)
          .single();

        if (user) {
          setUserId(user.id);
        }
      }
    };

    getUserId();
  }, []);

  return (
    <section className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-border bg-gradient-to-br from-slate-100 via-slate-50 to-white dark:from-slate-900 dark:via-slate-950 dark:to-black comfort:from-[hsl(219,28%,92%)] comfort:via-[hsl(218,27%,94%)] comfort:to-[hsl(218,27%,96%)] p-4 sm:p-6 md:p-8 lg:p-10 shadow-lg dark:shadow-[0_0_80px_rgba(15,23,42,0.9)] comfort:shadow-md transition-all duration-300">
      {/* Notification Bell - Positioned absolute top-right */}
      {userId && (
        <div className="absolute top-3 right-3 sm:top-4 sm:right-4 z-10">
          <NotificationBellDropdown userId={userId} />
        </div>
      )}

      {/* خلفية beams / spotlight */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-10 top-0 h-48 w-48 rounded-full bg-[radial-gradient(circle_at_center,rgba(129,140,248,0.25),transparent_60%)] dark:bg-[radial-gradient(circle_at_center,rgba(129,140,248,0.45),transparent_60%)] comfort:bg-[radial-gradient(circle_at_center,rgba(136,192,208,0.2),transparent_60%)] blur-md" />
        <div className="absolute right-[-40px] bottom-[-40px] h-64 w-64 rounded-full bg-[radial-gradient(circle_at_center,rgba(236,72,153,0.2),transparent_60%)] dark:bg-[radial-gradient(circle_at_center,rgba(236,72,153,0.35),transparent_60%)] comfort:bg-[radial-gradient(circle_at_center,rgba(163,190,140,0.18),transparent_60%)] blur-xl" />
        <div className="absolute inset-x-10 top-10 h-px bg-gradient-to-r from-transparent via-slate-300/40 dark:via-white/30 comfort:via-[hsl(220,13%,85%)]/50 to-transparent" />
      </div>

      <div className="relative flex flex-col gap-4 sm:gap-5 md:gap-6 lg:flex-row lg:items-center lg:justify-between">
        {/* النص */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="space-y-2 sm:space-y-3 md:space-y-4"
        >
          <div className="inline-flex items-center gap-1.5 sm:gap-2 rounded-full border border-slate-300 dark:border-white/10 comfort:border-[hsl(220,13%,85%)] bg-slate-200/60 dark:bg-black/30 comfort:bg-[hsl(220,16%,88%)]/70 px-2 sm:px-2.5 md:px-3 py-0.5 sm:py-1 text-[9px] sm:text-[10px] md:text-[11px] font-medium text-slate-700 dark:text-slate-200 comfort:text-[hsl(220,16%,22%)] backdrop-blur transition-colors duration-300">
            <span className="h-1 w-1 sm:h-1.5 sm:w-1.5 rounded-full bg-emerald-400 comfort:bg-[hsl(92,28%,65%)] animate-pulse" />
            XFUSE Command Center
          </div>

          <h1 className="text-base sm:text-xl md:text-2xl lg:text-3xl xl:text-4xl font-semibold leading-tight text-slate-900 dark:text-white comfort:text-[hsl(220,16%,22%)] transition-colors duration-300">
            لوحة تحكم الفريق التسويقي  
            <span className="block text-sm sm:text-lg md:text-xl lg:text-2xl xl:text-3xl bg-gradient-to-r from-indigo-500 via-sky-400 to-fuchsia-500 dark:from-indigo-400 dark:via-sky-300 dark:to-fuchsia-400 comfort:from-[hsl(213,32%,52%)] comfort:via-[hsl(193,43%,67%)] comfort:to-[hsl(179,25%,65%)] bg-clip-text text-transparent mt-0.5 sm:mt-1">
              كل الأرقام المهمة في نظرة واحدة
            </span>
          </h1>

          <p className="max-w-xl text-[11px] sm:text-xs md:text-sm lg:text-base text-slate-700 dark:text-slate-300/90 comfort:text-[hsl(220,16%,36%)] transition-colors duration-300 leading-relaxed">
            تابع أداء الحملات، العملاء، والحضور اليومي في لوحة واحدة.
            صممت خصيصًا لفريق XFUSE علشان كل حد يعرف أولوياته النهارده.
          </p>

          <div className="flex flex-wrap gap-1 sm:gap-1.5 md:gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-200/80 dark:bg-white/5 comfort:bg-[hsl(220,16%,88%)]/60 px-2 sm:px-2.5 md:px-3 py-0.5 sm:py-1 text-[9px] sm:text-[10px] md:text-[11px] text-slate-700 dark:text-slate-200 comfort:text-[hsl(220,16%,22%)] transition-all duration-300">
              <span className="h-1 w-1 sm:h-1.5 sm:w-1.5 rounded-full bg-emerald-400 comfort:bg-[hsl(92,28%,65%)]" />
              Real-time Insights
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-200/80 dark:bg-white/5 comfort:bg-[hsl(220,16%,88%)]/60 px-2 sm:px-2.5 md:px-3 py-0.5 sm:py-1 text-[9px] sm:text-[10px] md:text-[11px] text-slate-700 dark:text-slate-200 comfort:text-[hsl(220,16%,22%)] transition-all duration-300">
              Motion + Tailwind + shadcn
            </span>
          </div>
        </motion.div>

        {/* كارت جانبي “اليوم في سطرين” */}
        <motion.div
          initial={{ opacity: 0, x: 32, scale: 0.96 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          transition={{ duration: 0.6, delay: 0.15, ease: "easeOut" }}
          className="mt-4 w-full max-w-xs self-end rounded-2xl border border-slate-300 dark:border-white/10 comfort:border-[hsl(220,13%,85%)] bg-white/80 dark:bg-black/40 comfort:bg-[hsl(218,27%,96%)]/90 p-4 text-sm text-slate-800 dark:text-slate-100 comfort:text-[hsl(220,16%,22%)] backdrop-blur-lg md:mt-0 transition-all duration-300 hover:shadow-lg"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] uppercase tracking-wide text-slate-600 dark:text-slate-400 comfort:text-[hsl(220,16%,36%)] transition-colors duration-300">
                Today&apos;s Focus
              </p>
              <p className="mt-1 text-sm font-medium text-slate-800 dark:text-white comfort:text-[hsl(220,16%,22%)] transition-colors duration-300">
                العملاء الجدد + متابعة الحملات الجارية
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-fuchsia-500 comfort:from-[hsl(213,32%,52%)] comfort:to-[hsl(193,43%,67%)] text-xs font-semibold text-white transition-all duration-300">
              XF
            </div>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-3 text-[11px] text-slate-600 dark:text-slate-300 comfort:text-[hsl(220,16%,36%)] transition-colors duration-300">
            <div className="space-y-1">
              <p className="text-slate-600 dark:text-slate-400 comfort:text-[hsl(220,16%,36%)]">عملاء اليوم</p>
              <p className="text-lg font-semibold text-slate-900 dark:text-white comfort:text-[hsl(220,16%,22%)]">+12</p>
            </div>
            <div className="space-y-1">
              <p className="text-slate-600 dark:text-slate-400 comfort:text-[hsl(220,16%,36%)]">حملات فعّالة</p>
              <p className="text-lg font-semibold text-slate-900 dark:text-white comfort:text-[hsl(220,16%,22%)]">5</p>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
