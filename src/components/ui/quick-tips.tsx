'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Button } from '@/components/ui/button';
import { 
  Lightbulb, 
  X, 
  ChevronLeft, 
  ChevronRight,
  Sparkles
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface Tip {
  id: string;
  title: string;
  description: string;
  icon?: React.ReactNode;
}

const tips: Tip[] = [
  {
    id: '1',
    title: 'اختصارات لوحة المفاتيح',
    description: 'استخدم Ctrl+K للبحث السريع في أي صفحة',
    icon: <Sparkles className="h-5 w-5" />,
  },
  {
    id: '2',
    title: 'إنشاء مهمة سريعة',
    description: 'اضغط على "+" في صفحة المهام لإضافة مهمة جديدة بسرعة',
  },
  {
    id: '3',
    title: 'تخصيص لوحة التحكم',
    description: 'يمكنك تغيير المظهر من الإعدادات إلى الوضع الداكن أو الفاتح',
  },
  {
    id: '4',
    title: 'تصدير التقارير',
    description: 'صدّر أي تقرير بصيغة PDF أو Excel من قائمة التصدير',
  },
  {
    id: '5',
    title: 'متابعة الإشعارات',
    description: 'فعّل إشعارات المتصفح لتبقى على اطلاع دائم',
  },
];

export function QuickTips() {
  const [isVisible, setIsVisible] = useState(false);
  const [currentTip, setCurrentTip] = useState(0);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    // Check if user has dismissed tips before
    const tipsDismissed = localStorage.getItem('xfuse-tips-dismissed');
    if (tipsDismissed) {
      setDismissed(true);
      return;
    }

    // Show tip after 3 seconds
    const timer = setTimeout(() => {
      setIsVisible(true);
    }, 3000);

    return () => clearTimeout(timer);
  }, []);

  const handleDismiss = () => {
    setIsVisible(false);
    setDismissed(true);
    localStorage.setItem('xfuse-tips-dismissed', 'true');
  };

  const handleNext = () => {
    setCurrentTip((prev) => (prev + 1) % tips.length);
  };

  const handlePrev = () => {
    setCurrentTip((prev) => (prev - 1 + tips.length) % tips.length);
  };

  if (dismissed) return null;

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0, y: 50, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 50, scale: 0.9 }}
          className="fixed bottom-4 left-4 z-50 w-80 sm:w-96"
        >
          <div className="bg-card border rounded-xl shadow-lg overflow-hidden">
            {/* Header */}
            <div className="bg-gradient-to-r from-primary/10 to-primary/5 px-4 py-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-primary/10 rounded-lg">
                  <Lightbulb className="h-4 w-4 text-primary" />
                </div>
                <span className="text-sm font-medium">نصيحة سريعة</span>
              </div>
              <Button 
                variant="ghost" 
                size="icon" 
                className="h-7 w-7"
                onClick={handleDismiss}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            {/* Content */}
            <div className="p-4">
              <div className="flex items-start gap-3">
                {tips[currentTip].icon && (
                  <div className="p-2 bg-primary/10 rounded-lg shrink-0">
                    {tips[currentTip].icon}
                  </div>
                )}
                <div className="flex-1">
                  <h4 className="font-medium text-sm mb-1">
                    {tips[currentTip].title}
                  </h4>
                  <p className="text-xs text-muted-foreground">
                    {tips[currentTip].description}
                  </p>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="px-4 py-3 bg-muted/50 flex items-center justify-between">
              <div className="flex gap-1">
                {tips.map((_, index) => (
                  <div
                    key={index}
                    className={cn(
                      'h-1.5 rounded-full transition-all',
                      index === currentTip 
                        ? 'w-4 bg-primary' 
                        : 'w-1.5 bg-muted-foreground/30'
                    )}
                  />
                ))}
              </div>
              <div className="flex gap-1">
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-7 w-7"
                  onClick={handlePrev}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-7 w-7"
                  onClick={handleNext}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
