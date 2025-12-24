'use client';

import { useState } from 'react';
import {
  Plus,
  Search,
  Filter,
  LayoutGrid,
  List,
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  BarChart3,
  RefreshCw,
  Download,
  FileText,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuCheckboxItem,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { KanbanBoard } from '@/components/tasks/kanban-board';
import { TaskCard, TaskListItem } from '@/components/tasks/task-card';
import { TaskFormDialog } from '@/components/tasks/task-form-dialog';
import { TaskDetailsSheet } from '@/components/tasks/task-details-sheet';
import { useTasks } from '@/hooks/use-tasks';
import { useUsers } from '@/hooks/use-auth';
import { exportToExcel, exportToCSV } from '@/lib/excel-export';
import { generatePDFReport, downloadPDF } from '@/lib/pdf-export';
import { useToast } from '@/hooks/use-toast';
import type { Task, TaskStatus, TaskPriority, CreateTaskInput, UpdateTaskInput } from '@/types/task';
import { TASK_STATUS_CONFIG, TASK_PRIORITY_CONFIG } from '@/types/task';

// ========================================
// Stats Card Component
// ========================================
interface StatsCardProps {
  title: string;
  value: number;
  icon: React.ReactNode;
  description?: string;
  trend?: 'up' | 'down' | 'neutral';
  className?: string;
}

function StatsCard({ title, value, icon, description, trend, className }: StatsCardProps) {
  return (
    <Card className={className}>
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">{title}</p>
            <p className="text-2xl font-bold">{value}</p>
            {description && (
              <p className="text-xs text-muted-foreground mt-1">{description}</p>
            )}
          </div>
          <div className="p-3 bg-primary/10 rounded-full text-primary">
            {icon}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ========================================
// Main Tasks Page
// ========================================
export default function TasksPage() {
  const [view, setView] = useState<'kanban' | 'list'>('kanban');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPriorities, setSelectedPriorities] = useState<TaskPriority[]>([]);
  const [selectedAssignee, setSelectedAssignee] = useState<string>('');
  
  // Dialogs state
  const [formDialogOpen, setFormDialogOpen] = useState(false);
  const [detailsSheetOpen, setDetailsSheetOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [defaultStatus, setDefaultStatus] = useState<TaskStatus>('todo');

  // Hooks
  const {
    tasks,
    loading,
    filter,
    setFilter,
    fetchTasks,
    createTask,
    updateTask,
    deleteTask,
    updateTaskStatus,
    kanbanColumns,
    statistics,
  } = useTasks();
  
  const { users } = useUsers();
  const { toast } = useToast();

  // Export handlers
  const handleExportPDF = () => {
    const reportData = {
      title: 'XFuse - تقرير المهام',
      date: new Date().toLocaleDateString('ar-EG', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }),
      stats: [
        { label: 'إجمالي المهام', value: statistics.total },
        { label: 'قيد الانتظار', value: statistics.byStatus.todo || 0 },
        { label: 'قيد التنفيذ', value: statistics.byStatus.in_progress || 0 },
        { label: 'قيد المراجعة', value: statistics.byStatus.review || 0 },
        { label: 'مكتملة', value: statistics.byStatus.completed || 0 },
        { label: 'متأخرة', value: statistics.overdue },
      ],
      sections: [
        {
          title: 'قائمة المهام',
          columns: ['العنوان', 'الحالة', 'الأولوية', 'تاريخ الإنشاء'],
          data: tasks.map(task => [
            task.title,
            TASK_STATUS_CONFIG[task.status]?.label || task.status,
            TASK_PRIORITY_CONFIG[task.priority]?.label || task.priority,
            new Date(task.created_at).toLocaleDateString('ar-EG'),
          ]),
        },
      ],
    };

    const doc = generatePDFReport(reportData);
    downloadPDF(doc, `tasks-report-${Date.now()}`);
    toast({ title: 'تم التصدير بنجاح', description: 'تم تصدير تقرير المهام بصيغة PDF' });
  };

  const handleExportExcel = () => {
    const data = tasks.map(task => ({
      'العنوان': task.title,
      'الوصف': task.description || '',
      'الحالة': TASK_STATUS_CONFIG[task.status]?.label || task.status,
      'الأولوية': TASK_PRIORITY_CONFIG[task.priority]?.label || task.priority,
      'تاريخ الاستحقاق': task.due_date ? new Date(task.due_date).toLocaleDateString('ar-EG') : '',
      'تاريخ الإنشاء': new Date(task.created_at).toLocaleDateString('ar-EG'),
    }));
    exportToExcel(data, `tasks-report-${Date.now()}`, 'المهام');
    toast({ title: 'تم التصدير بنجاح', description: 'تم تصدير تقرير المهام بصيغة Excel' });
  };

  const handleExportCSV = () => {
    const data = tasks.map(task => ({
      'العنوان': task.title,
      'الوصف': task.description || '',
      'الحالة': TASK_STATUS_CONFIG[task.status]?.label || task.status,
      'الأولوية': TASK_PRIORITY_CONFIG[task.priority]?.label || task.priority,
      'تاريخ الاستحقاق': task.due_date ? new Date(task.due_date).toLocaleDateString('ar-EG') : '',
      'تاريخ الإنشاء': new Date(task.created_at).toLocaleDateString('ar-EG'),
    }));
    exportToCSV(data, `tasks-report-${Date.now()}`);
    toast({ title: 'تم التصدير بنجاح', description: 'تم تصدير تقرير المهام بصيغة CSV' });
  };

  // Filter tasks locally for search
  const filteredTasks = tasks.filter(task => {
    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      if (!task.title.toLowerCase().includes(query) && 
          !task.description?.toLowerCase().includes(query)) {
        return false;
      }
    }

    // Priority filter
    if (selectedPriorities.length > 0 && !selectedPriorities.includes(task.priority)) {
      return false;
    }

    // Assignee filter
    if (selectedAssignee && task.assigned_to !== selectedAssignee) {
      return false;
    }

    return true;
  });

  // Filtered Kanban columns
  const filteredKanbanColumns = kanbanColumns.map(col => ({
    ...col,
    tasks: col.tasks.filter(task => {
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        if (!task.title.toLowerCase().includes(query) && 
            !task.description?.toLowerCase().includes(query)) {
          return false;
        }
      }
      if (selectedPriorities.length > 0 && !selectedPriorities.includes(task.priority)) {
        return false;
      }
      if (selectedAssignee && task.assigned_to !== selectedAssignee) {
        return false;
      }
      return true;
    }),
  }));

  // Handlers
  const handleAddTask = (status: TaskStatus = 'todo') => {
    setSelectedTask(null);
    setDefaultStatus(status);
    setFormDialogOpen(true);
  };

  const handleEditTask = (task: Task) => {
    setSelectedTask(task);
    setFormDialogOpen(true);
  };

  const handleViewTask = (task: Task) => {
    setSelectedTask(task);
    setDetailsSheetOpen(true);
  };

  const handleDeleteTask = async (taskId: string) => {
    await deleteTask(taskId);
    setDetailsSheetOpen(false);
  };

  const handleFormSubmit = async (data: CreateTaskInput): Promise<Task | null> => {
    if (selectedTask) {
      return await updateTask({ ...data, id: selectedTask.id } as UpdateTaskInput);
    }
    return await createTask(data);
  };

  const handleTaskMove = async (taskId: string, newStatus: TaskStatus) => {
    await updateTaskStatus(taskId, newStatus);
  };

  const togglePriority = (priority: TaskPriority) => {
    setSelectedPriorities(prev => 
      prev.includes(priority) 
        ? prev.filter(p => p !== priority)
        : [...prev, priority]
    );
  };

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedPriorities([]);
    setSelectedAssignee('');
  };

  const hasActiveFilters = searchQuery || selectedPriorities.length > 0 || selectedAssignee;

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="flex flex-col gap-3 sm:gap-4 p-3 sm:p-4 md:p-6">
          {/* Title & Actions */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold">إدارة المهام</h1>
              <p className="text-xs sm:text-sm text-muted-foreground">
                إدارة ومتابعة جميع المهام والمشاريع
              </p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <Button 
                variant="outline" 
                size="icon" 
                onClick={() => fetchTasks()}
                disabled={loading}
                className="h-9 w-9 sm:h-10 sm:w-10"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              </Button>
              
              {/* Export Dropdown */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" className="hidden sm:flex">
                    <Download className="h-4 w-4 ml-2" />
                    تصدير
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuLabel>اختر صيغة التصدير</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleExportPDF}>
                    <FileText className="h-4 w-4 ml-2 text-red-500" />
                    تصدير PDF
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={handleExportExcel}>
                    <FileText className="h-4 w-4 ml-2 text-green-600" />
                    تصدير Excel
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={handleExportCSV}>
                    <FileText className="h-4 w-4 ml-2 text-blue-500" />
                    تصدير CSV
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              
              <Button onClick={() => handleAddTask()} size="sm" className="flex-1 sm:flex-none">
                <Plus className="h-4 w-4 ml-1 sm:ml-2" />
                <span className="sm:inline">مهمة جديدة</span>
              </Button>
            </div>
          </div>

          {/* Stats Cards - Responsive */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-4">
            <StatsCard
              title="إجمالي المهام"
              value={statistics.total}
              icon={<LayoutGrid className="h-4 w-4 sm:h-5 sm:w-5" />}
              className="p-3 sm:p-4"
            />
            <StatsCard
              title="قيد التنفيذ"
              value={statistics.byStatus.in_progress}
              icon={<Clock className="h-4 w-4 sm:h-5 sm:w-5" />}
              className="p-3 sm:p-4"
            />
            <StatsCard
              title="مكتملة هذا الأسبوع"
              value={statistics.completedThisWeek}
              icon={<CheckCircle2 className="h-4 w-4 sm:h-5 sm:w-5" />}
              className="p-3 sm:p-4"
            />
            <StatsCard
              title="متأخرة"
              value={statistics.overdue}
              icon={<AlertCircle className="h-4 w-4 sm:h-5 sm:w-5" />}
              className={`p-3 sm:p-4 ${statistics.overdue > 0 ? 'border-red-200 dark:border-red-900' : ''}`}
            />
          </div>

          {/* Filters - Responsive */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-4">
            {/* Search */}
            <div className="relative flex-1 min-w-0">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="بحث في المهام..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pr-9 text-sm"
              />
            </div>

            {/* Priority Filter */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="gap-2">
                  <Filter className="h-4 w-4" />
                  الأولوية
                  {selectedPriorities.length > 0 && (
                    <Badge variant="secondary" className="mr-1">
                      {selectedPriorities.length}
                    </Badge>
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>تصفية حسب الأولوية</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {Object.entries(TASK_PRIORITY_CONFIG).map(([key, config]) => (
                  <DropdownMenuCheckboxItem
                    key={key}
                    checked={selectedPriorities.includes(key as TaskPriority)}
                    onCheckedChange={() => togglePriority(key as TaskPriority)}
                  >
                    {config.label}
                  </DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Assignee Filter */}
            <Select 
              value={selectedAssignee || 'all'} 
              onValueChange={(value: string) => setSelectedAssignee(value === 'all' ? '' : value)}
            >
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="جميع الموظفين" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">جميع الموظفين</SelectItem>
                {users?.map((user) => (
                  <SelectItem key={user.id} value={user.id}>
                    {user.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Clear Filters */}
            {hasActiveFilters && (
              <Button variant="ghost" size="sm" onClick={clearFilters}>
                مسح الفلاتر
              </Button>
            )}

            {/* View Toggle */}
            <div className="flex items-center border rounded-lg p-1 mr-auto">
              <Button
                variant={view === 'kanban' ? 'secondary' : 'ghost'}
                size="sm"
                onClick={() => setView('kanban')}
              >
                <LayoutGrid className="h-4 w-4" />
              </Button>
              <Button
                variant={view === 'list' ? 'secondary' : 'ghost'}
                size="sm"
                onClick={() => setView('list')}
              >
                <List className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : view === 'kanban' ? (
          <KanbanBoard
            columns={filteredKanbanColumns}
            onTaskClick={handleViewTask}
            onTaskEdit={handleEditTask}
            onTaskDelete={handleDeleteTask}
            onAddTask={handleAddTask}
            onTaskMove={handleTaskMove}
          />
        ) : (
          <div className="p-6 space-y-2 overflow-auto h-full">
            {filteredTasks.length > 0 ? (
              filteredTasks.map((task) => (
                <TaskListItem
                  key={task.id}
                  task={task}
                  onView={handleViewTask}
                  onEdit={handleEditTask}
                  onDelete={handleDeleteTask}
                  onStatusChange={handleTaskMove}
                />
              ))
            ) : (
              <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                <LayoutGrid className="h-12 w-12 mb-4" />
                <p className="text-lg font-medium">لا توجد مهام</p>
                <p className="text-sm">ابدأ بإضافة مهمة جديدة</p>
                <Button className="mt-4" onClick={() => handleAddTask()}>
                  <Plus className="h-4 w-4 ml-2" />
                  إضافة مهمة
                </Button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Task Form Dialog */}
      <TaskFormDialog
        open={formDialogOpen}
        onOpenChange={setFormDialogOpen}
        task={selectedTask}
        onSubmit={handleFormSubmit}
        defaultStatus={defaultStatus}
      />

      {/* Task Details Sheet */}
      <TaskDetailsSheet
        task={selectedTask}
        open={detailsSheetOpen}
        onOpenChange={setDetailsSheetOpen}
        onEdit={handleEditTask}
        onDelete={handleDeleteTask}
        onStatusChange={handleTaskMove}
      />
    </div>
  );
}
