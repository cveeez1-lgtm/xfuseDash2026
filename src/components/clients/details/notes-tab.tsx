'use client';

import { useState } from 'react';
import { Client, User } from '@/lib/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Plus, StickyNote, User as UserIcon } from 'lucide-react';
import { createBrowserClient } from '@/lib/supabase/client';

interface NotesTabProps {
  client: Client;
  currentUser: User;
}

export function NotesTab({ client, currentUser }: NotesTabProps) {
  const { toast } = useToast();
  const supabase = createBrowserClient();
  const [notes, setNotes] = useState(client.general_notes || []);
  const [newNoteText, setNewNoteText] = useState('');
  const [isAdding, setIsAdding] = useState(false);

  const handleAddNote = async () => {
    if (!newNoteText.trim()) {
      toast({
        title: 'خطأ',
        description: 'الرجاء كتابة ملاحظة',
        variant: 'destructive',
      });
      return;
    }

    setIsAdding(true);

    const note = {
      id: crypto.randomUUID(),
      text: newNoteText,
      userId: currentUser.id,
      userName: currentUser.name,
      department: currentUser.role,
      createdAt: new Date().toISOString(),
    };

    const updatedNotes = [...notes, note];

    const { error } = await supabase
      .from('clients')
      .update({ general_notes: updatedNotes })
      .eq('id', client.id);

    setIsAdding(false);

    if (error) {
      toast({
        title: 'خطأ',
        description: 'فشل إضافة الملاحظة',
        variant: 'destructive',
      });
      return;
    }

    setNotes(updatedNotes);
    setNewNoteText('');

    toast({
      title: 'نجح',
      description: 'تم إضافة الملاحظة',
    });
  };

  const getDepartmentLabel = (role: string) => {
    const labels: Record<string, string> = {
      admin: 'مدير',
      moderator: 'مشرف',
      pr: 'علاقات عامة',
      market_researcher: 'باحث تسويق',
      creative: 'مبدع',
      designer: 'مصمم',
      content: 'كاتب محتوى',
      media_buyer: 'مشتري إعلانات',
      team_leader: 'قائد فريق',
    };
    return labels[role] || role;
  };

  const getDepartmentColor = (role: string) => {
    const colors: Record<string, string> = {
      admin: 'bg-purple-100 text-purple-700',
      moderator: 'bg-blue-100 text-blue-700',
      pr: 'bg-green-100 text-green-700',
      market_researcher: 'bg-amber-100 text-amber-700',
      creative: 'bg-pink-100 text-pink-700',
      designer: 'bg-indigo-100 text-indigo-700',
      content: 'bg-cyan-100 text-cyan-700',
      media_buyer: 'bg-rose-100 text-rose-700',
      team_leader: 'bg-teal-100 text-teal-700',
    };
    return colors[role] || 'bg-gray-100 text-gray-700';
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>الملاحظات العامة</CardTitle>
          <CardDescription>ملاحظات من جميع الأقسام</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Add Note Form */}
          <div className="space-y-2">
            <Textarea
              placeholder="أضف ملاحظة جديدة..."
              value={newNoteText}
              onChange={(e) => setNewNoteText(e.target.value)}
              rows={3}
            />
            <Button onClick={handleAddNote} disabled={isAdding}>
              <Plus className="ml-2 h-4 w-4" />
              إضافة ملاحظة
            </Button>
          </div>

          {/* Notes List */}
          <div className="space-y-3 mt-6">
            {notes.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <StickyNote className="h-12 w-12 mx-auto mb-3 opacity-20" />
                <p>لا توجد ملاحظات بعد</p>
              </div>
            ) : (
              notes
                .slice()
                .reverse()
                .map((note: any) => (
                  <Card key={note.id}>
                    <CardContent className="pt-4">
                      <div className="flex items-start gap-3">
                        <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center flex-shrink-0">
                          <UserIcon className="h-4 w-4" />
                        </div>
                        <div className="flex-1 space-y-2">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-medium">{note.userName}</span>
                            <Badge className={getDepartmentColor(note.department)}>
                              {getDepartmentLabel(note.department)}
                            </Badge>
                            <span className="text-xs text-muted-foreground">
                              {new Date(note.createdAt).toLocaleString('ar-EG')}
                            </span>
                          </div>
                          <p className="text-sm whitespace-pre-wrap">{note.text}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
