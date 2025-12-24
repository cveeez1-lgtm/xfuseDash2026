'use client';

import { useState } from 'react';
import { Client, User } from '@/lib/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Plus, Package, Trash2, Edit } from 'lucide-react';
import { createBrowserClient } from '@/lib/supabase/client';

interface ServicesTabProps {
  client: Client;
  currentUser: User;
}

export function ServicesTab({ client, currentUser }: ServicesTabProps) {
  const { toast } = useToast();
  const supabase = createBrowserClient();
  const [isAddServiceOpen, setIsAddServiceOpen] = useState(false);
  const [services, setServices] = useState(client.offered_services || []);
  const [newService, setNewService] = useState({
    name: '',
    price: '',
    duration: '',
  });

  const canEdit =
    currentUser.role === 'admin' ||
    currentUser.role === 'moderator' ||
    currentUser.role === 'pr' ||
    currentUser.role === 'team_leader';

  const handleAddService = async () => {
    if (!newService.name || !newService.price) {
      toast({
        title: 'خطأ',
        description: 'الرجاء إدخال اسم الخدمة والسعر',
        variant: 'destructive',
      });
      return;
    }

    const service = {
      id: crypto.randomUUID(),
      name: newService.name,
      price: parseFloat(newService.price),
      duration: newService.duration,
    };

    const updatedServices = [...services, service];

    const { error } = await supabase
      .from('clients')
      .update({ offered_services: updatedServices })
      .eq('id', client.id);

    if (error) {
      toast({
        title: 'خطأ',
        description: 'فشل إضافة الخدمة',
        variant: 'destructive',
      });
      return;
    }

    setServices(updatedServices);
    setNewService({ name: '', price: '', duration: '' });
    setIsAddServiceOpen(false);

    toast({
      title: 'نجح',
      description: 'تم إضافة الخدمة بنجاح',
    });
  };

  const handleDeleteService = async (serviceId: string) => {
    const updatedServices = services.filter((s: any) => s.id !== serviceId);

    const { error } = await supabase
      .from('clients')
      .update({ offered_services: updatedServices })
      .eq('id', client.id);

    if (error) {
      toast({
        title: 'خطأ',
        description: 'فشل حذف الخدمة',
        variant: 'destructive',
      });
      return;
    }

    setServices(updatedServices);

    toast({
      title: 'نجح',
      description: 'تم حذف الخدمة',
    });
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>الخدمات المعروضة</CardTitle>
              <CardDescription>قائمة الخدمات المقدمة للعميل</CardDescription>
            </div>
            {canEdit && (
              <Button onClick={() => setIsAddServiceOpen(true)}>
                <Plus className="ml-2 h-4 w-4" />
                إضافة خدمة
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {services.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Package className="h-12 w-12 mx-auto mb-3 opacity-20" />
              <p>لا توجد خدمات معروضة بعد</p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {services.map((service: any) => (
                <Card key={service.id}>
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <CardTitle className="text-lg">{service.name}</CardTitle>
                      {canEdit && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleDeleteService(service.id)}
                        >
                          <Trash2 className="h-4 w-4 text-red-600" />
                        </Button>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">السعر</span>
                      <span className="font-bold text-lg">{service.price} ج.م</span>
                    </div>
                    {service.duration && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">المدة</span>
                        <span className="font-medium">{service.duration}</span>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add Service Dialog */}
      <Dialog open={isAddServiceOpen} onOpenChange={setIsAddServiceOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>إضافة خدمة جديدة</DialogTitle>
            <DialogDescription>أضف خدمة جديدة لعرضها على العميل</DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="name">اسم الخدمة</Label>
              <Input
                id="name"
                placeholder="مثال: إدارة حسابات التواصل الاجتماعي"
                value={newService.name}
                onChange={(e) => setNewService({ ...newService, name: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="price">السعر (ج.م)</Label>
              <Input
                id="price"
                type="number"
                placeholder="5000"
                value={newService.price}
                onChange={(e) => setNewService({ ...newService, price: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="duration">المدة (اختياري)</Label>
              <Input
                id="duration"
                placeholder="شهر واحد"
                value={newService.duration}
                onChange={(e) => setNewService({ ...newService, duration: e.target.value })}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddServiceOpen(false)}>
              إلغاء
            </Button>
            <Button onClick={handleAddService}>إضافة خدمة</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
