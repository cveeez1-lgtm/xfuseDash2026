
import type { NavItemGroup } from '@/lib/types';
import {
  LayoutDashboard,
  Users,
  Briefcase,
  UserCheck,
  FileText,
  Megaphone,
  Building,
  Bell,
  Settings,
  Presentation,
  GraduationCap,
  User,
  Sparkles,
  Calendar,
  BarChart3,
  TrendingUp,
  CheckSquare,
} from 'lucide-react';

export const navItems: NavItemGroup[] = [
  {
    items: [
      { title: 'الرئيسية', href: '/dashboard', icon: LayoutDashboard },
      { title: 'العملاء', href: '/clients', icon: Briefcase },
      { title: 'المهام', href: '/tasks', icon: CheckSquare },
    ],
  },
  {
    title: 'المتابعة',
    items: [
      { title: 'قسم المتابعة', href: '/follow-up', icon: Calendar, roles: ['admin', 'moderator', 'pr'] },
      { title: 'تقارير المتابعة', href: '/follow-up/reports', icon: BarChart3, roles: ['admin', 'moderator'] },
      { title: 'أبحاث السوق', href: '/market-research', icon: FileText, roles: ['admin', 'moderator', 'market_researcher'] },
    ],
  },
  {
    title: 'الإبداع',
    items: [
      { title: 'القسم الإبداعي', href: '/creative', icon: Sparkles, roles: ['admin', 'content', 'creative', 'designer'] },
    ],
  },
  {
    title: 'الإدارة',
    items: [
      { title: 'المستخدمون', href: '/users', icon: Users },
      { title: 'الحضور', href: '/attendance', icon: UserCheck },
      { title: 'التقارير اليومية', href: '/daily-reports', icon: FileText },
      { title: 'الحسابات', href: '/accounts', icon: Building },
      { title: 'الكورسات', href: '/courses', icon: GraduationCap },
    ],
  },
  {
    title: 'التسويق',
    items: [
      { title: 'الميديا باير', href: '/media-buyer', icon: Megaphone },
      { title: 'رؤى إعلانية', href: '/ad-insights', icon: TrendingUp, roles: ['admin', 'media_buyer'] },
      { title: 'التقارير', href: '/reports', icon: Presentation },
      { title: 'تقارير أداء الفريق', href: '/team-performance', icon: BarChart3, roles: ['admin', 'moderator'] },
    ],
  },
  {
    title: 'التواصل',
    items: [
        { title: 'الإشعارات', href: '/notifications', icon: Bell },
        { title: 'المحادثات الجماعية', href: '/group-chat', icon: Users },
    ]
  },
  {
    items: [
      { title: 'الملف الشخصي', href: '/profile', icon: User },
      { title: 'الإعدادات', href: '/settings', icon: Settings },
    ],
  },
];
