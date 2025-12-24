'use client';

import { useState, useEffect } from 'react';
import { Attendance, User } from '@/lib/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ScrollArea } from '@/components/ui/scroll-area';
import { format, parseISO } from 'date-fns';
import { ar } from 'date-fns/locale';
import { MessageSquare, Plus, Edit, Trash2, Clock, AlertCircle, CheckCircle } from 'lucide-react';
import { createBrowserClient } from '@/lib/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

interface AttendanceNote {
  id: string;
  attendance_id: string;
  user_id: string;
  note: string;
  note_type: 'info' | 'warning' | 'correction' | 'approval';
  created_at: string;
  user?: User;
}

interface Props {
  attendance: Attendance;
  currentUser: User;
  onUpdate?: () => void;
}

const noteTypes = [
  { value: 'info', label: 'معلومة', icon: MessageSquare, color: 'text-blue-600 bg-blue-100' },
  { value: 'warning', label: 'تنبيه', icon: AlertCircle, color: 'text-orange-600 bg-orange-100' },
  { value: 'correction', label: 'تصحيح', icon: Edit, color: 'text-purple-600 bg-purple-100' },
  { value: 'approval', label: 'موافقة', icon: CheckCircle, color: 'text-green-600 bg-green-100' },
];

export default function AttendanceNotes({ attendance, currentUser, onUpdate }: Props) {
  const [notes, setNotes] = useState<AttendanceNote[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newNote, setNewNote] = useState('');
  const [noteType, setNoteType] = useState<string>('info');
  const { toast } = useToast();
  const supabase = createBrowserClient();

  // جلب الملاحظات
  const fetchNotes = async () => {
    try {
      const { data, error } = await supabase
        .from('attendance_notes')
        .select('*, user:users(*)')
        .eq('attendance_id', attendance.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setNotes(data || []);
    } catch (error) {
      console.error('Error fetching notes:', error);
    }
  };

  useEffect(() => {
    fetchNotes();
  }, [attendance.id]);

  // إضافة ملاحظة
  const handleAddNote = async () => {
    if (!newNote.trim()) {
      toast({
        title: 'خطأ',
        description: 'يرجى كتابة الملاحظة',
        variant: 'destructive',
      });
      return;
    }

    setIsLoading(true);
    try {
      const { error } = await supabase
        .from('attendance_notes')
        .insert({
          attendance_id: attendance.id,
          user_id: currentUser.id,
          note: newNote.trim(),
          note_type: noteType,
        });

      if (error) throw error;

      toast({
        title: 'تم الحفظ',
        description: 'تم إضافة الملاحظة بنجاح',
      });

      setDialogOpen(false);
      setNewNote('');
      setNoteType('info');
      fetchNotes();
      onUpdate?.();
    } catch (error: any) {
      toast({
        title: 'خطأ',
        description: error.message || 'فشل إضافة الملاحظة',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  // حذف ملاحظة
  const handleDeleteNote = async (noteId: string) => {
    if (!confirm('هل أنت متأكد من حذف هذه الملاحظة؟')) return;

    try {
      const { error } = await supabase
        .from('attendance_notes')
        .delete()
        .eq('id', noteId);

      if (error) throw error;

      toast({
        title: 'تم الحذف',
        description: 'تم حذف الملاحظة',
      });

      fetchNotes();
      onUpdate?.();
    } catch (error: any) {
      toast({
        title: 'خطأ',
        description: error.message || 'فشل حذف الملاحظة',
        variant: 'destructive',
      });
    }
  };

  const getNoteType = (type: string) => {
    return noteTypes.find(t => t.value === type) || noteTypes[0];
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="sm" className="gap-1">
          <MessageSquare className="h-4 w-4" />
          {notes.length > 0 && (
            <Badge variant="secondary" className="h-5 px-1.5">
              {notes.length}
            </Badge>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80" align="start">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-semibold">الملاحظات</h4>
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild>
                <Button size="sm" variant="outline">
                  <Plus className="h-3 w-3 ml-1" />
                  إضافة
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>إضافة ملاحظة</DialogTitle>
                  <DialogDescription>
                    أضف ملاحظة على سجل الحضور ليوم {format(parseISO(attendance.date), 'dd MMMM yyyy', { locale: ar })}
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="flex gap-2">
                    {noteTypes.map(type => (
                      <Button
                        key={type.value}
                        variant={noteType === type.value ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setNoteType(type.value)}
                        className="flex-1"
                      >
                        <type.icon className="h-3 w-3 ml-1" />
                        {type.label}
                      </Button>
                    ))}
                  </div>
                  <Textarea
                    placeholder="اكتب ملاحظتك هنا..."
                    value={newNote}
                    onChange={(e) => setNewNote(e.target.value)}
                    rows={4}
                  />
                </div>
                <DialogFooter>
                  <DialogClose asChild>
                    <Button variant="outline" disabled={isLoading}>إلغاء</Button>
                  </DialogClose>
                  <Button onClick={handleAddNote} disabled={isLoading}>
                    {isLoading ? 'جاري الحفظ...' : 'حفظ'}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>

          {notes.length > 0 ? (
            <ScrollArea className="h-[200px]">
              <div className="space-y-3 pr-4">
                {notes.map(note => {
                  const typeInfo = getNoteType(note.note_type);
                  const TypeIcon = typeInfo.icon;
                  const canDelete = note.user_id === currentUser.id || currentUser.role === 'admin';

                  return (
                    <div key={note.id} className="relative group">
                      <div className={cn(
                        "p-3 rounded-lg border",
                        typeInfo.color.split(' ')[1]
                      )}>
                        <div className="flex items-start gap-2">
                          <TypeIcon className={cn("h-4 w-4 mt-0.5", typeInfo.color.split(' ')[0])} />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm">{note.note}</p>
                            <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
                              <Avatar className="h-4 w-4">
                                <AvatarImage src={note.user?.photo_url || undefined} />
                                <AvatarFallback className="text-[8px]">
                                  {note.user?.name?.[0] || 'U'}
                                </AvatarFallback>
                              </Avatar>
                              <span>{note.user?.name || 'مستخدم'}</span>
                              <span>•</span>
                              <span>{format(parseISO(note.created_at), 'HH:mm dd/MM', { locale: ar })}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                      {canDelete && (
                        <Button
                          size="icon"
                          variant="ghost"
                          className="absolute -top-1 -left-1 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity bg-background shadow-sm"
                          onClick={() => handleDeleteNote(note.id)}
                        >
                          <Trash2 className="h-3 w-3 text-destructive" />
                        </Button>
                      )}
                    </div>
                  );
                })}
              </div>
            </ScrollArea>
          ) : (
            <div className="py-4 text-center text-muted-foreground text-sm">
              لا توجد ملاحظات
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

// مكون مبسط لعرض عدد الملاحظات فقط
export function NotesIndicator({ count }: { count: number }) {
  if (count === 0) return null;

  return (
    <Badge variant="secondary" className="gap-1">
      <MessageSquare className="h-3 w-3" />
      {count}
    </Badge>
  );
}
