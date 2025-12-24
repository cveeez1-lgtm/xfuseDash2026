'use client';

import { useEffect, useState } from 'react';
import { createBrowserClient } from '@/lib/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Activity, 
  ArrowLeft,
  Loader2,
  UserPlus,
  CheckCircle2,
  Clock,
  FileText,
  MessageSquare,
  Bell
} from 'lucide-react';
import Link from 'next/link';
import { formatDistanceToNow } from 'date-fns';
import { ar } from 'date-fns/locale';

interface ActivityItem {
  id: string;
  type: string;
  title: string;
  message: string;
  created_at: string;
  action_url?: string;
}

const activityIcons: Record<string, { icon: React.ReactNode; color: string }> = {
  client_added: { icon: <UserPlus className="h-4 w-4" />, color: 'text-blue-500 bg-blue-100 dark:bg-blue-900/30' },
  task_completed: { icon: <CheckCircle2 className="h-4 w-4" />, color: 'text-green-500 bg-green-100 dark:bg-green-900/30' },
  task_assigned: { icon: <Clock className="h-4 w-4" />, color: 'text-orange-500 bg-orange-100 dark:bg-orange-900/30' },
  report_submitted: { icon: <FileText className="h-4 w-4" />, color: 'text-purple-500 bg-purple-100 dark:bg-purple-900/30' },
  message: { icon: <MessageSquare className="h-4 w-4" />, color: 'text-sky-500 bg-sky-100 dark:bg-sky-900/30' },
  default: { icon: <Bell className="h-4 w-4" />, color: 'text-gray-500 bg-gray-100 dark:bg-gray-900/30' },
};

export function RecentActivityWidget() {
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    const fetchActivities = async () => {
      const supabase = createBrowserClient();
      
      // Get current user
      const { data: { user: authUser } } = await supabase.auth.getUser();
      if (!authUser) return;

      const { data: user } = await supabase
        .from('users')
        .select('id')
        .eq('uid', authUser.id)
        .single();

      if (!user) return;
      setUserId(user.id);

      // Fetch recent notifications as activity
      const { data, error } = await supabase
        .from('notifications')
        .select('id, type, title, message, created_at, action_url')
        .order('created_at', { ascending: false })
        .limit(8);

      if (error) {
        console.error('Error fetching activities:', error);
      } else {
        setActivities(data || []);
      }
      setLoading(false);
    };

    fetchActivities();
  }, []);

  const getActivityConfig = (type: string) => {
    return activityIcons[type] || activityIcons.default;
  };

  return (
    <Card className="h-full">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base sm:text-lg flex items-center gap-2">
            <Activity className="h-5 w-5 text-primary" />
            النشاط الأخير
          </CardTitle>
          <Link href="/notifications">
            <Button variant="ghost" size="sm" className="text-xs">
              عرض الكل
              <ArrowLeft className="h-3 w-3 mr-1" />
            </Button>
          </Link>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        {loading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : activities.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center px-4">
            <Activity className="h-10 w-10 text-muted-foreground/30 mb-2" />
            <p className="text-sm text-muted-foreground">
              لا يوجد نشاط حديث
            </p>
          </div>
        ) : (
          <ScrollArea className="h-[320px]">
            <div className="relative px-4">
              {/* Timeline line */}
              <div className="absolute right-7 top-0 bottom-0 w-px bg-border" />
              
              <div className="space-y-4 py-2">
                {activities.map((activity, index) => {
                  const config = getActivityConfig(activity.type);

                  return (
                    <div key={activity.id} className="relative flex gap-3">
                      {/* Icon */}
                      <div className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${config.color}`}>
                        {config.icon}
                      </div>
                      
                      {/* Content */}
                      <div className="flex-1 min-w-0 pb-4">
                        <p className="text-sm font-medium line-clamp-1">
                          {activity.title}
                        </p>
                        <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">
                          {activity.message}
                        </p>
                        <p className="text-[10px] text-muted-foreground mt-1">
                          {formatDistanceToNow(new Date(activity.created_at), { locale: ar, addSuffix: true })}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );
}
