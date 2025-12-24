'use client';

import { useState, useEffect } from 'react';
import { User, Shift, UserShift } from '@/lib/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Clock, Plus, Edit, Trash2, Users, Calendar, CheckCircle, AlertCircle } from 'lucide-react';
import { createBrowserClient } from '@/lib/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useSupabaseQuery } from '@/hooks/supabase';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';

interface Props {
  currentUser: User;
  users: User[];
  onRefetch: () => void;
}

// نموذج مناوبة جديدة
const defaultShift: Partial<Shift> = {
  name: '',
  start_time: '09:00',
  end_time: '17:00',
  check_in_window_start: '08:30',
  check_in_window_end: '09:30',
  check_out_time: '17:00',
  auto_checkout_time: '18:00',
  is_default: false,
};

export default function ShiftManagement({ currentUser, users, onRefetch }: Props) {
  const [isCreating, setIsCreating] = useState(false);
  const [isAssigning, setIsAssigning] = useState(false);
  const [selectedShift, setSelectedShift] = useState<Shift | null>(null);
  const [newShift, setNewShift] = useState<Partial<Shift>>(defaultShift);
  const [selectedUserForAssign, setSelectedUserForAssign] = useState<string>('');
  const [selectedShiftForAssign, setSelectedShiftForAssign] = useState<string>('');
  const [assignmentStartDate, setAssignmentStartDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  const supabase = createBrowserClient();

  // جلب المناوبات
  const { data: shifts, refetch: refetchShifts } = useSupabaseQuery<Shift>({
    table: 'shifts',
    select: '*',
    order: { column: 'created_at', ascending: false },
    realtime: true,
  });

  // جلب تعيينات المناوبات
  const { data: userShifts, refetch: refetchUserShifts } = useSupabaseQuery<UserShift>({
    table: 'user_shifts',
    select: '*, shift:shifts(*)',
    realtime: true,
  });

  // إنشاء مناوبة جديدة
  const handleCreateShift = async () => {
    if (!newShift.name || !newShift.start_time || !newShift.end_time) {
      toast({
        title: 'خطأ',
        description: 'يرجى ملء جميع الحقول المطلوبة',
        variant: 'destructive',
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const { error } = await supabase
        .from('shifts')
        .insert({
          name: newShift.name,
          start_time: newShift.start_time,
          end_time: newShift.end_time,
          check_in_window_start: newShift.check_in_window_start,
          check_in_window_end: newShift.check_in_window_end,
          check_out_time: newShift.check_out_time,
          auto_checkout_time: newShift.auto_checkout_time,
          is_default: newShift.is_default,
        });

      if (error) throw error;

      toast({
        title: 'تم الإنشاء',
        description: 'تم إنشاء المناوبة بنجاح',
      });

      setIsCreating(false);
      setNewShift(defaultShift);
      refetchShifts();
    } catch (error: any) {
      toast({
        title: 'خطأ',
        description: error.message || 'فشل إنشاء المناوبة',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // تعيين مناوبة لموظف
  const handleAssignShift = async () => {
    if (!selectedUserForAssign || !selectedShiftForAssign) {
      toast({
        title: 'خطأ',
        description: 'يرجى اختيار الموظف والمناوبة',
        variant: 'destructive',
      });
      return;
    }

    setIsSubmitting(true);
    try {
      // إنهاء التعيين السابق إن وجد
      await supabase
        .from('user_shifts')
        .update({ effective_to: assignmentStartDate })
        .eq('user_id', selectedUserForAssign)
        .is('effective_to', null);

      // إنشاء تعيين جديد
      const { error } = await supabase
        .from('user_shifts')
        .insert({
          user_id: selectedUserForAssign,
          shift_id: selectedShiftForAssign,
          effective_from: assignmentStartDate,
        });

      if (error) throw error;

      toast({
        title: 'تم التعيين',
        description: 'تم تعيين المناوبة للموظف بنجاح',
      });

      setIsAssigning(false);
      setSelectedUserForAssign('');
      setSelectedShiftForAssign('');
      refetchUserShifts();
    } catch (error: any) {
      toast({
        title: 'خطأ',
        description: error.message || 'فشل تعيين المناوبة',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // حذف مناوبة
  const handleDeleteShift = async (shiftId: string) => {
    if (!confirm('هل أنت متأكد من حذف هذه المناوبة؟')) return;

    try {
      const { error } = await supabase
        .from('shifts')
        .delete()
        .eq('id', shiftId);

      if (error) throw error;

      toast({
        title: 'تم الحذف',
        description: 'تم حذف المناوبة بنجاح',
      });

      refetchShifts();
    } catch (error: any) {
      toast({
        title: 'خطأ',
        description: error.message || 'فشل حذف المناوبة',
        variant: 'destructive',
      });
    }
  };

  // الحصول على المناوبة الحالية للموظف
  const getUserCurrentShift = (userId: string): UserShift | undefined => {
    return userShifts?.find(us => us.user_id === userId && !us.effective_to);
  };

  return (
    <div className="space-y-6">
      <Tabs defaultValue="shifts" className="space-y-4">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="shifts">
            <Clock className="h-4 w-4 ml-2" />
            المناوبات
          </TabsTrigger>
          <TabsTrigger value="assignments">
            <Users className="h-4 w-4 ml-2" />
            تعيينات الموظفين
          </TabsTrigger>
        </TabsList>

        {/* تبويب المناوبات */}
        <TabsContent value="shifts">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Clock className="h-5 w-5" />
                    إدارة المناوبات
                  </CardTitle>
                  <CardDescription>إنشاء وتعديل مناوبات العمل المختلفة</CardDescription>
                </div>
                <Dialog open={isCreating} onOpenChange={setIsCreating}>
                  <DialogTrigger asChild>
                    <Button>
                      <Plus className="h-4 w-4 ml-2" />
                      مناوبة جديدة
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-md">
                    <DialogHeader>
                      <DialogTitle>إنشاء مناوبة جديدة</DialogTitle>
                      <DialogDescription>أدخل تفاصيل المناوبة</DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                      <div className="space-y-2">
                        <Label htmlFor="shift-name">اسم المناوبة *</Label>
                        <Input
                          id="shift-name"
                          placeholder="مثال: الدوام الصباحي"
                          value={newShift.name}
                          onChange={(e) => setNewShift({ ...newShift, name: e.target.value })}
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label>بداية الدوام *</Label>
                          <Input
                            type="time"
                            value={newShift.start_time}
                            onChange={(e) => setNewShift({ ...newShift, start_time: e.target.value })}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>نهاية الدوام *</Label>
                          <Input
                            type="time"
                            value={newShift.end_time}
                            onChange={(e) => setNewShift({ ...newShift, end_time: e.target.value })}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label>بداية نافذة الحضور</Label>
                          <Input
                            type="time"
                            value={newShift.check_in_window_start}
                            onChange={(e) => setNewShift({ ...newShift, check_in_window_start: e.target.value })}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>نهاية نافذة الحضور</Label>
                          <Input
                            type="time"
                            value={newShift.check_in_window_end}
                            onChange={(e) => setNewShift({ ...newShift, check_in_window_end: e.target.value })}
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label>وقت الانصراف التلقائي</Label>
                        <Input
                          type="time"
                          value={newShift.auto_checkout_time}
                          onChange={(e) => setNewShift({ ...newShift, auto_checkout_time: e.target.value })}
                        />
                      </div>

                      <div className="flex items-center justify-between rounded-lg border p-4">
                        <div className="space-y-0.5">
                          <Label>مناوبة افتراضية</Label>
                          <p className="text-sm text-muted-foreground">
                            تطبق على الموظفين الجدد تلقائياً
                          </p>
                        </div>
                        <Switch
                          checked={newShift.is_default}
                          onCheckedChange={(checked) => setNewShift({ ...newShift, is_default: checked })}
                        />
                      </div>
                    </div>
                    <DialogFooter>
                      <DialogClose asChild>
                        <Button variant="outline" disabled={isSubmitting}>إلغاء</Button>
                      </DialogClose>
                      <Button onClick={handleCreateShift} disabled={isSubmitting}>
                        {isSubmitting ? 'جاري الإنشاء...' : 'إنشاء'}
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>
            </CardHeader>
            <CardContent>
              {shifts && shifts.length > 0 ? (
                <div className="space-y-4">
                  {shifts.map((shift) => (
                    <div
                      key={shift.id}
                      className="flex items-center justify-between p-4 rounded-lg border hover:bg-accent transition-colors"
                    >
                      <div className="flex items-center gap-4">
                        <div className="p-3 rounded-full bg-primary/10">
                          <Clock className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="font-semibold">{shift.name}</p>
                            {shift.is_default && (
                              <Badge variant="secondary">افتراضي</Badge>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {shift.start_time} - {shift.end_time}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            نافذة الحضور: {shift.check_in_window_start} - {shift.check_in_window_end}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">
                          {userShifts?.filter(us => us.shift_id === shift.id && !us.effective_to).length || 0} موظف
                        </Badge>
                        <Button variant="ghost" size="icon" onClick={() => handleDeleteShift(shift.id)}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  <Clock className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>لا توجد مناوبات</p>
                  <p className="text-sm">أنشئ مناوبة جديدة للبدء</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* تبويب تعيينات الموظفين */}
        <TabsContent value="assignments">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="h-5 w-5" />
                    تعيينات المناوبات
                  </CardTitle>
                  <CardDescription>تعيين المناوبات للموظفين</CardDescription>
                </div>
                <Dialog open={isAssigning} onOpenChange={setIsAssigning}>
                  <DialogTrigger asChild>
                    <Button disabled={!shifts || shifts.length === 0}>
                      <Plus className="h-4 w-4 ml-2" />
                      تعيين مناوبة
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>تعيين مناوبة لموظف</DialogTitle>
                      <DialogDescription>اختر الموظف والمناوبة المطلوبة</DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                      <div className="space-y-2">
                        <Label>الموظف</Label>
                        <Select value={selectedUserForAssign} onValueChange={setSelectedUserForAssign}>
                          <SelectTrigger>
                            <SelectValue placeholder="اختر موظف..." />
                          </SelectTrigger>
                          <SelectContent>
                            {users.map(user => (
                              <SelectItem key={user.id} value={user.id}>
                                {user.name || user.email}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label>المناوبة</Label>
                        <Select value={selectedShiftForAssign} onValueChange={setSelectedShiftForAssign}>
                          <SelectTrigger>
                            <SelectValue placeholder="اختر مناوبة..." />
                          </SelectTrigger>
                          <SelectContent>
                            {shifts?.map(shift => (
                              <SelectItem key={shift.id} value={shift.id}>
                                {shift.name} ({shift.start_time} - {shift.end_time})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label>تاريخ بداية التطبيق</Label>
                        <Input
                          type="date"
                          value={assignmentStartDate}
                          onChange={(e) => setAssignmentStartDate(e.target.value)}
                        />
                      </div>
                    </div>
                    <DialogFooter>
                      <DialogClose asChild>
                        <Button variant="outline" disabled={isSubmitting}>إلغاء</Button>
                      </DialogClose>
                      <Button onClick={handleAssignShift} disabled={isSubmitting}>
                        {isSubmitting ? 'جاري التعيين...' : 'تعيين'}
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>
            </CardHeader>
            <CardContent>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>الموظف</TableHead>
                      <TableHead>المناوبة الحالية</TableHead>
                      <TableHead>أوقات الدوام</TableHead>
                      <TableHead>تاريخ البداية</TableHead>
                      <TableHead>الحالة</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {users.map((user) => {
                      const currentShift = getUserCurrentShift(user.id);
                      
                      return (
                        <TableRow key={user.id}>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Avatar className="h-8 w-8">
                                <AvatarImage src={user.photo_url || undefined} />
                                <AvatarFallback>{user.name?.[0] || user.email[0]}</AvatarFallback>
                              </Avatar>
                              <div>
                                <p className="font-medium">{user.name || user.email}</p>
                                <p className="text-xs text-muted-foreground">{user.role}</p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            {currentShift?.shift ? (
                              <Badge variant="outline">{currentShift.shift.name}</Badge>
                            ) : (
                              <span className="text-muted-foreground text-sm">غير معيّن</span>
                            )}
                          </TableCell>
                          <TableCell>
                            {currentShift?.shift ? (
                              <span className="text-sm">
                                {currentShift.shift.start_time} - {currentShift.shift.end_time}
                              </span>
                            ) : '-'}
                          </TableCell>
                          <TableCell>
                            {currentShift ? (
                              <span className="text-sm">
                                {format(new Date(currentShift.effective_from), 'dd/MM/yyyy')}
                              </span>
                            ) : '-'}
                          </TableCell>
                          <TableCell>
                            {currentShift ? (
                              <div className="flex items-center gap-1 text-green-600">
                                <CheckCircle className="h-4 w-4" />
                                <span className="text-sm">فعّال</span>
                              </div>
                            ) : (
                              <div className="flex items-center gap-1 text-orange-600">
                                <AlertCircle className="h-4 w-4" />
                                <span className="text-sm">بحاجة لتعيين</span>
                              </div>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
