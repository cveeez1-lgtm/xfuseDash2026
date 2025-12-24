'use client';

import { motion } from 'motion/react';
import { Badge } from '@/components/ui/badge';

const items = [
  'عميل جديد: متجر XYZ – حملة Meta Ads',
  'Lead جديد من CVEEEZ – طلب تصميم سيرة ذاتية',
  'تحديث: مراجعة محتوى حملة DXN تمت الموافقة عليها',
  'موعد متابعة مع عميل WoodArt اليوم الساعة 7م',
  'طلب أتمتة واتساب جديد من عميل XFUSE Marketing',
];

export function ActivityMarquee() {
  return (
    <section className="relative overflow-hidden rounded-2xl border border-slate-300 dark:border-white/10 comfort:border-[hsl(220,13%,85%)] bg-slate-100/80 dark:bg-slate-950/70 comfort:bg-[hsl(219,28%,90%)]/80 px-4 py-3 backdrop-blur transition-all duration-300">
      <div className="mb-2 flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 comfort:text-[hsl(220,16%,22%)]">
        <Badge variant="outline" className="border-indigo-400/50 bg-indigo-500/10 comfort:bg-[hsl(213,32%,52%)]/10 text-[11px] text-indigo-700 dark:text-indigo-100 comfort:text-[hsl(213,32%,52%)] transition-colors duration-300">
          Live Feed
        </Badge>
        <span className="text-[11px] text-slate-600 dark:text-slate-400 comfort:text-[hsl(220,16%,36%)] transition-colors duration-300">
          آخر الأنشطة من التيم والعملاء (عرض فقط – مفيش أي داتا حقيقية مربوطة لسه)
        </span>
      </div>

      <div className="relative flex overflow-hidden">
        <motion.div
          className="flex min-w-full gap-4"
          animate={{ x: ['0%', '-100%'] }}
          transition={{ repeat: Infinity, duration: 30, ease: 'linear' }}
        >
          {[...items, ...items].map((item, index) => (
            <div
              key={index}
              className="flex-shrink-0 rounded-full border border-slate-300 dark:border-white/10 comfort:border-[hsl(220,13%,85%)] bg-slate-200/80 dark:bg-white/5 comfort:bg-[hsl(220,16%,88%)]/70 px-3 py-1 text-[11px] text-slate-800 dark:text-slate-100 comfort:text-[hsl(220,16%,22%)] transition-all duration-300"
            >
              {item}
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
