'use client';

import { useState } from 'react';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';
import {
  X,
  Calendar,
  Clock,
  User,
  Building2,
  Flag,
  Tag,
  MessageSquare,
  CheckSquare,
  Plus,
  Trash2,
  Edit,
  Loader2,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Checkbox } from '@/components/ui/checkbox';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { TaskStatusBadge, TaskPriorityBadge } from './task-card';
import { useSubtasks, useTaskComments } from '@/hooks/use-tasks';
import { useAuth } from '@/hooks/use-auth';
import type { Task, TaskStatus } from '@/types/task';
import { TASK_CATEGORY_CONFIG } from '@/types/task';

// ========================================
// Task Details Sheet
// ========================================
interface TaskDetailsSheetProps {
  task: Task | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit?: (task: Task) => void;
  onDelete?: (taskId: string) => void;
  onStatusChange?: (taskId: string, status: TaskStatus) => void;
}

export function TaskDetailsSheet({
  task,
  open,
  onOpenChange,
  onEdit,
  onDelete,
  onStatusChange,
}: TaskDetailsSheetProps) {
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  
  if (!task) return null;

  const isOverdue = task.due_date && 
    new Date(task.due_date) < new Date() && 
    task.status !== 'completed' && 
    task.status !== 'cancelled';

  const categoryConfig = TASK_CATEGORY_CONFIG[task.category];

  const handleDelete = () => {
    onDelete?.(task.id);
    setDeleteDialogOpen(false);
    onOpenChange(false);
  };

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent className="w-full sm:max-w-xl p-0">
          <SheetHeader className="p-6 pb-4 border-b">
            <div className="flex items-start justify-between">
              <div className="space-y-2 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <TaskStatusBadge status={task.status} />
                  <TaskPriorityBadge priority={task.priority} />
                  <Badge variant="outline">
                    {categoryConfig.label}
                  </Badge>
                </div>
                <SheetTitle className="text-xl">{task.title}</SheetTitle>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="icon" onClick={() => onEdit?.(task)}>
                  <Edit className="h-4 w-4" />
                </Button>
                <Button 
                  variant="outline" 
                  size="icon" 
                  className="text-destructive"
                  onClick={() => setDeleteDialogOpen(true)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </SheetHeader>

          <ScrollArea className="h-[calc(100vh-120px)]">
            <Tabs defaultValue="details" className="w-full">
              <TabsList className="w-full justify-start rounded-none border-b bg-transparent p-0 h-auto">
                <TabsTrigger 
                  value="details"
                  className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-4 py-3"
                >
                  التفاصيل
                </TabsTrigger>
                <TabsTrigger 
                  value="subtasks"
                  className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-4 py-3"
                >
                  المهام الفرعية
                </TabsTrigger>
                <TabsTrigger 
                  value="comments"
                  className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-4 py-3"
                >
                  التعليقات
                </TabsTrigger>
              </TabsList>

              {/* Details Tab */}
              <TabsContent value="details" className="p-6 space-y-6">
                {/* Description */}
                {task.description && (
                  <div className="space-y-2">
                    <h4 className="text-sm font-medium text-muted-foreground">الوصف</h4>
                    <p className="text-sm whitespace-pre-wrap">{task.description}</p>
                  </div>
                )}

                {/* Quick Actions */}
                <div className="flex flex-wrap gap-2">
                  {task.status !== 'completed' && (
                    <Button 
                      size="sm" 
                      onClick={() => onStatusChange?.(task.id, 'completed')}
                    >
                      <CheckSquare className="h-4 w-4 ml-2" />
                      إكمال المهمة
                    </Button>
                  )}
                  {task.status === 'todo' && (
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => onStatusChange?.(task.id, 'in_progress')}
                    >
                      بدء العمل
                    </Button>
                  )}
                  {task.status === 'in_progress' && (
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => onStatusChange?.(task.id, 'review')}
                    >
                      إرسال للمراجعة
                    </Button>
                  )}
                </div>

                <Separator />

                {/* Info Grid */}
                <div className="grid grid-cols-2 gap-4">
                  {/* Assigned To */}
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <User className="h-4 w-4" />
                      <span>مسند إلى</span>
                    </div>
                    {task.assigned_user ? (
                      <div className="flex items-center gap-2">
                        <Avatar className="h-6 w-6">
                          <AvatarImage src={task.assigned_user.photo_url || undefined} />
                          <AvatarFallback>
                            {task.assigned_user.name?.charAt(0)}
                          </AvatarFallback>
                        </Avatar>
                        <span className="text-sm">{task.assigned_user.name}</span>
                      </div>
                    ) : (
                      <span className="text-sm text-muted-foreground">غير معين</span>
                    )}
                  </div>

                  {/* Client */}
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Building2 className="h-4 w-4" />
                      <span>العميل</span>
                    </div>
                    {task.client ? (
                      <span className="text-sm">{task.client.name}</span>
                    ) : (
                      <span className="text-sm text-muted-foreground">بدون عميل</span>
                    )}
                  </div>

                  {/* Due Date */}
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Calendar className="h-4 w-4" />
                      <span>تاريخ التسليم</span>
                    </div>
                    {task.due_date ? (
                      <span className={cn('text-sm', isOverdue && 'text-red-600')}>
                        {format(new Date(task.due_date), 'PPP', { locale: ar })}
                        {isOverdue && ' (متأخر)'}
                      </span>
                    ) : (
                      <span className="text-sm text-muted-foreground">غير محدد</span>
                    )}
                  </div>

                  {/* Estimated Hours */}
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Clock className="h-4 w-4" />
                      <span>الوقت المقدر</span>
                    </div>
                    {task.estimated_hours ? (
                      <span className="text-sm">{task.estimated_hours} ساعة</span>
                    ) : (
                      <span className="text-sm text-muted-foreground">غير محدد</span>
                    )}
                  </div>
                </div>

                {/* Tags */}
                {task.tags && task.tags.length > 0 && (
                  <>
                    <Separator />
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Tag className="h-4 w-4" />
                        <span>العلامات</span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {task.tags.map((tag, i) => (
                          <Badge key={i} variant="secondary">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                {/* Progress */}
                {task.progress !== undefined && task.progress > 0 && (
                  <>
                    <Separator />
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">التقدم</span>
                        <span className="font-medium">{task.progress}%</span>
                      </div>
                      <Progress value={task.progress} />
                    </div>
                  </>
                )}

                {/* Meta Info */}
                <Separator />
                <div className="space-y-2 text-xs text-muted-foreground">
                  <p>
                    تم الإنشاء: {format(new Date(task.created_at), 'PPP p', { locale: ar })}
                  </p>
                  {task.creator && (
                    <p>بواسطة: {task.creator.name}</p>
                  )}
                  {task.completed_at && (
                    <p>
                      تم الإكمال: {format(new Date(task.completed_at), 'PPP p', { locale: ar })}
                    </p>
                  )}
                </div>
              </TabsContent>

              {/* Subtasks Tab */}
              <TabsContent value="subtasks" className="p-6">
                <SubtasksSection taskId={task.id} />
              </TabsContent>

              {/* Comments Tab */}
              <TabsContent value="comments" className="p-6">
                <CommentsSection taskId={task.id} />
              </TabsContent>
            </Tabs>
          </ScrollArea>
        </SheetContent>
      </Sheet>

      {/* Delete Confirmation */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>هل أنت متأكد؟</AlertDialogTitle>
            <AlertDialogDescription>
              سيتم حذف المهمة &quot;{task.title}&quot; نهائياً. هذا الإجراء لا يمكن التراجع عنه.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>إلغاء</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              حذف
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

// ========================================
// Subtasks Section Component
// ========================================
function SubtasksSection({ taskId }: { taskId: string }) {
  const [newSubtask, setNewSubtask] = useState('');
  const { subtasks, loading, progress, addSubtask, toggleSubtask, deleteSubtask } = useSubtasks(taskId);
  const [isAdding, setIsAdding] = useState(false);

  const handleAddSubtask = async () => {
    if (!newSubtask.trim()) return;
    setIsAdding(true);
    await addSubtask(newSubtask.trim());
    setNewSubtask('');
    setIsAdding(false);
  };

  return (
    <div className="space-y-4">
      {/* Progress */}
      {subtasks.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span>التقدم</span>
            <span>{progress}%</span>
          </div>
          <Progress value={progress} />
        </div>
      )}

      {/* Add Subtask */}
      <div className="flex gap-2">
        <Input
          placeholder="أضف مهمة فرعية..."
          value={newSubtask}
          onChange={(e) => setNewSubtask(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleAddSubtask();
            }
          }}
        />
        <Button onClick={handleAddSubtask} disabled={isAdding || !newSubtask.trim()}>
          {isAdding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
        </Button>
      </div>

      {/* Subtasks List */}
      {loading ? (
        <div className="text-center py-4">
          <Loader2 className="h-6 w-6 animate-spin mx-auto" />
        </div>
      ) : subtasks.length > 0 ? (
        <div className="space-y-2">
          {subtasks.map((subtask) => (
            <div
              key={subtask.id}
              className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50 group"
            >
              <Checkbox
                checked={subtask.is_completed}
                onCheckedChange={(checked: boolean | 'indeterminate') => toggleSubtask(subtask.id, checked === true)}
              />
              <span className={cn(
                'flex-1 text-sm',
                subtask.is_completed && 'line-through text-muted-foreground'
              )}>
                {subtask.title}
              </span>
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6 opacity-0 group-hover:opacity-100 text-destructive"
                onClick={() => deleteSubtask(subtask.id)}
              >
                <X className="h-3 w-3" />
              </Button>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground text-center py-4">
          لا توجد مهام فرعية
        </p>
      )}
    </div>
  );
}

// ========================================
// Comments Section Component
// ========================================
function CommentsSection({ taskId }: { taskId: string }) {
  const [newComment, setNewComment] = useState('');
  const { comments, loading, addComment, deleteComment } = useTaskComments(taskId);
  const { user } = useAuth();
  const [isAdding, setIsAdding] = useState(false);

  const handleAddComment = async () => {
    if (!newComment.trim()) return;
    setIsAdding(true);
    await addComment(newComment.trim());
    setNewComment('');
    setIsAdding(false);
  };

  return (
    <div className="space-y-4">
      {/* Add Comment */}
      <div className="space-y-2">
        <Textarea
          placeholder="أضف تعليقاً..."
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          rows={2}
        />
        <Button 
          onClick={handleAddComment} 
          disabled={isAdding || !newComment.trim()}
          size="sm"
        >
          {isAdding && <Loader2 className="h-4 w-4 ml-2 animate-spin" />}
          إضافة تعليق
        </Button>
      </div>

      <Separator />

      {/* Comments List */}
      {loading ? (
        <div className="text-center py-4">
          <Loader2 className="h-6 w-6 animate-spin mx-auto" />
        </div>
      ) : comments.length > 0 ? (
        <div className="space-y-4">
          {comments.map((comment) => (
            <div key={comment.id} className="flex gap-3 group">
              <Avatar className="h-8 w-8 flex-shrink-0">
                <AvatarImage src={comment.user?.photo_url || undefined} />
                <AvatarFallback>
                  {comment.user?.name?.charAt(0) || 'U'}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">
                    {comment.user?.name || 'مستخدم'}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {format(new Date(comment.created_at), 'PPP p', { locale: ar })}
                  </span>
                </div>
                <p className="text-sm whitespace-pre-wrap">{comment.content}</p>
              </div>
              {comment.user_id === user?.id && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6 opacity-0 group-hover:opacity-100 text-destructive"
                  onClick={() => deleteComment(comment.id)}
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              )}
            </div>
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground text-center py-4">
          لا توجد تعليقات
        </p>
      )}
    </div>
  );
}
