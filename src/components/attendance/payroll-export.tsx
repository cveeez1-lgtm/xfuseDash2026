'use client';

import { useState, useMemo } from 'react';
import { Attendance, User } from '@/lib/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Download, FileSpreadsheet, FileText, Printer, Search, TrendingUp, TrendingDown, Clock, Users } from 'lucide-react';
import { generatePayrollExport, intervalToHours } from '@/lib/attendance-utils';
import { useToast } from '@/hooks/use-toast';
import { format, startOfMonth, endOfMonth, parseISO } from 'date-fns';
import { ar } from 'date-fns/locale';

interface Props {
  attendanceRecords: Attendance[];
  users: User[];
}

export default function PayrollExport({ attendanceRecords, users }: Props) {
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'name' | 'hours' | 'points'>('name');
  const { toast } = useToast();

  const payrollData = generatePayrollExport(attendanceRecords, selectedMonth, selectedYear);

  // فلترة وترتيب البيانات
  const filteredAndSortedData = useMemo(() => {
    let data = payrollData.filter(d => 
      d.user_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (d.employee_id && d.employee_id.includes(searchQuery))
    );

    switch (sortBy) {
      case 'hours':
        data = data.sort((a, b) => b.total_regular_hours - a.total_regular_hours);
        break;
      case 'points':
        data = data.sort((a, b) => b.total_points - a.total_points);
        break;
      default:
        data = data.sort((a, b) => a.user_name.localeCompare(b.user_name, 'ar'));
    }

    return data;
  }, [payrollData, searchQuery, sortBy]);

  // حساب الإحصائيات الإجمالية
  const totals = useMemo(() => {
    return filteredAndSortedData.reduce((acc, data) => ({
      regularHours: acc.regularHours + data.total_regular_hours,
      overtimeHours: acc.overtimeHours + data.total_overtime_hours,
      absenceDays: acc.absenceDays + data.total_absence_days,
      leaveDays: acc.leaveDays + data.total_paid_leave_days,
      lateDays: acc.lateDays + data.late_days,
      points: acc.points + data.total_points,
    }), {
      regularHours: 0,
      overtimeHours: 0,
      absenceDays: 0,
      leaveDays: 0,
      lateDays: 0,
      points: 0,
    });
  }, [filteredAndSortedData]);

  const exportToCSV = () => {
    const headers = [
      'اسم الموظف',
      'رقم الموظف',
      'ساعات العمل العادية',
      'ساعات العمل الإضافية',
      'أيام الغياب',
      'أيام الإجازة المدفوعة',
      'أيام التأخير',
      'النقاط',
    ];

    const rows = filteredAndSortedData.map(data => [
      data.user_name,
      data.employee_id || '-',
      data.total_regular_hours.toFixed(2),
      data.total_overtime_hours.toFixed(2),
      data.total_absence_days,
      data.total_paid_leave_days,
      data.late_days,
      data.total_points,
    ]);

    // إضافة صف المجاميع
    rows.push([
      'الإجمالي',
      '-',
      totals.regularHours.toFixed(2),
      totals.overtimeHours.toFixed(2),
      totals.absenceDays.toString(),
      totals.leaveDays.toString(),
      totals.lateDays.toString(),
      totals.points.toString(),
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.join(',')),
    ].join('\n');

    const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `payroll_${selectedYear}_${selectedMonth}.csv`;
    link.click();

    toast({
      title: 'تم التصدير',
      description: 'تم تصدير كشف الرواتب بنجاح كملف CSV',
    });
  };

  const exportToExcel = () => {
    // تنسيق HTML للتصدير كـ Excel
    const monthName = new Date(selectedYear, selectedMonth - 1).toLocaleString('ar', { month: 'long' });
    
    let htmlContent = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel">
      <head>
        <meta charset="UTF-8">
        <style>
          table { border-collapse: collapse; direction: rtl; }
          th, td { border: 1px solid #000; padding: 8px; text-align: center; }
          th { background-color: #4472C4; color: white; font-weight: bold; }
          .header { font-size: 18px; font-weight: bold; text-align: center; padding: 10px; }
          .subheader { font-size: 14px; text-align: center; padding: 5px; color: #666; }
          .total-row { background-color: #E2EFDA; font-weight: bold; }
          .highlight { background-color: #FFF2CC; }
        </style>
      </head>
      <body>
        <div class="header">كشف الرواتب - ${monthName} ${selectedYear}</div>
        <div class="subheader">تاريخ الإنشاء: ${format(new Date(), 'dd/MM/yyyy HH:mm', { locale: ar })}</div>
        <br/>
        <table>
          <tr>
            <th>#</th>
            <th>اسم الموظف</th>
            <th>رقم الموظف</th>
            <th>ساعات العمل العادية</th>
            <th>ساعات العمل الإضافية</th>
            <th>إجمالي الساعات</th>
            <th>أيام الغياب</th>
            <th>أيام الإجازة</th>
            <th>أيام التأخير</th>
            <th>النقاط</th>
          </tr>
    `;

    filteredAndSortedData.forEach((data, index) => {
      const totalHours = data.total_regular_hours + data.total_overtime_hours;
      const highlightClass = data.late_days > 3 || data.total_absence_days > 2 ? 'highlight' : '';
      
      htmlContent += `
        <tr class="${highlightClass}">
          <td>${index + 1}</td>
          <td>${data.user_name}</td>
          <td>${data.employee_id || '-'}</td>
          <td>${data.total_regular_hours.toFixed(2)}</td>
          <td>${data.total_overtime_hours.toFixed(2)}</td>
          <td>${totalHours.toFixed(2)}</td>
          <td>${data.total_absence_days}</td>
          <td>${data.total_paid_leave_days}</td>
          <td>${data.late_days}</td>
          <td>${data.total_points}</td>
        </tr>
      `;
    });

    // إضافة صف المجاميع
    htmlContent += `
      <tr class="total-row">
        <td colspan="3">الإجمالي</td>
        <td>${totals.regularHours.toFixed(2)}</td>
        <td>${totals.overtimeHours.toFixed(2)}</td>
        <td>${(totals.regularHours + totals.overtimeHours).toFixed(2)}</td>
        <td>${totals.absenceDays}</td>
        <td>${totals.leaveDays}</td>
        <td>${totals.lateDays}</td>
        <td>${totals.points}</td>
      </tr>
    </table>
    <br/>
    <div class="subheader">
      عدد الموظفين: ${filteredAndSortedData.length} | 
      متوسط ساعات العمل: ${(totals.regularHours / filteredAndSortedData.length || 0).toFixed(1)} ساعة
    </div>
    </body></html>
    `;

    const blob = new Blob([htmlContent], { type: 'application/vnd.ms-excel;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `payroll_${selectedYear}_${selectedMonth}.xls`;
    link.click();

    toast({
      title: 'تم التصدير',
      description: 'تم تصدير كشف الرواتب بنجاح كملف Excel',
    });
  };

  const printReport = () => {
    const monthName = new Date(selectedYear, selectedMonth - 1).toLocaleString('ar', { month: 'long' });
    
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      toast({
        title: 'خطأ',
        description: 'يرجى السماح بالنوافذ المنبثقة للطباعة',
        variant: 'destructive',
      });
      return;
    }

    printWindow.document.write(`
      <!DOCTYPE html>
      <html dir="rtl">
      <head>
        <meta charset="UTF-8">
        <title>كشف الرواتب - ${monthName} ${selectedYear}</title>
        <style>
          body { font-family: 'Arial', sans-serif; padding: 20px; direction: rtl; }
          h1 { text-align: center; color: #333; margin-bottom: 5px; }
          .subtitle { text-align: center; color: #666; margin-bottom: 20px; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; }
          th, td { border: 1px solid #ddd; padding: 10px; text-align: center; }
          th { background-color: #4472C4; color: white; }
          .total-row { background-color: #E2EFDA; font-weight: bold; }
          .summary { margin-top: 20px; padding: 15px; background: #f5f5f5; border-radius: 8px; }
          @media print {
            .no-print { display: none; }
          }
        </style>
      </head>
      <body>
        <h1>كشف الرواتب</h1>
        <div class="subtitle">${monthName} ${selectedYear}</div>
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>الموظف</th>
              <th>رقم الموظف</th>
              <th>ساعات عادية</th>
              <th>ساعات إضافية</th>
              <th>غياب</th>
              <th>إجازة</th>
              <th>تأخير</th>
              <th>النقاط</th>
            </tr>
          </thead>
          <tbody>
            ${filteredAndSortedData.map((data, i) => `
              <tr>
                <td>${i + 1}</td>
                <td>${data.user_name}</td>
                <td>${data.employee_id || '-'}</td>
                <td>${data.total_regular_hours.toFixed(1)}</td>
                <td>${data.total_overtime_hours.toFixed(1)}</td>
                <td>${data.total_absence_days}</td>
                <td>${data.total_paid_leave_days}</td>
                <td>${data.late_days}</td>
                <td>${data.total_points}</td>
              </tr>
            `).join('')}
            <tr class="total-row">
              <td colspan="3">الإجمالي</td>
              <td>${totals.regularHours.toFixed(1)}</td>
              <td>${totals.overtimeHours.toFixed(1)}</td>
              <td>${totals.absenceDays}</td>
              <td>${totals.leaveDays}</td>
              <td>${totals.lateDays}</td>
              <td>${totals.points}</td>
            </tr>
          </tbody>
        </table>
        <div class="summary">
          <strong>ملخص:</strong>
          عدد الموظفين: ${filteredAndSortedData.length} |
          إجمالي ساعات العمل: ${(totals.regularHours + totals.overtimeHours).toFixed(1)} ساعة |
          متوسط ساعات العمل: ${((totals.regularHours + totals.overtimeHours) / filteredAndSortedData.length || 0).toFixed(1)} ساعة/موظف
        </div>
        <div class="subtitle" style="margin-top: 30px;">
          تاريخ الطباعة: ${format(new Date(), 'dd/MM/yyyy HH:mm')}
        </div>
        <script>window.onload = function() { window.print(); }</script>
      </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <div className="space-y-6">
      {/* ملخص سريع */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">إجمالي الساعات</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{(totals.regularHours + totals.overtimeHours).toFixed(0)}</div>
            <p className="text-xs text-muted-foreground">
              {totals.regularHours.toFixed(0)} عادية + {totals.overtimeHours.toFixed(0)} إضافية
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">الموظفين</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{filteredAndSortedData.length}</div>
            <p className="text-xs text-muted-foreground">موظف في التقرير</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">أيام الغياب</CardTitle>
            <TrendingDown className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{totals.absenceDays}</div>
            <p className="text-xs text-muted-foreground">يوم غياب إجمالي</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">إجمالي النقاط</CardTitle>
            <TrendingUp className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{totals.points}</div>
            <p className="text-xs text-muted-foreground">نقطة للفريق</p>
          </CardContent>
        </Card>
      </div>

      {/* الجدول الرئيسي */}
      <Card>
        <CardHeader>
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div>
              <CardTitle className="flex items-center gap-2">
                <FileSpreadsheet className="h-5 w-5" />
                تصدير كشف الرواتب
              </CardTitle>
              <CardDescription>تقرير شهري مفصل لحساب الرواتب</CardDescription>
            </div>
            <div className="flex flex-wrap gap-2">
              <Select value={selectedMonth.toString()} onValueChange={(v) => setSelectedMonth(parseInt(v))}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Array.from({ length: 12 }, (_, i) => (
                    <SelectItem key={i + 1} value={(i + 1).toString()}>
                      {new Date(2024, i).toLocaleString('ar', { month: 'long' })}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={selectedYear.toString()} onValueChange={(v) => setSelectedYear(parseInt(v))}>
                <SelectTrigger className="w-24">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[2024, 2025, 2026].map(year => (
                    <SelectItem key={year} value={year.toString()}>
                      {year}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* شريط البحث والتصدير */}
          <div className="flex flex-col md:flex-row gap-4 mt-4">
            <div className="relative flex-1">
              <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="بحث بالاسم أو رقم الموظف..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pr-10"
              />
            </div>
            <Select value={sortBy} onValueChange={(v: 'name' | 'hours' | 'points') => setSortBy(v)}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="ترتيب حسب" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="name">الاسم</SelectItem>
                <SelectItem value="hours">ساعات العمل</SelectItem>
                <SelectItem value="points">النقاط</SelectItem>
              </SelectContent>
            </Select>
            <div className="flex gap-2">
              <Button onClick={exportToCSV} variant="outline">
                <Download className="h-4 w-4 ml-2" />
                CSV
              </Button>
              <Button onClick={exportToExcel} variant="outline">
                <FileSpreadsheet className="h-4 w-4 ml-2" />
                Excel
              </Button>
              <Button onClick={printReport} variant="outline">
                <Printer className="h-4 w-4 ml-2" />
                طباعة
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {filteredAndSortedData.length > 0 ? (
            <div className="rounded-md border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12">#</TableHead>
                    <TableHead>الموظف</TableHead>
                    <TableHead>رقم الموظف</TableHead>
                    <TableHead className="text-center">ساعات عادية</TableHead>
                    <TableHead className="text-center">ساعات إضافية</TableHead>
                    <TableHead className="text-center">غياب</TableHead>
                    <TableHead className="text-center">إجازة</TableHead>
                    <TableHead className="text-center">تأخير</TableHead>
                    <TableHead className="text-center">النقاط</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredAndSortedData.map((data, index) => (
                    <TableRow key={data.user_id} className={data.late_days > 3 || data.total_absence_days > 2 ? 'bg-orange-50' : ''}>
                      <TableCell className="font-medium">{index + 1}</TableCell>
                      <TableCell className="font-medium">{data.user_name}</TableCell>
                      <TableCell>{data.employee_id || '-'}</TableCell>
                      <TableCell className="text-center">{data.total_regular_hours.toFixed(1)}</TableCell>
                      <TableCell className="text-center">
                        {data.total_overtime_hours > 0 ? (
                          <Badge variant="outline" className="text-blue-600">
                            +{data.total_overtime_hours.toFixed(1)}
                          </Badge>
                        ) : '0'}
                      </TableCell>
                      <TableCell className="text-center">
                        {data.total_absence_days > 0 ? (
                          <Badge variant="destructive">{data.total_absence_days}</Badge>
                        ) : '0'}
                      </TableCell>
                      <TableCell className="text-center">{data.total_paid_leave_days}</TableCell>
                      <TableCell className="text-center">
                        {data.late_days > 0 ? (
                          <Badge variant="outline" className="text-orange-600">{data.late_days}</Badge>
                        ) : '0'}
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant="secondary">{data.total_points}</Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                  {/* صف المجاميع */}
                  <TableRow className="bg-gray-100 font-bold">
                    <TableCell colSpan={3}>الإجمالي</TableCell>
                    <TableCell className="text-center">{totals.regularHours.toFixed(1)}</TableCell>
                    <TableCell className="text-center">{totals.overtimeHours.toFixed(1)}</TableCell>
                    <TableCell className="text-center">{totals.absenceDays}</TableCell>
                    <TableCell className="text-center">{totals.leaveDays}</TableCell>
                    <TableCell className="text-center">{totals.lateDays}</TableCell>
                    <TableCell className="text-center">{totals.points}</TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <FileSpreadsheet className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>لا توجد بيانات للشهر المحدد</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
