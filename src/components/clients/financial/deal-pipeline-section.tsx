'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ClientDeal, PipelineStage, DealStage } from '@/lib/types';
import {
  TrendingUp,
  Plus,
  Edit,
  Calendar,
  DollarSign,
  User,
  CheckCircle2,
  Clock,
  AlertCircle,
  XCircle,
  ArrowRight,
  MessageSquare
} from 'lucide-react';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';
import { CreateDealDialog } from './create-deal-dialog';
import { DealDetailsDialog } from './deal-details-dialog';

interface DealPipelineSectionProps {
  clientId: string;
  deals: ClientDeal[];
  onDealCreated?: () => void;
  onDealUpdated?: () => void;
  onRefresh?: () => void;
  currentUser?: any;
}

const PIPELINE_STAGES: { value: PipelineStage; label: string; color: string; icon: any }[] = [
  { value: 'new', label: 'عميل جديد', color: 'bg-slate-100 text-slate-700 dark:bg-slate-800', icon: User },
  { value: 'contacted', label: 'تم التواصل', color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30', icon: MessageSquare },
  { value: 'gathering_info', label: 'جمع المعلومات', color: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30', icon: TrendingUp },
  { value: 'awaiting_info', label: 'بانتظار المعلومات', color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30', icon: Clock },
  { value: 'proposal_sent', label: 'تم إرسال العرض', color: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30', icon: ArrowRight },
  { value: 'negotiation', label: 'مفاوضات', color: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30', icon: MessageSquare },
  { value: 'deal_agreed', label: 'تم الاتفاق', color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30', icon: CheckCircle2 },
  { value: 'active_client', label: 'عميل نشط', color: 'bg-green-100 text-green-700 dark:bg-green-900/30', icon: CheckCircle2 },
  { value: 'completed', label: 'مكتمل', color: 'bg-teal-100 text-teal-700 dark:bg-teal-900/30', icon: CheckCircle2 },
  { value: 'cancelled', label: 'ملغي', color: 'bg-red-100 text-red-700 dark:bg-red-900/30', icon: XCircle },
];

export function DealPipelineSection({
  clientId,
  deals,
  onDealCreated,
  onDealUpdated,
  onRefresh,
  currentUser
}: DealPipelineSectionProps) {
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [selectedDeal, setSelectedDeal] = useState<ClientDeal | null>(null);
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);
  const [filterStage, setFilterStage] = useState<PipelineStage | 'all'>('all');

  const filteredDeals = filterStage === 'all'
    ? deals
    : deals.filter(deal => deal.pipeline_stage === filterStage);

  const activeDeal = deals.find(deal =>
    ['active_client', 'deal_agreed'].includes(deal.pipeline_stage)
  );

  const handleViewDeal = (deal: ClientDeal) => {
    setSelectedDeal(deal);
    setDetailsDialogOpen(true);
  };

  return (
    <>
      <Card className="bg-white dark:bg-slate-900">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              تتبع مراحل الصفقة (Deal Pipeline)
            </CardTitle>
            <Button
              onClick={() => setCreateDialogOpen(true)}
              className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700"
            >
              <Plus className="ml-2 h-4 w-4" />
              صفقة جديدة
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {deals.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <TrendingUp className="h-16 w-16 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">لا توجد صفقات بعد</h3>
              <p className="text-sm text-muted-foreground mb-4">
                ابدأ بإنشاء صفقة جديدة لتتبع مراحل العمل مع هذا العميل
              </p>
              <Button
                onClick={() => setCreateDialogOpen(true)}
                variant="outline"
              >
                <Plus className="ml-2 h-4 w-4" />
                إنشاء أول صفقة
              </Button>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Active Deal Highlight */}
              {activeDeal && (
                <div className="p-6 rounded-lg bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/20 border-2 border-emerald-200 dark:border-emerald-800">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
                      <h3 className="text-lg font-bold text-emerald-900 dark:text-emerald-100">
                        الصفقة النشطة
                      </h3>
                    </div>
                    <PipelineStageBadge stage={activeDeal.pipeline_stage} />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <div className="text-sm text-muted-foreground">اسم الصفقة</div>
                      <div className="font-semibold">{activeDeal.deal_name}</div>
                    </div>
                    <div>
                      <div className="text-sm text-muted-foreground">القيمة المتوقعة</div>
                      <div className="font-bold text-emerald-600 dark:text-emerald-400">
                        {formatCurrency(activeDeal.expected_value, activeDeal.currency)}
                      </div>
                    </div>
                    <div>
                      <div className="text-sm text-muted-foreground">تاريخ البدء</div>
                      <div className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {format(new Date(activeDeal.created_at), 'dd MMMM yyyy', { locale: ar })}
                      </div>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleViewDeal(activeDeal)}
                    className="mt-4"
                  >
                    <Edit className="ml-2 h-4 w-4" />
                    عرض التفاصيل
                  </Button>
                </div>
              )}

              {/* Pipeline Visualization */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-lg">المراحل</h3>
                  <Select value={filterStage} onValueChange={(value) => setFilterStage(value as PipelineStage | 'all')}>
                    <SelectTrigger className="w-[200px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">جميع المراحل</SelectItem>
                      {PIPELINE_STAGES.map(stage => (
                        <SelectItem key={stage.value} value={stage.value}>
                          {stage.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Stage Cards Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {PIPELINE_STAGES.map(stage => {
                    const stageDeals = deals.filter(d => d.pipeline_stage === stage.value);
                    const StageIcon = stage.icon;

                    return (
                      <div
                        key={stage.value}
                        className={`p-4 rounded-lg border-2 ${
                          filterStage === 'all' || filterStage === stage.value
                            ? 'opacity-100'
                            : 'opacity-50'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-2">
                            <StageIcon className="h-4 w-4" />
                            <span className="font-medium text-sm">{stage.label}</span>
                          </div>
                          <Badge variant="secondary">{stageDeals.length}</Badge>
                        </div>
                        {stageDeals.length > 0 && (
                          <div className="space-y-2">
                            {stageDeals.slice(0, 2).map(deal => (
                              <div
                                key={deal.id}
                                className="p-2 rounded bg-slate-50 dark:bg-slate-800 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700"
                                onClick={() => handleViewDeal(deal)}
                              >
                                <div className="text-sm font-medium truncate">
                                  {deal.deal_name}
                                </div>
                                <div className="text-xs text-muted-foreground">
                                  {formatCurrency(deal.expected_value, deal.currency)}
                                </div>
                              </div>
                            ))}
                            {stageDeals.length > 2 && (
                              <div className="text-xs text-center text-muted-foreground">
                                +{stageDeals.length - 2} أخرى
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* All Deals Table */}
              <div className="space-y-3">
                <h3 className="font-semibold text-lg">جميع الصفقات ({filteredDeals.length})</h3>
                <div className="space-y-2">
                  {filteredDeals.map(deal => (
                    <div
                      key={deal.id}
                      className="p-4 rounded-lg border hover:border-indigo-300 dark:hover:border-indigo-700 cursor-pointer transition-all"
                      onClick={() => handleViewDeal(deal)}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <h4 className="font-semibold">{deal.deal_name}</h4>
                            <PipelineStageBadge stage={deal.pipeline_stage} />
                            {deal.deal_stage && <DealStageBadge stage={deal.deal_stage} />}
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                            <div className="flex items-center gap-2 text-muted-foreground">
                              <DollarSign className="h-4 w-4" />
                              <span>القيمة: {formatCurrency(deal.expected_value, deal.currency)}</span>
                            </div>
                            <div className="flex items-center gap-2 text-muted-foreground">
                              <Calendar className="h-4 w-4" />
                              <span>تم الإنشاء: {format(new Date(deal.created_at), 'dd/MM/yyyy')}</span>
                            </div>
                            {deal.expected_close_date && (
                              <div className="flex items-center gap-2 text-muted-foreground">
                                <Clock className="h-4 w-4" />
                                <span>الإغلاق المتوقع: {format(new Date(deal.expected_close_date), 'dd/MM/yyyy')}</span>
                              </div>
                            )}
                          </div>
                        </div>
                        <Button variant="ghost" size="sm">
                          <Edit className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Dialogs */}
      <CreateDealDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
        clientId={clientId}
        onSuccess={() => {
          setCreateDialogOpen(false);
          onDealCreated?.();
          onRefresh?.();
        }}
      />

      {selectedDeal && (
        <DealDetailsDialog
          open={detailsDialogOpen}
          onOpenChange={setDetailsDialogOpen}
          deal={selectedDeal}
          onUpdate={() => {
            setDetailsDialogOpen(false);
            onDealUpdated?.();
            onRefresh?.();
          }}
        />
      )}
    </>
  );
}

// Helper Components
function PipelineStageBadge({ stage }: { stage: PipelineStage }) {
  const config = PIPELINE_STAGES.find(s => s.value === stage);
  if (!config) return null;

  const StageIcon = config.icon;

  return (
    <Badge className={config.color} variant="outline">
      <StageIcon className="ml-1 h-3 w-3" />
      {config.label}
    </Badge>
  );
}

function DealStageBadge({ stage }: { stage: DealStage }) {
  const stageConfig: Record<DealStage, { label: string; className: string }> = {
    lead: { label: 'عميل محتمل', className: 'bg-gray-100 text-gray-700' },
    qualified: { label: 'مؤهل', className: 'bg-blue-100 text-blue-700' },
    proposal: { label: 'عرض سعر', className: 'bg-purple-100 text-purple-700' },
    negotiation: { label: 'مفاوضات', className: 'bg-orange-100 text-orange-700' },
    won: { label: 'تم الفوز', className: 'bg-emerald-100 text-emerald-700' },
    lost: { label: 'خسارة', className: 'bg-red-100 text-red-700' },
  };

  const config = stageConfig[stage];
  return (
    <Badge className={config.className} variant="outline">
      {config.label}
    </Badge>
  );
}

function formatCurrency(amount: number, currency: string): string {
  return new Intl.NumberFormat('ar-EG', {
    style: 'currency',
    currency: currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  }).format(amount);
}
