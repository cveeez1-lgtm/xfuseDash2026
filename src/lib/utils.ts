import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import type { LifecycleStage } from "./types"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// دوال مساعدة لترجمة lifecycle_stage
export function getLifecycleStageName(stage?: LifecycleStage | string): string {
  if (!stage) return 'غير محدد';

  const stageMap: Record<string, string> = {
    'lead': 'عميل محتمل',
    'follow_up': 'تحت المتابعة',
    'consultation': 'استشارة',
    'subscribed': 'مشترك',
    'rejected': 'مرفوض',
  };

  return stageMap[stage] || stage;
}

export function getLifecycleStageVariant(stage?: LifecycleStage | string): 'default' | 'secondary' | 'destructive' | 'outline' {
  if (!stage) return 'outline';

  const variantMap: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
    'lead': 'outline',
    'follow_up': 'secondary',
    'consultation': 'default',
    'subscribed': 'default',
    'rejected': 'destructive',
  };

  return variantMap[stage] || 'outline';
}
