'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import type {
  Task,
  TaskStatus,
  TaskFilter,
  CreateTaskInput,
  UpdateTaskInput,
  SubTask,
  TaskComment,
  TaskStatistics,
  KanbanColumn,
  TASK_STATUS_CONFIG,
} from '@/types/task';

// ========================================
// Main Tasks Hook
// ========================================

export function useTasks(initialFilter?: TaskFilter) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(false);  // Start with false
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<TaskFilter>(initialFilter || {});
  const [dbUserId, setDbUserId] = useState<string | null>(null);
  const [initialLoadDone, setInitialLoadDone] = useState(false);
  
  const supabase = createClient();
  const { user } = useAuth();
  const { toast } = useToast();

  // Get the database user ID (users.id) from auth uid
  useEffect(() => {
    const fetchDbUserId = async () => {
      if (!user) return;
      
      const { data } = await supabase
        .from('users')
        .select('id')
        .eq('uid', user.id)
        .single();
      
      if (data) {
        setDbUserId(data.id);
      }
    };
    
    fetchDbUserId();
  }, [user, supabase]);

  // Fetch tasks with filters
  const fetchTasks = useCallback(async () => {
    if (!user) {
      console.log('fetchTasks: No user, skipping');
      setLoading(false);
      return;
    }
    
    console.log('fetchTasks: Starting...');
    setLoading(true);
    setError(null);
    
    try {
      let query = supabase
        .from('tasks')
        .select('*')
        .order('created_at', { ascending: false });

      // Apply filters
      if (filter.status) {
        if (Array.isArray(filter.status)) {
          query = query.in('status', filter.status);
        } else {
          query = query.eq('status', filter.status);
        }
      }

      if (filter.priority) {
        if (Array.isArray(filter.priority)) {
          query = query.in('priority', filter.priority);
        } else {
          query = query.eq('priority', filter.priority);
        }
      }

      if (filter.category) {
        if (Array.isArray(filter.category)) {
          query = query.in('category', filter.category);
        } else {
          query = query.eq('category', filter.category);
        }
      }

      if (filter.assigned_to) {
        query = query.eq('assigned_to', filter.assigned_to);
      }

      if (filter.created_by) {
        query = query.eq('created_by', filter.created_by);
      }

      if (filter.client_id) {
        query = query.eq('client_id', filter.client_id);
      }

      if (filter.search) {
        query = query.or(`title.ilike.%${filter.search}%,description.ilike.%${filter.search}%`);
      }

      if (filter.due_date_from) {
        query = query.gte('due_date', filter.due_date_from);
      }

      if (filter.due_date_to) {
        query = query.lte('due_date', filter.due_date_to);
      }

      if (filter.is_overdue) {
        const today = new Date().toISOString().split('T')[0];
        query = query.lt('due_date', today).neq('status', 'completed').neq('status', 'cancelled');
      }

      const { data: tasksData, error: fetchError } = await query;

      if (fetchError) throw fetchError;

      // Type for task from database
      type TaskRecord = {
        id: string;
        assigned_to?: string | null;
        created_by: string;
        client_id?: string | null;
        [key: string]: unknown;
      };

      // Fetch users and clients to enrich tasks
      const userIds = [...new Set((tasksData as TaskRecord[] | null)?.flatMap((t: TaskRecord) => [t.assigned_to, t.created_by].filter(Boolean) as string[]) || [])];
      const clientIds = [...new Set((tasksData as TaskRecord[] | null)?.map((t: TaskRecord) => t.client_id).filter(Boolean) as string[] || [])];

      // Fetch users
      type UserRecord = { id: string; name: string; photo_url?: string | null };
      const usersMap: Record<string, UserRecord> = {};
      if (userIds.length > 0) {
        const { data: usersData } = await supabase
          .from('users')
          .select('id, name, photo_url')
          .in('id', userIds);
        
        (usersData as UserRecord[] | null)?.forEach((u: UserRecord) => {
          usersMap[u.id] = u;
        });
      }

      // Fetch clients
      type ClientRecord = { id: string; name: string; business_name?: string | null };
      const clientsMap: Record<string, ClientRecord> = {};
      if (clientIds.length > 0) {
        const { data: clientsData } = await supabase
          .from('clients')
          .select('id, name, business_name')
          .in('id', clientIds);
        
        (clientsData as ClientRecord[] | null)?.forEach((c: ClientRecord) => {
          clientsMap[c.id] = c;
        });
      }

      // Enrich tasks with user and client data
      const enrichedTasks = (tasksData as TaskRecord[] | null)?.map((task: TaskRecord) => ({
        ...task,
        assigned_user: task.assigned_to ? usersMap[task.assigned_to] : null,
        creator: task.created_by ? usersMap[task.created_by] : null,
        client: task.client_id ? clientsMap[task.client_id] : null,
      })) || [];

      console.log('Fetch tasks result:', { count: enrichedTasks.length });

      setTasks(enrichedTasks as Task[]);
      console.log('fetchTasks: Setting loading to false');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'فشل في تحميل المهام';
      setError(message);
      console.error('Error fetching tasks:', message);
    } finally {
      console.log('fetchTasks: Finally - setting loading false');
      setLoading(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, supabase]);

  // Create task
  const createTask = useCallback(async (input: CreateTaskInput): Promise<Task | null> => {
    if (!user || !dbUserId) {
      toast({
        title: 'خطأ',
        description: 'يجب تسجيل الدخول لإنشاء مهمة',
        variant: 'destructive',
      });
      return null;
    }

    try {
      const { data, error } = await supabase
        .from('tasks')
        .insert({
          ...input,
          created_by: dbUserId,  // Use database user ID, not auth UID
          status: input.status || 'todo',
          priority: input.priority || 'medium',
          category: input.category || 'general',
        })
        .select('*')
        .single();

      if (error) throw error;

      setTasks(prev => [data, ...prev]);
      
      toast({
        title: 'تم إنشاء المهمة',
        description: `تم إنشاء المهمة "${input.title}" بنجاح`,
      });

      return data;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'فشل في إنشاء المهمة';
      console.error('Error creating task:', err);
      toast({
        title: 'خطأ',
        description: message,
        variant: 'destructive',
      });
      return null;
    }
  }, [user, dbUserId, supabase, toast]);

  // Update task
  const updateTask = useCallback(async (input: UpdateTaskInput): Promise<Task | null> => {
    try {
      const { id, ...updateData } = input;

      // If marking as completed, set completed_at
      if (updateData.status === 'completed' && !updateData.completed_at) {
        updateData.completed_at = new Date().toISOString();
      }

      const { data, error } = await supabase
        .from('tasks')
        .update({
          ...updateData,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .select('*')
        .single();

      if (error) throw error;

      setTasks(prev => prev.map(t => t.id === id ? data : t));
      
      toast({
        title: 'تم تحديث المهمة',
        description: 'تم حفظ التغييرات بنجاح',
      });

      return data;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'فشل في تحديث المهمة';
      toast({
        title: 'خطأ',
        description: message,
        variant: 'destructive',
      });
      return null;
    }
  }, [supabase, toast]);

  // Delete task
  const deleteTask = useCallback(async (taskId: string): Promise<boolean> => {
    try {
      const { error } = await supabase
        .from('tasks')
        .delete()
        .eq('id', taskId);

      if (error) throw error;

      setTasks(prev => prev.filter(t => t.id !== taskId));
      
      toast({
        title: 'تم حذف المهمة',
        description: 'تم حذف المهمة بنجاح',
      });

      return true;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'فشل في حذف المهمة';
      toast({
        title: 'خطأ',
        description: message,
        variant: 'destructive',
      });
      return false;
    }
  }, [supabase, toast]);

  // Update task status (for drag & drop)
  const updateTaskStatus = useCallback(async (taskId: string, newStatus: TaskStatus): Promise<boolean> => {
    try {
      const updateData: Partial<Task> = {
        status: newStatus,
        updated_at: new Date().toISOString(),
      };

      if (newStatus === 'completed') {
        updateData.completed_at = new Date().toISOString();
      }

      const { error } = await supabase
        .from('tasks')
        .update(updateData)
        .eq('id', taskId);

      if (error) throw error;

      setTasks(prev => prev.map(t => 
        t.id === taskId ? { ...t, ...updateData } : t
      ));

      return true;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'فشل في تحديث حالة المهمة';
      toast({
        title: 'خطأ',
        description: message,
        variant: 'destructive',
      });
      return false;
    }
  }, [supabase, toast]);

  // Kanban columns
  const kanbanColumns = useMemo((): KanbanColumn[] => {
    const statusOrder: TaskStatus[] = ['todo', 'in_progress', 'review', 'completed'];
    
    return statusOrder.map(status => ({
      id: status,
      title: status === 'todo' ? 'قيد الانتظار' : 
             status === 'in_progress' ? 'قيد التنفيذ' :
             status === 'review' ? 'قيد المراجعة' : 'مكتمل',
      color: status === 'todo' ? 'gray' :
             status === 'in_progress' ? 'blue' :
             status === 'review' ? 'yellow' : 'green',
      tasks: tasks.filter(t => t.status === status),
    }));
  }, [tasks]);

  // Statistics
  const statistics = useMemo((): TaskStatistics => {
    const now = new Date();
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - 7);
    const monthStart = new Date(now);
    monthStart.setMonth(now.getMonth() - 1);

    const completedTasks = tasks.filter(t => t.status === 'completed' && t.completed_at);
    
    let totalCompletionTime = 0;
    completedTasks.forEach(task => {
      if (task.completed_at && task.created_at) {
        const created = new Date(task.created_at).getTime();
        const completed = new Date(task.completed_at).getTime();
        totalCompletionTime += (completed - created) / (1000 * 60 * 60); // hours
      }
    });

    return {
      total: tasks.length,
      byStatus: {
        todo: tasks.filter(t => t.status === 'todo').length,
        in_progress: tasks.filter(t => t.status === 'in_progress').length,
        review: tasks.filter(t => t.status === 'review').length,
        completed: tasks.filter(t => t.status === 'completed').length,
        cancelled: tasks.filter(t => t.status === 'cancelled').length,
      },
      byPriority: {
        low: tasks.filter(t => t.priority === 'low').length,
        medium: tasks.filter(t => t.priority === 'medium').length,
        high: tasks.filter(t => t.priority === 'high').length,
        urgent: tasks.filter(t => t.priority === 'urgent').length,
      },
      overdue: tasks.filter(t => {
        if (!t.due_date || t.status === 'completed' || t.status === 'cancelled') return false;
        return new Date(t.due_date) < now;
      }).length,
      completedThisWeek: completedTasks.filter(t => 
        t.completed_at && new Date(t.completed_at) >= weekStart
      ).length,
      completedThisMonth: completedTasks.filter(t => 
        t.completed_at && new Date(t.completed_at) >= monthStart
      ).length,
      averageCompletionTime: completedTasks.length > 0 
        ? totalCompletionTime / completedTasks.length 
        : 0,
    };
  }, [tasks]);

  // Initial fetch
  useEffect(() => {
    if (user && !initialLoadDone) {
      setInitialLoadDone(true);
      fetchTasks();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, initialLoadDone]);

  // Real-time subscription - separate from fetchTasks to avoid loops
  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel('tasks-changes')
      .on(
        'postgres_changes' as any,
        { event: 'INSERT', schema: 'public', table: 'tasks' },
        (payload: { new: unknown }) => {
          console.log('Task inserted:', payload);
          // Add new task to the list without full refetch
          setTasks(prev => [payload.new as Task, ...prev]);
        }
      )
      .on(
        'postgres_changes' as any,
        { event: 'UPDATE', schema: 'public', table: 'tasks' },
        (payload: { new: unknown }) => {
          console.log('Task updated:', payload);
          const updated = payload.new as Task;
          setTasks(prev => prev.map(t => t.id === updated.id ? updated : t));
        }
      )
      .on(
        'postgres_changes' as any,
        { event: 'DELETE', schema: 'public', table: 'tasks' },
        (payload: { old: { id: string } }) => {
          console.log('Task deleted:', payload);
          setTasks(prev => prev.filter(t => t.id !== payload.old.id));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  return {
    tasks,
    loading,
    error,
    filter,
    setFilter,
    fetchTasks,
    createTask,
    updateTask,
    deleteTask,
    updateTaskStatus,
    kanbanColumns,
    statistics,
  };
}

// ========================================
// Subtasks Hook
// ========================================

export function useSubtasks(taskId: string) {
  const [subtasks, setSubtasks] = useState<SubTask[]>([]);
  const [loading, setLoading] = useState(false);
  
  const supabase = createClient();
  const { toast } = useToast();

  const fetchSubtasks = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('subtasks')
        .select('*')
        .eq('task_id', taskId)
        .order('created_at', { ascending: true });

      if (error) throw error;
      setSubtasks(data || []);
    } catch (err) {
      console.error('Error fetching subtasks:', err);
    } finally {
      setLoading(false);
    }
  }, [taskId, supabase]);

  const addSubtask = useCallback(async (title: string): Promise<SubTask | null> => {
    try {
      const { data, error } = await supabase
        .from('subtasks')
        .insert({ task_id: taskId, title, is_completed: false })
        .select()
        .single();

      if (error) throw error;
      setSubtasks(prev => [...prev, data]);
      return data;
    } catch (err) {
      toast({
        title: 'خطأ',
        description: 'فشل في إضافة المهمة الفرعية',
        variant: 'destructive',
      });
      return null;
    }
  }, [taskId, supabase, toast]);

  const toggleSubtask = useCallback(async (subtaskId: string, isCompleted: boolean) => {
    try {
      const { error } = await supabase
        .from('subtasks')
        .update({ 
          is_completed: isCompleted,
          completed_at: isCompleted ? new Date().toISOString() : null,
        })
        .eq('id', subtaskId);

      if (error) throw error;
      
      setSubtasks(prev => prev.map(s => 
        s.id === subtaskId ? { ...s, is_completed: isCompleted } : s
      ));
    } catch (err) {
      toast({
        title: 'خطأ',
        description: 'فشل في تحديث المهمة الفرعية',
        variant: 'destructive',
      });
    }
  }, [supabase, toast]);

  const deleteSubtask = useCallback(async (subtaskId: string) => {
    try {
      const { error } = await supabase
        .from('subtasks')
        .delete()
        .eq('id', subtaskId);

      if (error) throw error;
      setSubtasks(prev => prev.filter(s => s.id !== subtaskId));
    } catch (err) {
      toast({
        title: 'خطأ',
        description: 'فشل في حذف المهمة الفرعية',
        variant: 'destructive',
      });
    }
  }, [supabase, toast]);

  useEffect(() => {
    if (taskId) fetchSubtasks();
  }, [taskId, fetchSubtasks]);

  const progress = useMemo(() => {
    if (subtasks.length === 0) return 0;
    const completed = subtasks.filter(s => s.is_completed).length;
    return Math.round((completed / subtasks.length) * 100);
  }, [subtasks]);

  return {
    subtasks,
    loading,
    progress,
    addSubtask,
    toggleSubtask,
    deleteSubtask,
    fetchSubtasks,
  };
}

// ========================================
// Task Comments Hook
// ========================================

export function useTaskComments(taskId: string) {
  const [comments, setComments] = useState<TaskComment[]>([]);
  const [loading, setLoading] = useState(false);
  
  const supabase = createClient();
  const { user } = useAuth();
  const { toast } = useToast();

  const fetchComments = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('task_comments')
        .select(`
          *,
          user:users(id, full_name, avatar_url)
        `)
        .eq('task_id', taskId)
        .order('created_at', { ascending: true });

      if (error) throw error;
      setComments(data || []);
    } catch (err) {
      console.error('Error fetching comments:', err);
    } finally {
      setLoading(false);
    }
  }, [taskId, supabase]);

  const addComment = useCallback(async (content: string): Promise<TaskComment | null> => {
    if (!user) return null;

    try {
      const { data, error } = await supabase
        .from('task_comments')
        .insert({ task_id: taskId, user_id: user.id, content })
        .select(`
          *,
          user:users(id, full_name, avatar_url)
        `)
        .single();

      if (error) throw error;
      setComments(prev => [...prev, data]);
      return data;
    } catch (err) {
      toast({
        title: 'خطأ',
        description: 'فشل في إضافة التعليق',
        variant: 'destructive',
      });
      return null;
    }
  }, [taskId, user, supabase, toast]);

  const deleteComment = useCallback(async (commentId: string) => {
    try {
      const { error } = await supabase
        .from('task_comments')
        .delete()
        .eq('id', commentId);

      if (error) throw error;
      setComments(prev => prev.filter(c => c.id !== commentId));
    } catch (err) {
      toast({
        title: 'خطأ',
        description: 'فشل في حذف التعليق',
        variant: 'destructive',
      });
    }
  }, [supabase, toast]);

  useEffect(() => {
    if (taskId) fetchComments();
  }, [taskId, fetchComments]);

  return {
    comments,
    loading,
    addComment,
    deleteComment,
    fetchComments,
  };
}

// ========================================
// My Tasks Hook (Quick access for current user)
// ========================================

export function useMyTasks() {
  const { user } = useAuth();
  
  return useTasks({
    assigned_to: user?.id,
  });
}
