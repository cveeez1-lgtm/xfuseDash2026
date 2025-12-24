'use client';

import { useState } from 'react';
import { User } from '@/lib/types';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PageHeader } from '@/components/layout/page-header';
import { FinancialDashboard } from './financial-dashboard';
import { FinancialApprovalsPage } from './financial-approvals-page';
import {
  LayoutDashboard,
  FileCheck,
  Wallet,
  TrendingUp,
  Plus,
  DollarSign,
  ArrowUpRight,
  ArrowDownRight,
  Receipt
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';
import { AddExpenseDialog } from './add-expense-dialog';

interface Client {
  id: string;
  name: string;
  business_name?: string;
}

interface Invoice {
  id: string;
  invoice_number: string;
  invoice_date: string;
  due_date: string;
  total_amount: number;
  currency: string;
  approval_status: string;
  status: string;
  notes?: string;
  created_at: string;
  payment_screenshot_url?: string;
  payment_screenshot_uploaded_at?: string;
  payment_screenshot_uploaded_by?: string;
  approved_by?: string;
  approved_at?: string;
  rejected_by?: string;
  rejected_at?: string;
  rejection_reason?: string;
  clients: {
    id: string;
    name: string;
    business_name?: string;
    email?: string;
    phone?: string;
  };
  users: {
    id: string;
    full_name: string;
    email: string;
    role: string;
  };
  approver?: {
    uid: string;
    full_name: string;
    email: string;
    role: string;
  } | null;
  rejecter?: {
    uid: string;
    full_name: string;
    email: string;
    role: string;
  } | null;
}

interface Expense {
  id: string;
  expense_date: string;
  category: string;
  amount: number;
  currency: string;
  description?: string;
  notes?: string;
  attachment_url?: string;
  created_by?: string;
  created_at: string;
  creator_name?: string;
  creator_email?: string;
}

interface FinancialSummary {
  total_revenue_egp: number;
  total_expenses_egp: number;
  net_profit_egp: number;
  total_approved_invoices: number;
  total_expenses_count: number;
}

interface FinancialSystemPageProps {
  currentUser: User;
  clients: Client[];
  allInvoices: Invoice[];
  approvalStats: {
    pending: number;
    approved: number;
    rejected: number;
    total: number;
  };
  financialSummary: FinancialSummary;
  expenses: Expense[];
}

export function FinancialSystemPage({
  currentUser,
  clients,
  allInvoices,
  approvalStats,
  financialSummary,
  expenses
}: FinancialSystemPageProps) {
  const [activeTab, setActiveTab] = useState('overview');
  const [isAddExpenseOpen, setIsAddExpenseOpen] = useState(false);

  return (
    <div className="flex flex-col h-full">
      <PageHeader
        title="النظام المالي الشامل"
        description="إدارة شاملة للمالية والفواتير والموافقات"
      />

      <div className="flex-1 p-4 sm:p-6 lg:p-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-3 mb-6">
            <TabsTrigger value="overview" className="flex items-center gap-2">
              <LayoutDashboard className="h-4 w-4" />
              <span className="hidden sm:inline">النظام المالي</span>
              <span className="sm:hidden">المالي</span>
            </TabsTrigger>
            <TabsTrigger value="approvals" className="flex items-center gap-2">
              <FileCheck className="h-4 w-4" />
              <span className="hidden sm:inline">الموافقة على الفواتير</span>
              <span className="sm:hidden">الموافقات</span>
              {approvalStats.pending > 0 && (
                <span className="ml-1 px-2 py-0.5 text-xs bg-amber-500 text-white rounded-full">
                  {approvalStats.pending}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="finance" className="flex items-center gap-2">
              <Wallet className="h-4 w-4" />
              <span className="hidden sm:inline">المالية</span>
              <span className="sm:hidden">المالية</span>
            </TabsTrigger>
          </TabsList>

          {/* Tab 1: النظام المالي */}
          <TabsContent value="overview" className="mt-0">
            <FinancialDashboard
              currentUser={currentUser}
              clients={clients}
            />
          </TabsContent>

          {/* Tab 2: الموافقة على الفواتير */}
          <TabsContent value="approvals" className="mt-0">
            <FinancialApprovalsPage
              currentUser={currentUser}
              allInvoices={allInvoices}
              stats={approvalStats}
            />
          </TabsContent>

          {/* Tab 3: المالية */}
          <TabsContent value="finance" className="mt-0">
            <div className="space-y-6">
              {/* Financial Summary Cards */}
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                {/* Revenue Card */}
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">الإيرادات</CardTitle>
                    <ArrowUpRight className="h-4 w-4 text-emerald-600" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-emerald-600">
                      {financialSummary.total_revenue_egp.toLocaleString('ar-EG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ج.م
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      من {financialSummary.total_approved_invoices} فاتورة معتمدة
                    </p>
                  </CardContent>
                </Card>

                {/* Expenses Card */}
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">المصروفات</CardTitle>
                    <ArrowDownRight className="h-4 w-4 text-red-600" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-red-600">
                      {financialSummary.total_expenses_egp.toLocaleString('ar-EG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ج.م
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      من {financialSummary.total_expenses_count} مصروف
                    </p>
                  </CardContent>
                </Card>

                {/* Net Profit Card */}
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">صافي الربح</CardTitle>
                    <DollarSign className="h-4 w-4 text-purple-600" />
                  </CardHeader>
                  <CardContent>
                    <div className={`text-2xl font-bold ${financialSummary.net_profit_egp >= 0 ? 'text-purple-600' : 'text-red-600'}`}>
                      {financialSummary.net_profit_egp.toLocaleString('ar-EG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ج.م
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      الإيرادات - المصروفات
                    </p>
                  </CardContent>
                </Card>

                {/* Profit Margin Card */}
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">نسبة الربح</CardTitle>
                    <TrendingUp className="h-4 w-4 text-blue-600" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-blue-600">
                      {financialSummary.total_revenue_egp > 0
                        ? ((financialSummary.net_profit_egp / financialSummary.total_revenue_egp) * 100).toFixed(1)
                        : '0.0'
                      }%
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      هامش الربح الإجمالي
                    </p>
                  </CardContent>
                </Card>
              </div>

              {/* Expenses Table */}
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>المصروفات</CardTitle>
                      <CardDescription>جميع المصروفات المسجلة في النظام</CardDescription>
                    </div>
                    <Button onClick={() => setIsAddExpenseOpen(true)} size="sm">
                      <Plus className="h-4 w-4 mr-2" />
                      إضافة مصروف
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  {expenses.length === 0 ? (
                    <div className="text-center py-12">
                      <Receipt className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                      <h3 className="text-lg font-semibold mb-2">لا توجد مصروفات</h3>
                      <p className="text-muted-foreground mb-4">
                        ابدأ بإضافة مصروفاتك لتتبع الإنفاق
                      </p>
                      <Button onClick={() => setIsAddExpenseOpen(true)}>
                        <Plus className="h-4 w-4 mr-2" />
                        إضافة أول مصروف
                      </Button>
                    </div>
                  ) : (
                    <div className="rounded-md border">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="text-right">التاريخ</TableHead>
                            <TableHead className="text-right">الفئة</TableHead>
                            <TableHead className="text-right">الوصف</TableHead>
                            <TableHead className="text-right">المبلغ</TableHead>
                            <TableHead className="text-right">العملة</TableHead>
                            <TableHead className="text-right">أضيف بواسطة</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {expenses.map((expense) => (
                            <TableRow key={expense.id}>
                              <TableCell className="text-right">
                                {format(new Date(expense.expense_date), 'dd/MM/yyyy', { locale: ar })}
                              </TableCell>
                              <TableCell className="text-right">
                                <Badge variant="outline">
                                  {getCategoryLabel(expense.category)}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-right">
                                <div>
                                  <div className="font-medium">{expense.description || 'لا يوجد وصف'}</div>
                                  {expense.notes && (
                                    <div className="text-xs text-muted-foreground mt-1">{expense.notes}</div>
                                  )}
                                </div>
                              </TableCell>
                              <TableCell className="text-right font-semibold">
                                {expense.amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                              </TableCell>
                              <TableCell className="text-right">
                                <Badge>{expense.currency}</Badge>
                              </TableCell>
                              <TableCell className="text-right text-sm text-muted-foreground">
                                {expense.creator_name || 'غير معروف'}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Add Expense Dialog */}
      <AddExpenseDialog
        open={isAddExpenseOpen}
        onOpenChange={setIsAddExpenseOpen}
        currentUserId={currentUser.uid}
      />
    </div>
  );
}

// Helper function to get category label in Arabic
function getCategoryLabel(category: string): string {
  const labels: Record<string, string> = {
    salaries: 'رواتب',
    rent: 'إيجار',
    utilities: 'مرافق',
    marketing: 'تسويق',
    software: 'برمجيات',
    equipment: 'معدات',
    travel: 'سفر',
    office: 'مكتب',
    maintenance: 'صيانة',
    other: 'أخرى'
  };
  return labels[category] || category;
}
