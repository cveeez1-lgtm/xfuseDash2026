'use client';

import { SidebarTrigger } from '@/components/ui/sidebar';
import { NotificationBellDropdown } from '@/components/notifications/notification-bell-dropdown';
import AttendanceNotificationBell from '@/components/attendance/attendance-notification-bell';
import { useEffect, useState } from 'react';
import { createBrowserClient } from '@/lib/supabase/client';
import { ThemeToggle } from './theme-toggle';
import { Menu } from 'lucide-react';
import { User } from '@/lib/types';

interface PageHeaderProps {
  title: string;
  description?: string;
  children?: React.ReactNode;
  showNotifications?: boolean;
}

export function PageHeader({ title, description, children, showNotifications = true }: PageHeaderProps) {
  const [userId, setUserId] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  useEffect(() => {
    const getUserData = async () => {
      const supabase = createBrowserClient();
      const { data: { user: authUser } } = await supabase.auth.getUser();

      if (authUser) {
        const { data: user } = await supabase
          .from('users')
          .select('*')
          .eq('uid', authUser.id)
          .single();

        if (user) {
          setUserId(user.id);
          setCurrentUser(user);
        }
      }
    };

    getUserData();
  }, []);

  return (
    <div className="sticky top-0 z-40 border-b border-border/60 bg-background/95 backdrop-blur-md supports-[backdrop-filter]:bg-background/80">
      <div className="flex items-center justify-between gap-2 px-3 py-2.5 md:gap-3 md:px-4 md:py-3 lg:px-8">
        {/* Left: Sidebar trigger + Title */}
        <div className="flex items-center gap-2 md:gap-3 min-w-0 flex-1">
          {/* Mobile Hamburger Menu - Highly Visible */}
          <SidebarTrigger className="inline-flex h-11 w-11 md:h-10 md:w-10 items-center justify-center rounded-lg md:rounded-xl border-2 md:border border-primary/60 md:border-border/60 bg-primary/10 md:bg-card/70 shadow-md md:shadow-sm shrink-0 hover:bg-primary/20 active:scale-95 transition-all">
            <Menu className="h-5 w-5 md:h-4 md:w-4 text-primary md:text-foreground" />
            <span className="sr-only">Toggle navigation menu</span>
          </SidebarTrigger>

          <div className="hidden sm:flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-accent text-primary-foreground shadow-md shrink-0">
            <span className="text-xs font-bold tracking-tight">XF</span>
          </div>

          <div className="min-w-0 space-y-0">
            <h1 className="text-sm sm:text-base md:text-lg lg:text-xl font-semibold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent truncate leading-tight">
              {title}
            </h1>
            {description && (
              <p className="hidden sm:block text-xs md:text-sm text-muted-foreground truncate">
                {description}
              </p>
            )}
          </div>
        </div>

        {/* Right: Notifications + Actions */}
        <div className="flex items-center gap-1.5 md:gap-2 shrink-0">
          {/* Attendance Notifications */}
          {showNotifications && currentUser && (
            <AttendanceNotificationBell currentUser={currentUser} />
          )}
          {/* General Notifications */}
          {showNotifications && userId && (
            <div className="hidden sm:block">
              <NotificationBellDropdown userId={userId} />
            </div>
          )}
          <ThemeToggle />
          {children}
        </div>
      </div>
    </div>
  );
}
