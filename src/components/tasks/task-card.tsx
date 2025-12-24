'use client';

import { useState, type MouseEvent } from 'react';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';
import {
  Calendar,
  Clock,
  MoreVertical,
  User,
  Flag,
  CheckCircle2,
  Circle,
  AlertCircle,
  Trash2,
  Edit,
  Eye,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import type { Task, TaskStatus, TaskPriority } from '@/types/task';
import { TASK_STATUS_CONFIG, TASK_PRIORITY_CONFIG, TASK_CATEGORY_CONFIG } from '@/types/task';

// ========================================
// Priority Icon Component
// ========================================
function PriorityIcon({ priority }: { priority: TaskPriority }) {
  const config = TASK_PRIORITY_CONFIG[priority];
  
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger>
          <Flag className={cn('h-4 w-4', config.color)} />
        </TooltipTrigger>
        <TooltipContent>
          <p>أولوية {config.label}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

// ========================================
// Status Badge Component
// ========================================
export function TaskStatusBadge({ status }: { status: TaskStatus }) {
  const config = TASK_STATUS_CONFIG[status];
  
  return (
    <Badge variant="secondary" className={cn(config.bgColor, config.color)}>
      {status === 'completed' ? (
        <CheckCircle2 className="h-3 w-3 ml-1" />
      ) : status === 'in_progress' ? (
        <Circle className="h-3 w-3 ml-1 animate-pulse" />
      ) : null}
      {config.label}
    </Badge>
  );
}

// ========================================
// Priority Badge Component
// ========================================
export function TaskPriorityBadge({ priority }: { priority: TaskPriority }) {
  const config = TASK_PRIORITY_CONFIG[priority];
  
  return (
    <Badge variant="outline" className={cn(config.bgColor, config.color, 'border-0')}>
      <Flag className="h-3 w-3 ml-1" />
      {config.label}
    </Badge>
  );
}

// ========================================
// Task Card Component (Kanban)
// ========================================
interface TaskCardProps {
  task: Task;
  onEdit?: (task: Task) => void;
  onDelete?: (taskId: string) => void;
  onView?: (task: Task) => void;
  isDragging?: boolean;
}

export function TaskCard({ task, onEdit, onDelete, onView, isDragging }: TaskCardProps) {
  const isOverdue = task.due_date && 
    new Date(task.due_date) < new Date() && 
    task.status !== 'completed' && 
    task.status !== 'cancelled';

  const priorityConfig = TASK_PRIORITY_CONFIG[task.priority];

  return (
    <Card 
      className={cn(
        'cursor-pointer hover:shadow-md transition-all duration-200 group',
        isDragging && 'shadow-lg rotate-2 scale-105',
        isOverdue && 'border-red-300 dark:border-red-800',
        task.priority === 'urgent' && 'border-l-4 border-l-red-500',
        task.priority === 'high' && 'border-l-4 border-l-orange-500',
      )}
      onClick={() => onView?.(task)}
    >
      <CardContent className="p-3 space-y-3">
        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <PriorityIcon priority={task.priority} />
            <h4 className="font-medium text-sm line-clamp-2">{task.title}</h4>
          </div>
          
          <DropdownMenu>
            <DropdownMenuTrigger asChild onClick={(e: MouseEvent) => e.stopPropagation()}>
              <Button 
                variant="ghost" 
                size="icon" 
                className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={(e: MouseEvent) => { e.stopPropagation(); onView?.(task); }}>
                <Eye className="h-4 w-4 ml-2" />
                عرض التفاصيل
              </DropdownMenuItem>
              <DropdownMenuItem onClick={(e: MouseEvent) => { e.stopPropagation(); onEdit?.(task); }}>
                <Edit className="h-4 w-4 ml-2" />
                تعديل
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem 
                className="text-red-600"
                onClick={(e: MouseEvent) => { e.stopPropagation(); onDelete?.(task.id); }}
              >
                <Trash2 className="h-4 w-4 ml-2" />
                حذف
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Description */}
        {task.description && (
          <p className="text-xs text-muted-foreground line-clamp-2">
            {task.description}
          </p>
        )}

        {/* Progress */}
        {task.subtasks && task.subtasks.length > 0 && (
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>التقدم</span>
              <span>{task.progress || 0}%</span>
            </div>
            <Progress value={task.progress || 0} className="h-1" />
          </div>
        )}

        {/* Tags */}
        {task.tags && task.tags.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {task.tags.slice(0, 3).map((tag, i) => (
              <Badge key={i} variant="secondary" className="text-xs px-1.5 py-0">
                {tag}
              </Badge>
            ))}
            {task.tags.length > 3 && (
              <Badge variant="secondary" className="text-xs px-1.5 py-0">
                +{task.tags.length - 3}
              </Badge>
            )}
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between pt-2 border-t">
          {/* Due date */}
          {task.due_date && (
            <div className={cn(
              'flex items-center gap-1 text-xs',
              isOverdue ? 'text-red-600' : 'text-muted-foreground'
            )}>
              {isOverdue && <AlertCircle className="h-3 w-3" />}
              <Calendar className="h-3 w-3" />
              <span>
                {format(new Date(task.due_date), 'dd MMM', { locale: ar })}
              </span>
            </div>
          )}

          {/* Assigned user */}
          {task.assigned_user && (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger>
                  <Avatar className="h-6 w-6">
                    <AvatarImage src={task.assigned_user.photo_url || undefined} />
                    <AvatarFallback className="text-xs bg-primary/10 text-primary">
                      {task.assigned_user.name?.charAt(0) || 'U'}
                    </AvatarFallback>
                  </Avatar>
                </TooltipTrigger>
                <TooltipContent>
                  <p>المعين إليه: {task.assigned_user.name}</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}

          {/* Show assigned_to ID if no user data */}
          {!task.assigned_user && task.assigned_to && (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger>
                  <Avatar className="h-6 w-6">
                    <AvatarFallback className="text-xs bg-muted">
                      <User className="h-3 w-3" />
                    </AvatarFallback>
                  </Avatar>
                </TooltipTrigger>
                <TooltipContent>
                  <p>موظف معين</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}

          {/* Estimated time */}
          {task.estimated_hours && (
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <Clock className="h-3 w-3" />
              <span>{task.estimated_hours}س</span>
            </div>
          )}
        </div>

        {/* Client */}
        {task.client && (
          <div className="flex items-center gap-1 text-xs text-muted-foreground bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300 rounded px-2 py-1">
            <User className="h-3 w-3" />
            <span className="truncate">{(task.client as { business_name?: string; name: string }).business_name || task.client.name}</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ========================================
// Task List Item Component
// ========================================
interface TaskListItemProps {
  task: Task;
  onEdit?: (task: Task) => void;
  onDelete?: (taskId: string) => void;
  onView?: (task: Task) => void;
  onStatusChange?: (taskId: string, status: TaskStatus) => void;
}

export function TaskListItem({ task, onEdit, onDelete, onView, onStatusChange }: TaskListItemProps) {
  const isOverdue = task.due_date && 
    new Date(task.due_date) < new Date() && 
    task.status !== 'completed' && 
    task.status !== 'cancelled';

  return (
    <div 
      className={cn(
        'flex items-center gap-4 p-4 border rounded-lg hover:bg-muted/50 transition-colors cursor-pointer group',
        isOverdue && 'border-red-300 dark:border-red-800 bg-red-50/50 dark:bg-red-950/20',
      )}
      onClick={() => onView?.(task)}
    >
      {/* Checkbox */}
      <button
        onClick={(e) => {
          e.stopPropagation();
          if (task.status === 'completed') {
            onStatusChange?.(task.id, 'todo');
          } else {
            onStatusChange?.(task.id, 'completed');
          }
        }}
        className={cn(
          'flex-shrink-0 h-5 w-5 rounded-full border-2 flex items-center justify-center transition-colors',
          task.status === 'completed' 
            ? 'bg-green-500 border-green-500 text-white' 
            : 'border-muted-foreground/50 hover:border-green-500'
        )}
      >
        {task.status === 'completed' && <CheckCircle2 className="h-3 w-3" />}
      </button>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <h4 className={cn(
            'font-medium truncate',
            task.status === 'completed' && 'line-through text-muted-foreground'
          )}>
            {task.title}
          </h4>
          <TaskPriorityBadge priority={task.priority} />
          <TaskStatusBadge status={task.status} />
        </div>
        
        {task.description && (
          <p className="text-sm text-muted-foreground truncate mt-1">
            {task.description}
          </p>
        )}

        <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
          {task.due_date && (
            <span className={cn('flex items-center gap-1', isOverdue && 'text-red-600')}>
              <Calendar className="h-3 w-3" />
              {format(new Date(task.due_date), 'dd/MM/yyyy')}
            </span>
          )}
          {task.client && (
            <span className="flex items-center gap-1">
              <User className="h-3 w-3" />
              {task.client.name}
            </span>
          )}
          {task.estimated_hours && (
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {task.estimated_hours} ساعة
            </span>
          )}
        </div>
      </div>

      {/* Assigned user */}
      {task.assigned_user && (
        <Avatar className="h-8 w-8 flex-shrink-0">
          <AvatarImage src={task.assigned_user.photo_url || undefined} />
          <AvatarFallback>
            {task.assigned_user.name?.charAt(0) || 'U'}
          </AvatarFallback>
        </Avatar>
      )}

      {/* Actions */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild onClick={(e: MouseEvent) => e.stopPropagation()}>
          <Button 
            variant="ghost" 
            size="icon"
            className="opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <MoreVertical className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={(e: MouseEvent) => { e.stopPropagation(); onView?.(task); }}>
            <Eye className="h-4 w-4 ml-2" />
            عرض التفاصيل
          </DropdownMenuItem>
          <DropdownMenuItem onClick={(e: MouseEvent) => { e.stopPropagation(); onEdit?.(task); }}>
            <Edit className="h-4 w-4 ml-2" />
            تعديل
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem 
            className="text-red-600"
            onClick={(e: MouseEvent) => { e.stopPropagation(); onDelete?.(task.id); }}
          >
            <Trash2 className="h-4 w-4 ml-2" />
            حذف
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
