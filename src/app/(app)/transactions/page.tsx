'use client';

import { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { DataTable } from '@/components/ui/data-table';
import { useSupabaseQuery } from '@/hooks/supabase/use-supabase-query';
import { useSupabaseMutation } from '@/hooks/supabase/use-supabase-mutation';
import {
  Plus,
  ArrowDownCircle,
  ArrowUpCircle,
  Wallet,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Calendar,
  Filter,
} from 'lucide-react';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';
import { Badge } from '@/components/ui/badge';
import type { ColumnDef } from '@tanstack/react-table';

interface Transaction {
  id: string;
  type: 'income' | 'expense';
  amount: number;
  category: string;
  description: string;
  account_id: string;
  reference_number?: string;
  client_id?: string;
  created_at: string;
  accounts?: {
    name: string;
  };
  clients?: {
    name: string;
  };
}

export default function TransactionsPage() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [transactionType, setTransactionType] = useState<'income' | 'expense'>('income');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [accountId, setAccountId] = useState('');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | 'week' | 'month'>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | 'income' | 'expense'>('all');

  // Fetch transactions
  const { data: transactions, refetch } = useSupabaseQuery<Transaction>({
    table: 'transactions',
    select: `
      *,
      accounts(name),
      clients(name)
    `,
    order: { column: 'created_at', ascending: false },
    realtime: true,
  });

  // Fetch accounts
  const { data: accounts } = useSupabaseQuery({
    table: 'accounts',
    select: 'id, name',
  });

  const { insert, isLoading } = useSupabaseMutation({
    table: 'transactions',
    successMessage: 'تمت إضافة المعاملة بنجاح',
    onSuccess: () => {
      refetch();
      setIsDialogOpen(false);
      resetForm();
    },
  });

  const resetForm = () => {
    setAmount('');
    setCategory('');
    setDescription('');
    setAccountId('');
    setReferenceNumber('');
    setTransactionType('income');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    await insert({
      type: transactionType,
      amount: parseFloat(amount),
      category,
      description,
      account_id: accountId,
      reference_number: referenceNumber || null,
    });
  };

  // Calculate statistics
  const totalIncome = transactions
    ?.filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0) || 0;

  const totalExpense = transactions
    ?.filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0) || 0;

  const netBalance = totalIncome - totalExpense;

  // Filter transactions
  const filteredTransactions = transactions?.filter((transaction) => {
    const now = new Date();
    const transactionDate = new Date(transaction.created_at);

    // Date filter
    if (dateFilter === 'today') {
      if (transactionDate.toDateString() !== now.toDateString()) return false;
    } else if (dateFilter === 'week') {
      const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      if (transactionDate < weekAgo) return false;
    } else if (dateFilter === 'month') {
      if (
        transactionDate.getMonth() !== now.getMonth() ||
        transactionDate.getFullYear() !== now.getFullYear()
      ) {
        return false;
      }
    }

    // Type filter
    if (typeFilter !== 'all' && transaction.type !== typeFilter) {
      return false;
    }

    return true;
  });

  const columns: ColumnDef<Transaction>[] = [
    {
      accessorKey: 'type',
      header: 'النوع',
      cell: ({ row }) => {
        const type = row.original.type;
        return (
          <Badge variant={type === 'income' ? 'default' : 'destructive'}>
            {type === 'income' ? (
              <>
                <ArrowDownCircle className="ml-1 h-3 w-3" />
                إيراد
              </>
            ) : (
              <>
                <ArrowUpCircle className="ml-1 h-3 w-3" />
                مصروف
              </>
            )}
          </Badge>
        );
      },
    },
    {
      accessorKey: 'amount',
      header: 'المبلغ',
      cell: ({ row }) => {
        const amount = row.original.amount;
        const type = row.original.type;
        return (
          <span
            className={`font-semibold ${
              type === 'income' ? 'text-emerald-600' : 'text-rose-600'
            }`}
            dir="ltr"
          >
            {type === 'income' ? '+' : '-'}
            {amount.toLocaleString('ar-EG')} ج.م
          </span>
        );
      },
    },
    {
      accessorKey: 'category',
      header: 'الفئة',
    },
    {
      accessorKey: 'description',
      header: 'الوصف',
      cell: ({ row }) => {
        const description = row.original.description;
        return (
          <span className="text-sm text-muted-foreground">
            {description || '-'}
          </span>
        );
      },
    },
    {
      accessorKey: 'accounts.name',
      header: 'الحساب',
      cell: ({ row }) => {
        return row.original.accounts?.name || '-';
      },
    },
    {
      accessorKey: 'reference_number',
      header: 'رقم المرجع',
      cell: ({ row }) => {
        const ref = row.original.reference_number;
        return ref ? (
          <code className="text-xs bg-muted px-2 py-1 rounded">{ref}</code>
        ) : (
          '-'
        );
      },
    },
    {
      accessorKey: 'created_at',
      header: 'التاريخ',
      cell: ({ row }) => {
        return format(new Date(row.original.created_at), 'dd MMM yyyy, HH:mm', {
          locale: ar,
        });
      },
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="المعاملات المالية"
        description="إدارة الإيرادات والمصروفات"
      >
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="ml-2 h-4 w-4" />
              إضافة معاملة
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>إضافة معاملة جديدة</DialogTitle>
              <DialogDescription>
                أدخل تفاصيل المعاملة المالية
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label>نوع المعاملة</Label>
                <Select
                  value={transactionType}
                  onValueChange={(value: 'income' | 'expense') =>
                    setTransactionType(value)
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="income">
                      <div className="flex items-center">
                        <ArrowDownCircle className="ml-2 h-4 w-4 text-emerald-500" />
                        إيراد
                      </div>
                    </SelectItem>
                    <SelectItem value="expense">
                      <div className="flex items-center">
                        <ArrowUpCircle className="ml-2 h-4 w-4 text-rose-500" />
                        مصروف
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="amount">المبلغ (ج.م)</Label>
                <Input
                  id="amount"
                  type="number"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  required
                  dir="ltr"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="category">الفئة</Label>
                <Select value={category} onValueChange={setCategory} required>
                  <SelectTrigger>
                    <SelectValue placeholder="اختر الفئة" />
                  </SelectTrigger>
                  <SelectContent>
                    {transactionType === 'income' ? (
                      <>
                        <SelectItem value="services">خدمات تسويقية</SelectItem>
                        <SelectItem value="courses">دورات تدريبية</SelectItem>
                        <SelectItem value="consulting">استشارات</SelectItem>
                        <SelectItem value="other">أخرى</SelectItem>
                      </>
                    ) : (
                      <>
                        <SelectItem value="salaries">رواتب</SelectItem>
                        <SelectItem value="marketing">إعلانات</SelectItem>
                        <SelectItem value="rent">إيجار</SelectItem>
                        <SelectItem value="utilities">فواتير</SelectItem>
                        <SelectItem value="software">برمجيات</SelectItem>
                        <SelectItem value="other">أخرى</SelectItem>
                      </>
                    )}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="account">الحساب</Label>
                <Select value={accountId} onValueChange={setAccountId} required>
                  <SelectTrigger>
                    <SelectValue placeholder="اختر الحساب" />
                  </SelectTrigger>
                  <SelectContent>
                    {accounts?.map((account: any) => (
                      <SelectItem key={account.id} value={account.id}>
                        {account.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="reference">رقم المرجع (اختياري)</Label>
                <Input
                  id="reference"
                  value={referenceNumber}
                  onChange={(e) => setReferenceNumber(e.target.value)}
                  placeholder="INV-2024-001"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">الوصف</Label>
                <Textarea
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="تفاصيل المعاملة..."
                  rows={3}
                />
              </div>

              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? 'جاري الحفظ...' : 'حفظ المعاملة'}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </PageHeader>

      {/* Statistics Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">إجمالي الإيرادات</CardTitle>
            <TrendingUp className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-600" dir="ltr">
              +{totalIncome.toLocaleString('ar-EG')} ج.م
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">إجمالي المصروفات</CardTitle>
            <TrendingDown className="h-4 w-4 text-rose-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-rose-600" dir="ltr">
              -{totalExpense.toLocaleString('ar-EG')} ج.م
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">الرصيد الصافي</CardTitle>
            <Wallet className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div
              className={`text-2xl font-bold ${
                netBalance >= 0 ? 'text-emerald-600' : 'text-rose-600'
              }`}
              dir="ltr"
            >
              {netBalance >= 0 ? '+' : '-'}
              {Math.abs(netBalance).toLocaleString('ar-EG')} ج.م
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">عدد المعاملات</CardTitle>
            <DollarSign className="h-4 w-4 text-purple-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{transactions?.length || 0}</div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Filter className="h-5 w-5" />
              تصفية المعاملات
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4">
            <div className="flex-1">
              <Label>الفترة الزمنية</Label>
              <Select
                value={dateFilter}
                onValueChange={(value: any) => setDateFilter(value)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">
                    <Calendar className="inline ml-2 h-4 w-4" />
                    كل الفترات
                  </SelectItem>
                  <SelectItem value="today">اليوم</SelectItem>
                  <SelectItem value="week">آخر 7 أيام</SelectItem>
                  <SelectItem value="month">هذا الشهر</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex-1">
              <Label>نوع المعاملة</Label>
              <Select
                value={typeFilter}
                onValueChange={(value: any) => setTypeFilter(value)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">الكل</SelectItem>
                  <SelectItem value="income">إيرادات فقط</SelectItem>
                  <SelectItem value="expense">مصروفات فقط</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Transactions Table */}
      <Card>
        <CardHeader>
          <CardTitle>سجل المعاملات</CardTitle>
        </CardHeader>
        <CardContent>
          <DataTable columns={columns} data={filteredTransactions || []} />
        </CardContent>
      </Card>
    </div>
  );
}
