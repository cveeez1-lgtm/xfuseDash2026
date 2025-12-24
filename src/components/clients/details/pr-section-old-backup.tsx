'use client';

import { useState } from 'react';
import { Client, User, Appointment } from '@/lib/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Calendar, Clock, Plus, Check, X, ArrowRight } from 'lucide-react';
import { createBrowserClient } from '@/lib/supabase/client';

interface PRSectionProps {
  client: Client;
  currentUser: User;
}

export function PRSection({ client, currentUser }: PRSectionProps) {
  const { toast } = useToast();
  const supabase = createBrowserClient();
  const [isAddAppointmentOpen, setIsAddAppointmentOpen] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [appointments, setAppointments] = useState<Appointment[]>(
    client.pr_appointments || []
  );

  const [newAppointment, setNewAppointment] = useState({
    date: '',
    time: '',
    notes: '',
  });

  const canEdit =
    currentUser.role === 'admin' ||
    currentUser.role === 'moderator' ||
    currentUser.role === 'team_leader' ||
    client.assigned_to_pr === currentUser.id;

  const handleAddAppointment = async () => {
    if (!newAppointment.date || !newAppointment.time) {
      toast({
        title: 'خطأ',
        description: 'الرجاء إدخال التاريخ والوقت',
        variant: 'destructive',
      });
      return;
    }

    const appointment: Appointment = {
      id: crypto.randomUUID(),
      date: newAppointment.date,
      time: newAppointment.time,
      status: 'scheduled',
      notes: newAppointment.notes,
      created_at: new Date().toISOString(),
    };

    const updatedAppointments = [...appointments, appointment];

    const { error } = await supabase
      .from('clients')
      .update({ pr_appointments: updatedAppointments })
      .eq('id', client.id);

    if (error) {
      toast({
        title: 'خطأ',
        description: 'فشل إضافة الموعد',
        variant: 'destructive',
      });
      return;
    }

    setAppointments(updatedAppointments);
    setNewAppointment({ date: '', time: '', notes: '' });
    setIsAddAppointmentOpen(false);

    toast({
      title: 'نجح',
      description: 'تم إضافة الموعد بنجاح',
    });
  };

  const handleUpdateAppointmentStatus = async (
    appointmentId: string,
    status: Appointment['status']
  ) => {
    const updatedAppointments = appointments.map((apt) =>
      apt.id === appointmentId ? { ...apt, status } : apt
    );

    const { error } = await supabase
      .from('clients')
      .update({ pr_appointments: updatedAppointments })
      .eq('id', client.id);

    if (error) {
      toast({
        title: 'خطأ',
        description: 'فشل تحديث حالة الموعد',
        variant: 'destructive',
      });
      return;
    }

    setAppointments(updatedAppointments);

    toast({
      title: 'نجح',
      description: 'تم تحديث حالة الموعد',
    });
  };

  const handleUpdateTransferStatus = async (status: string) => {
    setIsUpdatingStatus(true);

    const { error } = await supabase
      .from('clients')
      .update({ transfer_status: status })
      .eq('id', client.id);

    setIsUpdatingStatus(false);

    if (error) {
      toast({
        title: 'خطأ',
        description: 'فشل تحديث الحالة',
        variant: 'destructive',
      });
      return;
    }

    toast({
      title: 'نجح',
      description: 'تم تحديث حالة العميل',
    });

    // Refresh the page to show updated data
    window.location.reload();
  };

  const handleToggleServiceRequest = async (service: 'marketResearch' | 'content' | 'creative') => {
    const currentRequests = client.service_requests || {
      marketResearch: false,
      content: false,
      creative: false,
    };

    const updatedRequests = {
      ...currentRequests,
      [service]: !currentRequests[service],
    };

    const { error } = await supabase
      .from('clients')
      .update({ service_requests: updatedRequests })
      .eq('id', client.id);

    if (error) {
      toast({
        title: 'خطأ',
        description: 'فشل تحديث طلبات الخدمة',
        variant: 'destructive',
      });
      return;
    }

    toast({
      title: 'نجح',
      description: 'تم تحديث طلبات الخدمة',
    });

    window.location.reload();
  };

  const getStatusBadge = (status: Appointment['status']) => {
    const variants: Record<Appointment['status'], { label: string; className: string }> = {
      scheduled: { label: 'مجدول', className: 'bg-blue-100 text-blue-700' },
      completed: { label: 'مكتمل', className: 'bg-green-100 text-green-700' },
      cancelled: { label: 'ملغي', className: 'bg-red-100 text-red-700' },
      rescheduled: { label: 'معاد جدولته', className: 'bg-amber-100 text-amber-700' },
    };

    const variant = variants[status];
    return (
      <Badge className={variant.className} variant="outline">
        {variant.label}
      </Badge>
    );
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>قسم العلاقات العامة (PR)</CardTitle>
        <CardDescription>إدارة المواعيد وحالة العميل</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Transfer Status Flow */}
        {canEdit && (
          <div className="space-y-3">
            <Label>حالة التحويل</Label>
            <div className="flex items-center gap-2 flex-wrap">
              <Button
                size="sm"
                variant={client.transfer_status === 'active' ? 'default' : 'outline'}
                onClick={() => handleUpdateTransferStatus('active')}
                disabled={isUpdatingStatus}
              >
                نشط
              </Button>
              <ArrowRight className="h-4 w-4 text-muted-foreground" />
              <Button
                size="sm"
                variant={client.transfer_status === 'bad_client' ? 'destructive' : 'outline'}
                onClick={() => handleUpdateTransferStatus('bad_client')}
                disabled={isUpdatingStatus}
              >
                عميل سيء
              </Button>
              <ArrowRight className="h-4 w-4 text-muted-foreground" />
              <Button
                size="sm"
                variant={client.transfer_status === 'approved' ? 'default' : 'outline'}
                onClick={() => handleUpdateTransferStatus('approved')}
                disabled={isUpdatingStatus}
                className="bg-green-600 hover:bg-green-700"
              >
                معتمد
              </Button>
              <ArrowRight className="h-4 w-4 text-muted-foreground" />
              <Button
                size="sm"
                variant={client.transfer_status === 'converted' ? 'default' : 'outline'}
                onClick={() => handleUpdateTransferStatus('converted')}
                disabled={isUpdatingStatus}
                className="bg-purple-600 hover:bg-purple-700"
              >
                محول
              </Button>
            </div>
          </div>
        )}

        {/* Service Requests */}
        {canEdit && (
          <div className="space-y-3">
            <Label>طلبات الخدمات</Label>
            <div className="flex flex-wrap gap-3">
              <Button
                size="sm"
                variant={client.service_requests?.marketResearch ? 'default' : 'outline'}
                onClick={() => handleToggleServiceRequest('marketResearch')}
              >
                {client.service_requests?.marketResearch && (
                  <Check className="ml-2 h-4 w-4" />
                )}
                أبحاث السوق
              </Button>
              <Button
                size="sm"
                variant={client.service_requests?.creative ? 'default' : 'outline'}
                onClick={() => handleToggleServiceRequest('creative')}
              >
                {client.service_requests?.creative && <Check className="ml-2 h-4 w-4" />}
                إبداع وتصميم
              </Button>
              <Button
                size="sm"
                variant={client.service_requests?.content ? 'default' : 'outline'}
                onClick={() => handleToggleServiceRequest('content')}
              >
                {client.service_requests?.content && <Check className="ml-2 h-4 w-4" />}
                كتابة محتوى
              </Button>
            </div>
          </div>
        )}

        {/* Appointments */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label>المواعيد</Label>
            {canEdit && (
              <Button size="sm" onClick={() => setIsAddAppointmentOpen(true)}>
                <Plus className="ml-2 h-4 w-4" />
                إضافة موعد
              </Button>
            )}
          </div>

          {appointments.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Calendar className="h-8 w-8 mx-auto mb-2 opacity-20" />
              <p className="text-sm">لا توجد مواعيد بعد</p>
            </div>
          ) : (
            <div className="space-y-3">
              {appointments.map((appointment) => (
                <div
                  key={appointment.id}
                  className="flex items-start justify-between p-4 border rounded-lg"
                >
                  <div className="space-y-1 flex-1">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      <span className="font-medium">
                        {new Date(appointment.date).toLocaleDateString('ar-EG')}
                      </span>
                      <Clock className="h-4 w-4 text-muted-foreground mr-2" />
                      <span>{appointment.time}</span>
                    </div>
                    {appointment.notes && (
                      <p className="text-sm text-muted-foreground">{appointment.notes}</p>
                    )}
                    <div className="pt-2">{getStatusBadge(appointment.status)}</div>
                  </div>

                  {canEdit && appointment.status === 'scheduled' && (
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          handleUpdateAppointmentStatus(appointment.id!, 'completed')
                        }
                      >
                        <Check className="h-4 w-4 text-green-600" />
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          handleUpdateAppointmentStatus(appointment.id!, 'cancelled')
                        }
                      >
                        <X className="h-4 w-4 text-red-600" />
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </CardContent>

      {/* Add Appointment Dialog */}
      <Dialog open={isAddAppointmentOpen} onOpenChange={setIsAddAppointmentOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>إضافة موعد جديد</DialogTitle>
            <DialogDescription>حدد تاريخ ووقت الموعد مع العميل</DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="date">التاريخ</Label>
              <Input
                id="date"
                type="date"
                value={newAppointment.date}
                onChange={(e) =>
                  setNewAppointment({ ...newAppointment, date: e.target.value })
                }
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="time">الوقت</Label>
              <Input
                id="time"
                type="time"
                value={newAppointment.time}
                onChange={(e) =>
                  setNewAppointment({ ...newAppointment, time: e.target.value })
                }
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">ملاحظات (اختياري)</Label>
              <Textarea
                id="notes"
                value={newAppointment.notes}
                onChange={(e) =>
                  setNewAppointment({ ...newAppointment, notes: e.target.value })
                }
                placeholder="أضف ملاحظات عن الموعد..."
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddAppointmentOpen(false)}>
              إلغاء
            </Button>
            <Button onClick={handleAddAppointment}>إضافة موعد</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
