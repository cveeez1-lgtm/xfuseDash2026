
'use client';

import { useState } from 'react';
import { Client, User } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Phone,
  Mail,
  Building2,
  Copy,
  ExternalLink,
  ArrowRight,
  Trash2,
  FileText,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { AgreementSection } from './agreement-section';
import { ReviewsSection } from './reviews-section';
import { ServicesTab } from './services-tab';
import { NotesTab } from './notes-tab';
import { PageHeader } from '@/components/layout/page-header';
import { ImportantClientDataSection } from './important-client-data-section';
import { ClientTimeline } from './client-timeline';
import { EditClientDialog } from '../edit-client-dialog';
import { ClientCompletionChecklist } from '../client-completion-checklist';
import { DealsTab } from './deals-tab';
import { InvoicesTab } from './invoices-tab';
import { FinancialServicesTab } from './financial-services-tab';
import { LifecycleStageControl } from './lifecycle-stage-control';
import { PRSection } from './pr-section';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';

interface ClientDetailViewProps {
  client: Client;
  currentUser: User;
}

export function ClientDetailView({ client, currentUser }: ClientDetailViewProps) {
  const { toast } = useToast();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('sections');
  const [isDeleting, setIsDeleting] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: 'تم النسخ',
      description: `تم نسخ ${label} بنجاح`,
    });
  };

  const handleDeleteClient = async () => {
    setIsDeleting(true);
    try {
      const response = await fetch('/api/clients/delete', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ clientId: client.id }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'فشل حذف العميل');
      }

      toast({
        title: 'تم الحذف',
        description: 'تم حذف العميل بنجاح',
      });

      // Redirect to clients list
      router.push('/clients');
    } catch (error: any) {
      console.error('Error deleting client:', error);
      toast({
        title: 'خطأ',
        description: error.message || 'فشل حذف العميل',
        variant: 'destructive',
      });
    } finally {
      setIsDeleting(false);
    }
  };


  const getStatusBadge = (status?: string) => {
    if (!status) return null;

    const variants: Record<string, { label: string; className: string }> = {
      pending: { label: 'معلق', className: 'bg-gray-100 text-gray-700' },
      in_progress: { label: 'قيد التنفيذ', className: 'bg-blue-100 text-blue-700' },
      under_review: { label: 'قيد المراجعة', className: 'bg-amber-100 text-amber-700' },
      completed: { label: 'مكتمل', className: 'bg-emerald-100 text-emerald-700' },
      active: { label: 'نشط', className: 'bg-sky-100 text-sky-700' },
      bad_client: { label: 'عميل سيء', className: 'bg-red-100 text-red-700' },
      approved: { label: 'معتمد', className: 'bg-green-100 text-green-700' },
      converted: { label: 'محول', className: 'bg-purple-100 text-purple-700' },
    };

    const variant = variants[status];
    return variant ? (
      <Badge className={variant.className} variant="outline">
        {variant.label}
      </Badge>
    ) : null;
  };

  return (
    <div className="flex flex-col h-full">
      <PageHeader
        title={client.name}
        description={client.business_name || client.phone}
      >
        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.push('/clients')}
        >
          <ArrowRight className="mr-2 h-4 w-4" />
          العودة
        </Button>
      </PageHeader>
      <div className="flex-1 space-y-4 p-4 sm:p-6 lg:p-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-3 flex-wrap">
              {/* Lifecycle Stage Badge */}
              <LifecycleStageControl
                clientId={client.id}
                currentStage={client.lifecycle_stage}
                userRole={currentUser.role}
                rejectionReason={client.rejection_reason}
              />
              {getStatusBadge(client.status)}
              {getStatusBadge(client.transfer_status)}
            </div>
            <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
              {client.phone && (
                <div className="flex items-center gap-1">
                  <Phone className="h-4 w-4" />
                  <span>{client.phone}</span>
                </div>
              )}
              {client.basic_info?.email && (
                <div className="flex items-center gap-1">
                  <Mail className="h-4 w-4" />
                  <span>{client.basic_info.email}</span>
                </div>
              )}
              {client.business_name && (
                <div className="flex items-center gap-1">
                  <Building2 className="h-4 w-4" />
                  <span>{client.business_name}</span>
                </div>
              )}
            </div>
          </div>

        {/* Quick Actions */}
        <div className="flex flex-wrap gap-2 shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={() => copyToClipboard(client.id, 'معرف العميل')}
          >
            <Copy className="ml-2 h-4 w-4" />
            نسخ ID
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => copyToClipboard(client.phone, 'رقم الهاتف')}
          >
            <Copy className="ml-2 h-4 w-4" />
            نسخ الهاتف
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              copyToClipboard(
                `${window.location.origin}/clients/${client.id}`,
                'رابط العميل'
              )
            }
          >
            <ExternalLink className="ml-2 h-4 w-4" />
            نسخ الرابط
          </Button>

          {/* Edit/Complete Data Button */}
          <Button
            variant="default"
            size="sm"
            onClick={() => setShowEditDialog(true)}
          >
            <FileText className="ml-2 h-4 w-4" />
            إكمال البيانات
          </Button>

          {/* Delete Button - Admin Only */}
          {currentUser.role === 'admin' && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  variant="destructive"
                  size="sm"
                  disabled={isDeleting}
                >
                  <Trash2 className="ml-2 h-4 w-4" />
                  حذف العميل
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>هل أنت متأكد؟</AlertDialogTitle>
                  <AlertDialogDescription>
                    سيتم حذف العميل "{client.name}" نهائياً. هذا الإجراء لا يمكن التراجع عنه.
                    سيتم حذف جميع البيانات المرتبطة بهذا العميل.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>إلغاء</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={handleDeleteClient}
                    className="bg-red-600 hover:bg-red-700"
                    disabled={isDeleting}
                  >
                    {isDeleting ? 'جاري الحذف...' : 'حذف نهائي'}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>
      </div>

      {/* Main Content */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-8 lg:w-fit">
          <TabsTrigger value="sections">الأقسام</TabsTrigger>
          <TabsTrigger value="follow-up">المتابعة</TabsTrigger>
          <TabsTrigger value="deals">الصفقات</TabsTrigger>
          <TabsTrigger value="invoices">الفواتير</TabsTrigger>
          <TabsTrigger value="financial-services">الخدمات المالية</TabsTrigger>
          <TabsTrigger value="services">الخدمات</TabsTrigger>
          <TabsTrigger value="timeline">السجل الزمني</TabsTrigger>
          <TabsTrigger value="notes">الملاحظات</TabsTrigger>
        </TabsList>

        {/* Sections Tab */}
        <TabsContent value="sections" className="space-y-4">
          {/* Important Client Data Section - Full Width */}
          {client.client_type === 'important' && client.important_data && (
            <ImportantClientDataSection client={client} />
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Main Content */}
            <div className="lg:col-span-2 space-y-6">
              {/* Agreement Section */}
              {(currentUser.role === 'admin' ||
                currentUser.role === 'moderator' ||
                currentUser.role === 'pr' ||
                currentUser.role === 'team_leader') && (
                <AgreementSection client={client} currentUser={currentUser} />
              )}

              {/* Reviews Section */}
              <ReviewsSection client={client} currentUser={currentUser} />
            </div>

            {/* Sidebar */}
            <div className="space-y-4">
              {/* Client Completion Checklist */}
              <ClientCompletionChecklist
                client={client}
                onCompleteData={() => setShowEditDialog(true)}
              />

              {/* Quick Overview */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">نظرة سريعة</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  <div>
                    <p className="text-muted-foreground">تاريخ التسجيل</p>
                    <p className="font-medium">
                      {new Date(client.registered_at).toLocaleDateString('ar-EG')}
                    </p>
                  </div>
                  {client.business_field && (
                    <div>
                      <p className="text-muted-foreground">مجال العمل</p>
                      <p className="font-medium">{client.business_field}</p>
                    </div>
                  )}
                  {(client as any).moderator && (
                    <div>
                      <p className="text-muted-foreground">المودريتور المسؤول</p>
                      <p className="font-medium">{(client as any).moderator.name}</p>
                    </div>
                  )}
                  {(client as any).follow_up_owner && (
                    <div>
                      <p className="text-muted-foreground">شخص المتابعة</p>
                      <p className="font-medium">{(client as any).follow_up_owner.name}</p>
                    </div>
                  )}
                  {client.pr_status && (
                    <div>
                      <p className="text-muted-foreground">حالة PR</p>
                      <p className="font-medium">
                        {client.pr_status === 'pending' && 'معلق'}
                        {client.pr_status === 'in_progress' && 'قيد التنفيذ'}
                        {client.pr_status === 'under_review' && 'قيد المراجعة'}
                        {client.pr_status === 'completed' && 'مكتمل'}
                      </p>
                    </div>
                  )}
                  {client.research_status && (
                    <div>
                      <p className="text-muted-foreground">حالة البحث</p>
                      <p className="font-medium">
                        {client.research_status === 'pending' && 'معلق'}
                        {client.research_status === 'in_progress' && 'قيد التنفيذ'}
                        {client.research_status === 'completed' && 'مكتمل'}
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Basic Info */}
              {client.basic_info && Object.keys(client.basic_info).length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">معلومات أساسية</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3 text-sm">
                    {client.basic_info.address && (
                      <div>
                        <p className="text-muted-foreground">العنوان</p>
                        <p className="font-medium">{client.basic_info.address}</p>
                      </div>
                    )}
                    {client.basic_info.notes && (
                      <div>
                        <p className="text-muted-foreground">ملاحظات</p>
                        <p className="font-medium">{client.basic_info.notes}</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </TabsContent>

        {/* Follow-up Tab (NEW) */}
        <TabsContent value="follow-up">
          <PRSection client={client} currentUser={currentUser} />
        </TabsContent>

        {/* Deals Tab */}
        <TabsContent value="deals">
          <DealsTab client={client} currentUser={currentUser} />
        </TabsContent>

        {/* Invoices Tab */}
        <TabsContent value="invoices">
          <InvoicesTab client={client} currentUser={currentUser} />
        </TabsContent>

        {/* Financial Services Tab */}
        <TabsContent value="financial-services">
          <FinancialServicesTab client={client} currentUser={currentUser} />
        </TabsContent>

        {/* Services Tab */}
        <TabsContent value="services">
          <ServicesTab client={client} currentUser={currentUser} />
        </TabsContent>

        {/* Timeline Tab */}
        <TabsContent value="timeline">
          <Card>
            <CardHeader>
              <CardTitle>السجل الزمني للعميل</CardTitle>
            </CardHeader>
            <CardContent>
              <ClientTimeline clientId={client.id} />
            </CardContent>
          </Card>
        </TabsContent>

        {/* Notes Tab */}
        <TabsContent value="notes">
          <NotesTab client={client} currentUser={currentUser} />
        </TabsContent>
      </Tabs>
    </div>

      {/* Edit Client Dialog */}
      <EditClientDialog
        open={showEditDialog}
        onOpenChange={setShowEditDialog}
        client={client}
        onSuccess={() => router.refresh()}
      />
    </div>
  );
}
