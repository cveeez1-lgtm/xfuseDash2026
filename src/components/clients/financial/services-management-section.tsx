'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { ClientService, AVAILABLE_SERVICES } from '@/lib/types';
import {
  Briefcase,
  Plus,
  Edit,
  Calendar,
  DollarSign,
  User,
  CheckCircle2,
  Clock,
  PauseCircle,
  XCircle,
  Play
} from 'lucide-react';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';
import { CreateServiceDialog } from './create-service-dialog';
import { ServiceDetailsDialog } from './service-details-dialog';

interface ServicesManagementSectionProps {
  clientId: string;
  services: ClientService[];
  onServiceCreated?: () => void;
  onServiceUpdated?: () => void;
  onRefresh?: () => void;
  currentUser?: any;
}

export function ServicesManagementSection({
  clientId,
  services,
  onServiceCreated,
  onServiceUpdated,
  onRefresh,
  currentUser
}: ServicesManagementSectionProps) {
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [selectedService, setSelectedService] = useState<ClientService | null>(null);
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);

  const handleViewService = (service: ClientService) => {
    setSelectedService(service);
    setDetailsDialogOpen(true);
  };

  const activeServices = services.filter(s => s.status === 'active');
  const totalMonthlyValue = activeServices.reduce((sum, s) => sum + (s.price || 0), 0);

  return (
    <>
      <Card className="bg-white dark:bg-slate-900">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Briefcase className="h-5 w-5" />
              إدارة الخدمات
            </CardTitle>
            <Button
              onClick={() => setCreateDialogOpen(true)}
              className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700"
            >
              <Plus className="ml-2 h-4 w-4" />
              خدمة جديدة
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {services.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Briefcase className="h-16 w-16 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">لا توجد خدمات بعد</h3>
              <p className="text-sm text-muted-foreground mb-4">
                ابدأ بإضافة خدمات جديدة لهذا العميل
              </p>
              <Button
                onClick={() => setCreateDialogOpen(true)}
                variant="outline"
              >
                <Plus className="ml-2 h-4 w-4" />
                إضافة أول خدمة
              </Button>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Summary Cards */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <SummaryCard
                  title="إجمالي الخدمات"
                  value={services.length}
                  icon={<Briefcase className="h-4 w-4" />}
                  color="blue"
                />
                <SummaryCard
                  title="خدمات نشطة"
                  value={activeServices.length}
                  icon={<CheckCircle2 className="h-4 w-4" />}
                  color="green"
                />
                <SummaryCard
                  title="معلقة"
                  value={services.filter(s => s.status === 'pending').length}
                  icon={<Clock className="h-4 w-4" />}
                  color="amber"
                />
                <div className="p-4 rounded-lg border bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-900/20 dark:to-purple-900/20 border-indigo-200 dark:border-indigo-800">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-muted-foreground">القيمة الشهرية</span>
                    <DollarSign className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                  </div>
                  <div className="text-xl font-bold text-indigo-600 dark:text-indigo-400">
                    ${totalMonthlyValue.toFixed(0)}
                  </div>
                </div>
              </div>

              {/* Services by Category */}
              <div className="space-y-4">
                <h3 className="font-semibold text-lg">الخدمات حسب التصنيف</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {getCategoryCounts(services).map(({ category, count, label }) => (
                    <div
                      key={category}
                      className="p-3 rounded-lg border bg-slate-50 dark:bg-slate-800 flex items-center justify-between"
                    >
                      <span className="text-sm font-medium">{label}</span>
                      <Badge variant="secondary">{count}</Badge>
                    </div>
                  ))}
                </div>
              </div>

              {/* Services Table */}
              <div className="space-y-3">
                <h3 className="font-semibold text-lg">جميع الخدمات</h3>
                <div className="rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-slate-50 dark:bg-slate-800">
                        <TableHead>اسم الخدمة</TableHead>
                        <TableHead>التصنيف</TableHead>
                        <TableHead>السعر</TableHead>
                        <TableHead>المدة</TableHead>
                        <TableHead>المسؤول</TableHead>
                        <TableHead>الحالة</TableHead>
                        <TableHead>الإجراءات</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {services.map((service) => (
                        <TableRow
                          key={service.id}
                          className="hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                          onClick={() => handleViewService(service)}
                        >
                          <TableCell className="font-medium">
                            <div>
                              <div>{service.service_name}</div>
                              {service.description && (
                                <div className="text-xs text-muted-foreground truncate max-w-xs">
                                  {service.description}
                                </div>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">
                              {getCategoryLabel(service.service_category)}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {service.price ? (
                              <div className="flex items-center gap-1 font-semibold">
                                <DollarSign className="h-3 w-3" />
                                {service.price.toFixed(0)}
                              </div>
                            ) : (
                              <span className="text-muted-foreground text-sm">-</span>
                            )}
                          </TableCell>
                          <TableCell>
                            <div className="text-sm">
                              {service.duration || '-'}
                            </div>
                          </TableCell>
                          <TableCell>
                            {service.assigned_to ? (
                              <div className="flex items-center gap-1 text-sm">
                                <User className="h-3 w-3" />
                                <span>موظف</span>
                              </div>
                            ) : (
                              <span className="text-muted-foreground text-sm">غير محدد</span>
                            )}
                          </TableCell>
                          <TableCell>
                            <ServiceStatusBadge status={service.status} />
                          </TableCell>
                          <TableCell>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleViewService(service);
                              }}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>

              {/* Active Services Timeline */}
              {activeServices.length > 0 && (
                <div className="space-y-3">
                  <h3 className="font-semibold text-lg">الخدمات النشطة - الخط الزمني</h3>
                  <div className="space-y-2">
                    {activeServices.map(service => (
                      <div
                        key={service.id}
                        className="p-4 rounded-lg border-l-4 border-emerald-500 bg-emerald-50 dark:bg-emerald-900/20"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <h4 className="font-semibold">{service.service_name}</h4>
                          <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">
                            نشط
                          </Badge>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
                          {service.start_date && (
                            <div className="flex items-center gap-2 text-muted-foreground">
                              <Calendar className="h-3 w-3" />
                              <span>بدأ: {format(new Date(service.start_date), 'dd/MM/yyyy')}</span>
                            </div>
                          )}
                          {service.end_date && (
                            <div className="flex items-center gap-2 text-muted-foreground">
                              <Calendar className="h-3 w-3" />
                              <span>ينتهي: {format(new Date(service.end_date), 'dd/MM/yyyy')}</span>
                            </div>
                          )}
                          {service.price && (
                            <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-semibold">
                              <DollarSign className="h-3 w-3" />
                              <span>${service.price.toFixed(0)} / {service.duration || 'شهر'}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Dialogs */}
      <CreateServiceDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
        clientId={clientId}
        onSuccess={() => {
          setCreateDialogOpen(false);
          onServiceCreated?.();
          onRefresh?.();
        }}
      />

      {selectedService && (
        <ServiceDetailsDialog
          open={detailsDialogOpen}
          onOpenChange={setDetailsDialogOpen}
          service={selectedService}
          onUpdate={() => {
            setDetailsDialogOpen(false);
            onServiceUpdated?.();
            onRefresh?.();
          }}
        />
      )}
    </>
  );
}

// Helper Components
function SummaryCard({ title, value, icon, color }: {
  title: string;
  value: number;
  icon: React.ReactNode;
  color: 'blue' | 'green' | 'amber' | 'red';
}) {
  const colorClasses = {
    blue: 'bg-blue-50 border-blue-200 dark:bg-blue-900/20 dark:border-blue-800 text-blue-600 dark:text-blue-400',
    green: 'bg-emerald-50 border-emerald-200 dark:bg-emerald-900/20 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400',
    amber: 'bg-amber-50 border-amber-200 dark:bg-amber-900/20 dark:border-amber-800 text-amber-600 dark:text-amber-400',
    red: 'bg-red-50 border-red-200 dark:bg-red-900/20 dark:border-red-800 text-red-600 dark:text-red-400',
  };

  return (
    <div className={`p-4 rounded-lg border ${colorClasses[color]}`}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm text-muted-foreground">{title}</span>
        {icon}
      </div>
      <div className="text-2xl font-bold">{value}</div>
    </div>
  );
}

function ServiceStatusBadge({ status }: { status: string }) {
  const statusConfig: Record<string, { label: string; className: string; icon: any }> = {
    pending: {
      label: 'معلقة',
      className: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
      icon: Clock
    },
    active: {
      label: 'نشطة',
      className: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
      icon: Play
    },
    paused: {
      label: 'متوقفة',
      className: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
      icon: PauseCircle
    },
    completed: {
      label: 'مكتملة',
      className: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
      icon: CheckCircle2
    },
    cancelled: {
      label: 'ملغية',
      className: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
      icon: XCircle
    },
  };

  const config = statusConfig[status] || statusConfig.pending;
  const StatusIcon = config.icon;

  return (
    <Badge className={config.className} variant="outline">
      <StatusIcon className="ml-1 h-3 w-3" />
      {config.label}
    </Badge>
  );
}

function getCategoryLabel(category: string): string {
  const service = AVAILABLE_SERVICES.find(s => s.id === category);
  return service?.name || category;
}

function getCategoryCounts(services: ClientService[]) {
  const counts = new Map<string, number>();

  services.forEach(service => {
    const current = counts.get(service.service_category) || 0;
    counts.set(service.service_category, current + 1);
  });

  return Array.from(counts.entries())
    .map(([category, count]) => ({
      category,
      count,
      label: getCategoryLabel(category)
    }))
    .filter(item => item.count > 0)
    .sort((a, b) => b.count - a.count);
}
