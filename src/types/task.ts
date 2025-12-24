// ========================================
// Task Types & Interfaces
// ========================================

export type TaskStatus = 'todo' | 'in_progress' | 'review' | 'completed' | 'cancelled';
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';
export type TaskCategory = 'general' | 'client' | 'marketing' | 'content' | 'design' | 'development' | 'meeting' | 'follow_up';

export interface Task {
  id: string;
  title: string;
  description?: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  category: TaskCategory;
  
  // Relationships
  assigned_to?: string | null; // User ID
  created_by: string; // User ID
  client_id?: string | null; // Optional client relation
  
  // Dates
  due_date?: string | null;
  start_date?: string | null;
  completed_at?: string | null;
  created_at: string;
  updated_at: string;
  
  // Additional info
  estimated_hours?: number | null;
  actual_hours?: number | null;
  tags?: string[] | null;
  attachments?: string[] | null;
  
  // Progress
  progress?: number; // 0-100
  
  // Nested relations (populated)
  assigned_user?: {
    id: string;
    name: string;
    email: string;
    photo_url?: string | null;
  } | null;
  creator?: {
    id: string;
    name: string;
    email: string;
  } | null;
  client?: {
    id: string;
    name: string;
    company_name?: string | null;
  } | null;
  subtasks?: SubTask[];
  comments?: TaskComment[];
}

export interface SubTask {
  id: string;
  task_id: string;
  title: string;
  is_completed: boolean;
  created_at: string;
  completed_at?: string | null;
}

export interface TaskComment {
  id: string;
  task_id: string;
  user_id: string;
  content: string;
  created_at: string;
  updated_at: string;
  user?: {
    id: string;
    name: string;
    photo_url?: string | null;
  };
}

export interface TaskFilter {
  status?: TaskStatus | TaskStatus[];
  priority?: TaskPriority | TaskPriority[];
  category?: TaskCategory | TaskCategory[];
  assigned_to?: string;
  created_by?: string;
  client_id?: string;
  search?: string;
  due_date_from?: string;
  due_date_to?: string;
  is_overdue?: boolean;
}

export interface CreateTaskInput {
  title: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  category?: TaskCategory;
  assigned_to?: string;
  client_id?: string;
  due_date?: string;
  start_date?: string;
  estimated_hours?: number;
  tags?: string[];
}

export interface UpdateTaskInput extends Partial<CreateTaskInput> {
  id: string;
  completed_at?: string | null;
  actual_hours?: number;
  progress?: number;
}

// ========================================
// Kanban Board Types
// ========================================

export interface KanbanColumn {
  id: TaskStatus;
  title: string;
  color: string;
  tasks: Task[];
}

export const TASK_STATUS_CONFIG: Record<TaskStatus, { label: string; color: string; bgColor: string }> = {
  todo: { label: 'قيد الانتظار', color: 'text-gray-600', bgColor: 'bg-gray-100' },
  in_progress: { label: 'قيد التنفيذ', color: 'text-blue-600', bgColor: 'bg-blue-100' },
  review: { label: 'قيد المراجعة', color: 'text-yellow-600', bgColor: 'bg-yellow-100' },
  completed: { label: 'مكتمل', color: 'text-green-600', bgColor: 'bg-green-100' },
  cancelled: { label: 'ملغي', color: 'text-red-600', bgColor: 'bg-red-100' },
};

export const TASK_PRIORITY_CONFIG: Record<TaskPriority, { label: string; color: string; bgColor: string }> = {
  low: { label: 'منخفضة', color: 'text-gray-600', bgColor: 'bg-gray-100' },
  medium: { label: 'متوسطة', color: 'text-blue-600', bgColor: 'bg-blue-100' },
  high: { label: 'عالية', color: 'text-orange-600', bgColor: 'bg-orange-100' },
  urgent: { label: 'عاجل', color: 'text-red-600', bgColor: 'bg-red-100' },
};

export const TASK_CATEGORY_CONFIG: Record<TaskCategory, { label: string; icon: string }> = {
  general: { label: 'عام', icon: 'FileText' },
  client: { label: 'عميل', icon: 'Users' },
  marketing: { label: 'تسويق', icon: 'Megaphone' },
  content: { label: 'محتوى', icon: 'PenTool' },
  design: { label: 'تصميم', icon: 'Palette' },
  development: { label: 'تطوير', icon: 'Code' },
  meeting: { label: 'اجتماع', icon: 'Calendar' },
  follow_up: { label: 'متابعة', icon: 'PhoneCall' },
};

// ========================================
// Task Statistics
// ========================================

export interface TaskStatistics {
  total: number;
  byStatus: Record<TaskStatus, number>;
  byPriority: Record<TaskPriority, number>;
  overdue: number;
  completedThisWeek: number;
  completedThisMonth: number;
  averageCompletionTime: number; // in hours
}
