'use client';

import { useState } from 'react';
import { Attendance, User } from '@/lib/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Calendar } from '@/components/ui/calendar';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';
import { Edit, Users } from 'lucide-react';
import { useSupabaseMutation } from '@/hooks/supabase';
import { useToast } from '@/hooks/use-toast';
import { getStatusLabel } from '@/lib/attendance-utils';

interface Props {
  currentUser: User;
  attendanceRecords: Attendance[];
  users: User[];
  onRefetch: () => void;
}

export default function AttendanceManagement({ currentUser, attendanceRecords, users, onRefetch }: Props) {
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [adjustmentDialogOpen, setAdjustmentDialogOpen] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<Attendance | null>(null);
  const [adjustmentReason, setAdjustmentReason] = useState('');
  const { toast } = useToast();

  const { update } = useSupabaseMutation({
    table: 'attendance',
    onSuccess: () => {
      onRefetch();
      setAdjustmentDialogOpen(false);
      toast({
        title: 'تم التعديل',
        description: 'تم تعديل سجل الحضور بنجاح',
      });
    },
  });

  const { insert: insertAdjustment } = useSupabaseMutation({
    table: 'attendance_adjustments',
  });

  const handleAdjustment = async (record: Attendance) => {
    setSelectedRecord(record);
    setAdjustmentDialogOpen(true);
  };

  const dateStr = selectedDate ? format(selectedDate, 'yyyy-MM-dd') : '';
  const dayRecords = attendanceRecords.filter(r => r.date === dateStr);

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>إدارة سجلات الحضور</CardTitle>
              <CardDescription>عرض وتعديل سجلات الحضور</CardDescription>
            </div>
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={setSelectedDate}
              locale={ar}
              className="rounded-md border"
            />
          </div>
        </CardHeader>
        <CardContent>
          {dayRecords.length > 0 ? (
            <div className="space-y-2">
              {dayRecords.map((record) => {
                const user = users.find(u => u.id === record.user_id);
                return (
                  <div
                    key={record.id}
                    className="flex items-center justify-between rounded-lg border p-4"
                  >
                    <div>
                      <p className="font-medium">{user?.name || 'مستخدم'}</p>
                      <p className="text-sm text-muted-foreground">
                        {record.check_in && format(new Date(record.check_in), 'hh:mm a', { locale: ar })}
                        {record.check_out && ` - ${format(new Date(record.check_out), 'hh:mm a', { locale: ar })}`}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge>{getStatusLabel(record.status)}</Badge>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleAdjustment(record)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-8 text-center text-muted-foreground">
              لا توجد سجلات لهذا التاريخ
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={adjustmentDialogOpen} onOpenChange={setAdjustmentDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>تعديل سجل الحضور</DialogTitle>
            <DialogDescription>
              قم بتعديل سجل الحضور وتوثيق السبب
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="adjustment-reason">سبب التعديل</Label>
              <Textarea
                id="adjustment-reason"
                value={adjustmentReason}
                onChange={(e) => setAdjustmentReason(e.target.value)}
                placeholder="اكتب سبب التعديل..."
                rows={3}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setAdjustmentDialogOpen(false)}>
                إلغاء
              </Button>
              <Button onClick={() => {}}>
                حفظ التعديل
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
