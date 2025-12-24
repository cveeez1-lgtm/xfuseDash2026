'use client';

import { useState, useEffect } from 'react';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import {
  Building,
  Phone,
  Mail,
  MapPin,
  FileText,
  Download,
  ExternalLink,
  Calendar,
  User,
  CheckCircle2,
  Clock,
  XCircle
} from 'lucide-react';
import type { Client } from '@/lib/types';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';
import { createBrowserClient } from '@/lib/supabase/client';

interface ClientDetailsSheetProps {
  client: Client;
  onClose: () => void;
}

export function ClientDetailsSheet({ client, onClose }: ClientDetailsSheetProps) {
  const [marketResearchFiles, setMarketResearchFiles] = useState<any[]>([]);
  const supabase = createBrowserClient();

  useEffect(() => {
    if (client.market_research_files) {
      setMarketResearchFiles(client.market_research_files as any[]);
    }
  }, [client]);

  const getStatusBadge = (status: string) => {
    const statusMap: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
      pending: { label: 'معلق', variant: 'secondary' },
      in_progress: { label: 'قيد التنفيذ', variant: 'default' },
      under_review: { label: 'قيد المراجعة', variant: 'outline' },
      completed: { label: 'مكتمل', variant: 'default' },
    };

    const statusInfo = statusMap[status] || { label: status, variant: 'default' };
    return <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>;
  };

  const downloadFile = async (fileUrl: string, fileName: string) => {
    try {
      const link = document.createElement('a');
      link.href = fileUrl;
      link.download = fileName;
      link.target = '_blank';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      console.error('Error downloading file:', error);
    }
  };

  return (
    <Sheet open={true} onOpenChange={onClose}>
      <SheetContent side="left" className="w-full sm:max-w-2xl overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="text-2xl">{client.name}</SheetTitle>
          <SheetDescription>
            معلومات تفصيلية عن العميل وملفات البحث
          </SheetDescription>
        </SheetHeader>

        <div className="mt-6 space-y-6">
          {/* Basic Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building className="h-5 w-5" />
                المعلومات الأساسية
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">{client.phone}</span>
                </div>
                {client.basic_info?.email && (
                  <div className="flex items-center gap-2">
                    <Mail className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm">{client.basic_info.email}</span>
                  </div>
                )}
                {client.business_name && (
                  <div className="flex items-center gap-2">
                    <Building className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm">{client.business_name}</span>
                  </div>
                )}
                {client.business_field && (
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm">{client.business_field}</span>
                  </div>
                )}
              </div>

              {client.basic_info?.address && (
                <div className="flex items-start gap-2">
                  <MapPin className="h-4 w-4 text-muted-foreground mt-0.5" />
                  <span className="text-sm">{client.basic_info.address}</span>
                </div>
              )}

              {client.basic_info?.notes && (
                <div className="pt-2">
                  <p className="text-sm text-muted-foreground">{client.basic_info.notes}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Service Status */}
          <Card>
            <CardHeader>
              <CardTitle>حالة الخدمات</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-1 gap-3">
                {client.pr_status && (
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">العلاقات العامة</span>
                    {getStatusBadge(client.pr_status)}
                  </div>
                )}
                {client.research_status && (
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">بحث السوق</span>
                    {getStatusBadge(client.research_status)}
                  </div>
                )}
                {client.creative_status && (
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">الإبداع</span>
                    {getStatusBadge(client.creative_status)}
                  </div>
                )}
                {client.content_status && (
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">المحتوى</span>
                    {getStatusBadge(client.content_status)}
                  </div>
                )}
              </div>

              {client.service_requests && (
                <div className="pt-3 border-t">
                  <p className="text-sm font-medium mb-2">الخدمات المطلوبة:</p>
                  <div className="flex flex-wrap gap-2">
                    {client.service_requests.marketResearch && (
                      <Badge variant="outline">بحث السوق</Badge>
                    )}
                    {client.service_requests.content && (
                      <Badge variant="outline">المحتوى</Badge>
                    )}
                    {client.service_requests.creative && (
                      <Badge variant="outline">الإبداع</Badge>
                    )}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Market Research Files */}
          {marketResearchFiles && marketResearchFiles.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  ملفات بحث السوق ({marketResearchFiles.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[300px]">
                  <div className="space-y-3">
                    {marketResearchFiles.map((file, index) => (
                      <div
                        key={index}
                        className="flex items-start justify-between p-3 border rounded-lg hover:bg-accent/50 transition-colors"
                      >
                        <div className="flex-1 space-y-1">
                          <div className="flex items-center gap-2">
                            <FileText className="h-4 w-4 text-muted-foreground" />
                            <span className="text-sm font-medium">{file.fileName}</span>
                          </div>
                          {file.category && (
                            <Badge variant="secondary" className="text-xs">
                              {file.category}
                            </Badge>
                          )}
                          {file.uploadedAt && (
                            <div className="flex items-center gap-1 text-xs text-muted-foreground">
                              <Calendar className="h-3 w-3" />
                              {format(new Date(file.uploadedAt), 'PPP', { locale: ar })}
                            </div>
                          )}
                        </div>
                        <div className="flex gap-1">
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => window.open(file.fileUrl, '_blank')}
                          >
                            <ExternalLink className="h-4 w-4" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => downloadFile(file.fileUrl, file.fileName)}
                          >
                            <Download className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          )}

          {/* Research Summary */}
          {client.market_research_summary && (
            <Card>
              <CardHeader>
                <CardTitle>ملخص البحث (AI)</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                  {client.market_research_summary}
                </p>
              </CardContent>
            </Card>
          )}

          {/* Researcher Comments */}
          {client.researcher_comments && (
            <Card>
              <CardHeader>
                <CardTitle>ملاحظات الباحث</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                  {client.researcher_comments}
                </p>
              </CardContent>
            </Card>
          )}

          {/* Content Calendar Summary */}
          {client.content_calendar && Array.isArray(client.content_calendar) && client.content_calendar.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5" />
                  منسق المحتوى ({client.content_calendar.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {client.content_calendar.slice(0, 5).map((entry: any, index: number) => (
                    <div
                      key={entry.id || index}
                      className="flex items-center justify-between p-2 border rounded"
                    >
                      <div className="flex-1">
                        <p className="text-sm font-medium">{entry.title || entry.idea}</p>
                        <p className="text-xs text-muted-foreground">
                          {entry.platform} • {entry.date}
                        </p>
                      </div>
                      <Badge
                        variant={
                          entry.approvalStatus === 'approved' ? 'default' :
                          entry.approvalStatus === 'pending' ? 'secondary' :
                          'outline'
                        }
                      >
                        {entry.approvalStatus === 'approved' ? 'معتمد' :
                         entry.approvalStatus === 'pending' ? 'قيد المراجعة' :
                         'مسودة'}
                      </Badge>
                    </div>
                  ))}
                  {client.content_calendar.length > 5 && (
                    <p className="text-xs text-muted-foreground text-center pt-2">
                      +{client.content_calendar.length - 5} المزيد...
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Creative Notes */}
          {client.creative_notes && (
            <Card>
              <CardHeader>
                <CardTitle>ملاحظات الإبداع</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                  {client.creative_notes}
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
