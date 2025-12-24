'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';
import { ImportantClientForm } from './important-client-form';
import type { Client } from '@/lib/types';
import { createClient } from '@/lib/supabase/client';

// Important Client Schema
const importantClientSchema = z.object({
  name: z.string().min(1, 'الاسم مطلوب'),
  phone: z.string().min(1, 'رقم الهاتف مطلوب'),
  business_name: z.string().optional(),
  business_field: z.string().optional(),
  important_data: z.object({
    basic_info: z.object({
      email: z.string().optional(),
      alternative_phone: z.string().optional(),
      national_id: z.string().optional(),
      tax_number: z.string().optional(),
      commercial_register: z.string().optional(),
      address: z.string().optional(),
      website: z.string().optional(),
    }).optional(),
    business_details: z.object({
      legal_entity_type: z.string().optional(),
      establishment_date: z.string().optional(),
      number_of_employees: z.string().optional(),
      annual_revenue: z.string().optional(),
      business_description: z.string().optional(),
      target_market: z.string().optional(),
      main_competitors: z.string().optional(),
    }).optional(),
    marketing_info: z.object({
      current_marketing_channels: z.array(z.string()).optional(),
      marketing_budget: z.string().optional(),
      marketing_goals: z.string().optional(),
      previous_campaigns: z.string().optional(),
      target_audience: z.string().optional(),
    }).optional(),
    contact_persons: z.array(
      z.object({
        name: z.string().optional(),
        position: z.string().optional(),
        phone: z.string().optional(),
        email: z.string().optional(),
      })
    ).optional(),
    additional_notes: z.string().optional(),
  }).optional(),
});

type ImportantClientFormData = z.infer<typeof importantClientSchema>;

interface EditClientDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  client: Client;
  onSuccess?: () => void;
}

export function EditClientDialog({
  open,
  onOpenChange,
  client,
  onSuccess,
}: EditClientDialogProps) {
  const { toast } = useToast();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const form = useForm<ImportantClientFormData>({
    resolver: zodResolver(importantClientSchema),
    defaultValues: {
      name: client.name || '',
      phone: client.phone || '',
      business_name: client.business_name || '',
      business_field: client.business_field || '',
      important_data: client.important_data || {
        basic_info: {},
        business_details: {},
        marketing_info: { current_marketing_channels: [] },
        contact_persons: [],
        additional_notes: '',
      },
    },
  });

  // Reset form when client changes
  useEffect(() => {
    form.reset({
      name: client.name || '',
      phone: client.phone || '',
      business_name: client.business_name || '',
      business_field: client.business_field || '',
      important_data: client.important_data || {
        basic_info: {},
        business_details: {},
        marketing_info: { current_marketing_channels: [] },
        contact_persons: [],
        additional_notes: '',
      },
    });
  }, [client, form]);

  const onSubmit = async (data: ImportantClientFormData) => {
    setIsLoading(true);

    try {
      const supabase = createClient();

      const { error } = await supabase
        .from('clients')
        .update({
          name: data.name,
          phone: data.phone,
          business_name: data.business_name || null,
          business_field: data.business_field || null,
          important_data: data.important_data || null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', client.id);

      if (error) {
        console.error('Error updating client:', error);
        toast({
          title: 'خطأ',
          description: 'فشل تحديث بيانات العميل',
          variant: 'destructive',
        });
        return;
      }

      toast({
        title: 'نجح',
        description: 'تم تحديث بيانات العميل بنجاح',
      });

      onOpenChange(false);

      if (onSuccess) {
        onSuccess();
      } else {
        // Refresh the page to show updated data
        router.refresh();
      }
    } catch (error) {
      console.error('Error:', error);
      toast({
        title: 'خطأ',
        description: 'حدث خطأ غير متوقع',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-4xl max-h-[90vh] flex flex-col p-0">
        <DialogHeader className="px-6 pt-6">
          <DialogTitle>إكمال بيانات العميل</DialogTitle>
          <DialogDescription>
            أضف أو عدّل معلومات العميل الكاملة
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col flex-1 overflow-hidden">
            {/* Scrollable content */}
            <div className="flex-1 overflow-y-auto px-6 py-4">
              <ImportantClientForm form={form} />
            </div>

            {/* Fixed footer */}
            <DialogFooter className="pt-4 pb-6 px-6 border-t bg-background">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isLoading}
              >
                إلغاء
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading && <Loader2 className="ml-2 h-4 w-4 animate-spin" />}
                حفظ التعديلات
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
