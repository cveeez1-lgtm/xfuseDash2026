'use client';

import { useEffect, useState } from 'react';
import { createBrowserClient } from '@/lib/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Clock, 
  CheckCircle2, 
  AlertTriangle, 
  ArrowLeft,
  CalendarDays,
  Loader2
} from 'lucide-react';
import Link from 'next/link';
import { formatDistanceToNow } from 'date-fns';
import { ar } from 'date-fns/locale';

interface Task {
  id: string;
  title: string;
  status: string;
  priority: string;
  due_date: string | null;
  created_at: string;
}

const priorityConfig: Record<string, { label: string; color: string; bgColor: string }> = {
  low: { label: 'منخفضة', color: 'text-gray-600', bgColor: 'bg-gray-100 dark:bg-gray-800' },
  medium: { label: 'متوسطة', color: 'text-blue-600', bgColor: 'bg-blue-100 dark:bg-blue-900/30' },
  high: { label: 'عالية', color: 'text-orange-600', bgColor: 'bg-orange-100 dark:bg-orange-900/30' },
  urgent: { label: 'عاجلة', color: 'text-red-600', bgColor: 'bg-red-100 dark:bg-red-900/30' },
};

const statusConfig: Record<string, { label: string; icon: React.ReactNode }> = {
  todo: { label: 'قيد الانتظار', icon: <Clock className="h-3 w-3" /> },
  in_progress: { label: 'قيد التنفيذ', icon: <Loader2 className="h-3 w-3 animate-spin" /> },
  review: { label: 'قيد المراجعة', icon: <AlertTriangle className="h-3 w-3" /> },
  completed: { label: 'مكتملة', icon: <CheckCircle2 className="h-3 w-3" /> },
};

export function UpcomingTasksWidget() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    const fetchTasks = async () => {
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

      // Fetch upcoming tasks (not completed, ordered by due date)
      const { data, error } = await supabase
        .from('tasks')
        .select('id, title, status, priority, due_date, created_at')
        .neq('status', 'completed')
        .order('due_date', { ascending: true, nullsFirst: false })
        .order('priority', { ascending: false })
        .limit(5);

      if (error) {
        console.error('Error fetching tasks:', error);
      } else {
        setTasks(data || []);
      }
      setLoading(false);
    };

    fetchTasks();
  }, []);

  const isOverdue = (dueDate: string | null) => {
    if (!dueDate) return false;
    return new Date(dueDate) < new Date();
  };

  const formatDueDate = (dueDate: string | null) => {
    if (!dueDate) return 'بدون تاريخ';
    const date = new Date(dueDate);
    const now = new Date();
    
    if (isOverdue(dueDate)) {
      return `متأخر ${formatDistanceToNow(date, { locale: ar })}`;
    }
    
    return formatDistanceToNow(date, { locale: ar, addSuffix: true });
  };

  return (
    <Card className="h-full">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base sm:text-lg flex items-center gap-2">
            <CalendarDays className="h-5 w-5 text-primary" />
            المهام القادمة
          </CardTitle>
          <Link href="/tasks">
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
        ) : tasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center px-4">
            <CheckCircle2 className="h-10 w-10 text-green-500 mb-2" />
            <p className="text-sm text-muted-foreground">
              لا توجد مهام معلقة
            </p>
            <Link href="/tasks">
              <Button variant="link" size="sm" className="mt-2">
                إضافة مهمة جديدة
              </Button>
            </Link>
          </div>
        ) : (
          <ScrollArea className="h-[280px]">
            <div className="divide-y">
              {tasks.map((task) => {
                const priority = priorityConfig[task.priority] || priorityConfig.medium;
                const status = statusConfig[task.status] || statusConfig.todo;
                const overdue = isOverdue(task.due_date);

                return (
                  <Link 
                    key={task.id} 
                    href={`/tasks?task=${task.id}`}
                    className="block"
                  >
                    <div className="p-3 sm:p-4 hover:bg-muted/50 transition-colors cursor-pointer">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">
                            {task.title}
                          </p>
                          <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                            <Badge 
                              variant="outline" 
                              className={`text-[10px] ${priority.color} ${priority.bgColor} border-0`}
                            >
                              {priority.label}
                            </Badge>
                            <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
                              {status.icon}
                              {status.label}
                            </span>
                          </div>
                        </div>
                        <div className={`text-[10px] sm:text-xs shrink-0 ${overdue ? 'text-red-500 font-medium' : 'text-muted-foreground'}`}>
                          {formatDueDate(task.due_date)}
                        </div>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );
}
