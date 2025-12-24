'use client';

import { useState, useCallback } from 'react';
import { Plus, GripVertical } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { TaskCard } from './task-card';
import type { Task, TaskStatus, KanbanColumn } from '@/types/task';
import { TASK_STATUS_CONFIG } from '@/types/task';

// ========================================
// Kanban Column Component
// ========================================
interface KanbanColumnProps {
  column: KanbanColumn;
  onTaskClick?: (task: Task) => void;
  onTaskEdit?: (task: Task) => void;
  onTaskDelete?: (taskId: string) => void;
  onAddTask?: (status: TaskStatus) => void;
  onDrop?: (taskId: string, newStatus: TaskStatus) => void;
  draggedTaskId?: string | null;
  onDragStart?: (taskId: string) => void;
  onDragEnd?: () => void;
}

function KanbanColumnComponent({
  column,
  onTaskClick,
  onTaskEdit,
  onTaskDelete,
  onAddTask,
  onDrop,
  draggedTaskId,
  onDragStart,
  onDragEnd,
}: KanbanColumnProps) {
  const [isDragOver, setIsDragOver] = useState(false);
  const statusConfig = TASK_STATUS_CONFIG[column.id];

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const taskId = e.dataTransfer.getData('taskId');
    if (taskId && onDrop) {
      onDrop(taskId, column.id);
    }
  };

  return (
    <div
      className={cn(
        'flex flex-col w-80 flex-shrink-0 bg-muted/30 rounded-lg',
        isDragOver && 'bg-primary/10 ring-2 ring-primary ring-dashed'
      )}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Column Header */}
      <div className={cn(
        'flex items-center justify-between p-3 border-b rounded-t-lg',
        statusConfig.bgColor
      )}>
        <div className="flex items-center gap-2">
          <div className={cn('w-3 h-3 rounded-full', 
            column.id === 'todo' ? 'bg-gray-500' :
            column.id === 'in_progress' ? 'bg-blue-500' :
            column.id === 'review' ? 'bg-yellow-500' :
            'bg-green-500'
          )} />
          <h3 className={cn('font-semibold', statusConfig.color)}>
            {column.title}
          </h3>
          <span className="text-sm text-muted-foreground">
            ({column.tasks.length})
          </span>
        </div>
        
        {column.id !== 'completed' && (
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={() => onAddTask?.(column.id)}
          >
            <Plus className="h-4 w-4" />
          </Button>
        )}
      </div>

      {/* Tasks List */}
      <ScrollArea className="flex-1 p-2">
        <div className="space-y-2">
          {column.tasks.map((task) => (
            <div
              key={task.id}
              draggable
              onDragStart={(e) => {
                e.dataTransfer.setData('taskId', task.id);
                onDragStart?.(task.id);
              }}
              onDragEnd={onDragEnd}
              className={cn(
                'cursor-grab active:cursor-grabbing',
                draggedTaskId === task.id && 'opacity-50'
              )}
            >
              <TaskCard
                task={task}
                onView={onTaskClick}
                onEdit={onTaskEdit}
                onDelete={onTaskDelete}
                isDragging={draggedTaskId === task.id}
              />
            </div>
          ))}
          
          {column.tasks.length === 0 && (
            <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
              <p className="text-sm">لا توجد مهام</p>
              {column.id !== 'completed' && (
                <Button
                  variant="link"
                  size="sm"
                  onClick={() => onAddTask?.(column.id)}
                  className="mt-2"
                >
                  <Plus className="h-4 w-4 ml-1" />
                  إضافة مهمة
                </Button>
              )}
            </div>
          )}
        </div>
        <ScrollBar orientation="vertical" />
      </ScrollArea>
    </div>
  );
}

// ========================================
// Kanban Board Component
// ========================================
interface KanbanBoardProps {
  columns: KanbanColumn[];
  onTaskClick?: (task: Task) => void;
  onTaskEdit?: (task: Task) => void;
  onTaskDelete?: (taskId: string) => void;
  onAddTask?: (status: TaskStatus) => void;
  onTaskMove?: (taskId: string, newStatus: TaskStatus) => void;
}

export function KanbanBoard({
  columns,
  onTaskClick,
  onTaskEdit,
  onTaskDelete,
  onAddTask,
  onTaskMove,
}: KanbanBoardProps) {
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);

  const handleDrop = useCallback((taskId: string, newStatus: TaskStatus) => {
    onTaskMove?.(taskId, newStatus);
    setDraggedTaskId(null);
  }, [onTaskMove]);

  return (
    <div className="h-full overflow-hidden">
      {/* Mobile View - Tabs */}
      <div className="md:hidden h-full">
        <Tabs defaultValue="todo" className="h-full flex flex-col">
          <TabsList className="w-full grid grid-cols-4 h-auto p-1">
            {columns.map((column) => {
              const statusConfig = TASK_STATUS_CONFIG[column.id];
              return (
                <TabsTrigger 
                  key={column.id} 
                  value={column.id}
                  className="flex flex-col gap-0.5 py-2 px-1 text-xs"
                >
                  <span className="truncate">{column.title}</span>
                  <span className="text-muted-foreground text-[10px]">
                    ({column.tasks.length})
                  </span>
                </TabsTrigger>
              );
            })}
          </TabsList>
          
          {columns.map((column) => (
            <TabsContent 
              key={column.id} 
              value={column.id} 
              className="flex-1 mt-2 overflow-hidden"
            >
              <ScrollArea className="h-full">
                <div className="space-y-3 p-2 pb-20">
                  {column.tasks.map((task) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      onView={onTaskClick}
                      onEdit={onTaskEdit}
                      onDelete={onTaskDelete}
                    />
                  ))}
                  
                  {column.tasks.length === 0 && (
                    <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                      <p className="text-sm">لا توجد مهام</p>
                      {column.id !== 'completed' && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => onAddTask?.(column.id)}
                          className="mt-4"
                        >
                          <Plus className="h-4 w-4 ml-1" />
                          إضافة مهمة
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              </ScrollArea>
            </TabsContent>
          ))}
        </Tabs>
      </div>
      
      {/* Desktop View - Horizontal Scroll */}
      <div className="hidden md:block h-full">
        <ScrollArea className="h-full">
          <div className="flex gap-4 p-4 pb-6 min-h-full">
            {columns.map((column) => (
              <KanbanColumnComponent
                key={column.id}
                column={column}
                onTaskClick={onTaskClick}
                onTaskEdit={onTaskEdit}
                onTaskDelete={onTaskDelete}
                onAddTask={onAddTask}
                onDrop={handleDrop}
                draggedTaskId={draggedTaskId}
                onDragStart={setDraggedTaskId}
                onDragEnd={() => setDraggedTaskId(null)}
              />
            ))}
          </div>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
      </div>
    </div>
  );
}

// ========================================
// Mini Kanban for Dashboard Widget
// ========================================
interface MiniKanbanProps {
  tasks: Task[];
  maxTasksPerColumn?: number;
  onTaskClick?: (task: Task) => void;
  onViewAll?: () => void;
}

export function MiniKanban({ 
  tasks, 
  maxTasksPerColumn = 3, 
  onTaskClick,
  onViewAll,
}: MiniKanbanProps) {
  const columns: { id: TaskStatus; title: string; color: string }[] = [
    { id: 'todo', title: 'قيد الانتظار', color: 'bg-gray-500' },
    { id: 'in_progress', title: 'قيد التنفيذ', color: 'bg-blue-500' },
    { id: 'completed', title: 'مكتمل', color: 'bg-green-500' },
  ];

  return (
    <div className="grid grid-cols-3 gap-3">
      {columns.map((col) => {
        const columnTasks = tasks.filter(t => t.status === col.id);
        const displayTasks = columnTasks.slice(0, maxTasksPerColumn);
        const remaining = columnTasks.length - maxTasksPerColumn;

        return (
          <div key={col.id} className="space-y-2">
            <div className="flex items-center gap-2">
              <div className={cn('w-2 h-2 rounded-full', col.color)} />
              <span className="text-xs font-medium">{col.title}</span>
              <span className="text-xs text-muted-foreground">
                ({columnTasks.length})
              </span>
            </div>
            
            <div className="space-y-1">
              {displayTasks.map((task) => (
                <div
                  key={task.id}
                  onClick={() => onTaskClick?.(task)}
                  className="p-2 text-xs bg-muted/50 rounded cursor-pointer hover:bg-muted transition-colors truncate"
                >
                  {task.title}
                </div>
              ))}
              
              {remaining > 0 && (
                <button
                  onClick={onViewAll}
                  className="w-full text-xs text-muted-foreground hover:text-foreground p-1"
                >
                  +{remaining} مهام أخرى
                </button>
              )}
              
              {columnTasks.length === 0 && (
                <div className="text-xs text-muted-foreground text-center py-2">
                  لا توجد مهام
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
