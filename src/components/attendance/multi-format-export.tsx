'use client';

import { useState } from 'react';
import { Attendance, User } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useToast } from '@/hooks/use-toast';
import { 
  Download, 
  FileSpreadsheet, 
  FileJson, 
  FileText, 
  Printer,
  Settings,
  Check
} from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { ar } from 'date-fns/locale';
import * as XLSX from 'xlsx';

interface Props {
  data: Attendance[];
  users?: User[];
  filename?: string;
}

type ExportFormat = 'excel' | 'csv' | 'json' | 'print';

interface ExportColumn {
  key: string;
  label: string;
  selected: boolean;
}

const defaultColumns: ExportColumn[] = [
  { key: 'user_name', label: 'اسم الموظف', selected: true },
  { key: 'date', label: 'التاريخ', selected: true },
  { key: 'day_name', label: 'اليوم', selected: true },
  { key: 'check_in', label: 'وقت الحضور', selected: true },
  { key: 'check_out', label: 'وقت الانصراف', selected: true },
  { key: 'status', label: 'الحالة', selected: true },
  { key: 'work_location', label: 'موقع العمل', selected: true },
  { key: 'work_hours', label: 'ساعات العمل', selected: true },
  { key: 'late_minutes', label: 'دقائق التأخير', selected: false },
  { key: 'overtime_minutes', label: 'الوقت الإضافي', selected: false },
  { key: 'points', label: 'النقاط', selected: false },
  { key: 'notes', label: 'ملاحظات', selected: false },
];

const statusLabels: Record<string, string> = {
  present: 'حاضر',
  absent: 'غائب',
  leave: 'إجازة',
  late: 'متأخر',
  holiday: 'عطلة',
};

const locationLabels: Record<string, string> = {
  office: 'المكتب',
  remote: 'عن بُعد',
  client_site: 'موقع العميل',
};

export default function MultiFormatExport({ data, users = [], filename = 'attendance-report' }: Props) {
  const [showDialog, setShowDialog] = useState(false);
  const [selectedFormat, setSelectedFormat] = useState<ExportFormat>('excel');
  const [columns, setColumns] = useState<ExportColumn[]>(defaultColumns);
  const [isExporting, setIsExporting] = useState(false);
  const { toast } = useToast();

  const toggleColumn = (key: string) => {
    setColumns(cols => cols.map(c => 
      c.key === key ? { ...c, selected: !c.selected } : c
    ));
  };

  const selectAll = () => {
    setColumns(cols => cols.map(c => ({ ...c, selected: true })));
  };

  const deselectAll = () => {
    setColumns(cols => cols.map(c => ({ ...c, selected: false })));
  };

  // تحضير البيانات للتصدير
  const prepareData = () => {
    const selectedCols = columns.filter(c => c.selected);
    
    return data.map(record => {
      const user = users.find(u => u.id === record.user_id);
      const row: Record<string, any> = {};

      selectedCols.forEach(col => {
        switch (col.key) {
          case 'user_name':
            row[col.label] = user?.name || user?.email || 'غير معروف';
            break;
          case 'date':
            row[col.label] = format(parseISO(record.date), 'yyyy-MM-dd');
            break;
          case 'day_name':
            row[col.label] = format(parseISO(record.date), 'EEEE', { locale: ar });
            break;
          case 'check_in':
            row[col.label] = record.check_in 
              ? format(parseISO(record.check_in), 'hh:mm a', { locale: ar })
              : '-';
            break;
          case 'check_out':
            row[col.label] = record.check_out 
              ? format(parseISO(record.check_out), 'hh:mm a', { locale: ar })
              : '-';
            break;
          case 'status':
            row[col.label] = statusLabels[record.status] || record.status;
            break;
          case 'work_location':
            row[col.label] = locationLabels[record.work_location || 'office'] || record.work_location;
            break;
          case 'work_hours':
            row[col.label] = record.work_hours || '-';
            break;
          case 'late_minutes':
            row[col.label] = record.late_minutes || 0;
            break;
          case 'overtime_minutes':
            row[col.label] = record.overtime_minutes || 0;
            break;
          case 'points':
            row[col.label] = record.points || 0;
            break;
          case 'notes':
            row[col.label] = record.notes || '';
            break;
        }
      });

      return row;
    });
  };

  // تصدير Excel
  const exportExcel = () => {
    const exportData = prepareData();
    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'الحضور');
    
    // تنسيق العرض
    const colWidths = Object.keys(exportData[0] || {}).map(key => ({
      wch: Math.max(key.length * 2, 15)
    }));
    ws['!cols'] = colWidths;

    XLSX.writeFile(wb, `${filename}.xlsx`);
  };

  // تصدير CSV
  const exportCSV = () => {
    const exportData = prepareData();
    if (exportData.length === 0) {
      toast({ title: 'لا توجد بيانات', variant: 'destructive' });
      return;
    }

    const headers = Object.keys(exportData[0]);
    const csvContent = [
      // BOM for UTF-8
      '\ufeff',
      headers.join(','),
      ...exportData.map(row => 
        headers.map(h => {
          const value = row[h]?.toString() || '';
          // Escape quotes and wrap in quotes if contains comma
          return value.includes(',') || value.includes('"') 
            ? `"${value.replace(/"/g, '""')}"` 
            : value;
        }).join(',')
      )
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${filename}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // تصدير JSON
  const exportJSON = () => {
    const exportData = prepareData();
    const jsonContent = JSON.stringify(exportData, null, 2);
    
    const blob = new Blob([jsonContent], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${filename}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // طباعة
  const printData = () => {
    const exportData = prepareData();
    if (exportData.length === 0) {
      toast({ title: 'لا توجد بيانات', variant: 'destructive' });
      return;
    }

    const headers = Object.keys(exportData[0]);
    
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      toast({ title: 'فشل فتح نافذة الطباعة', variant: 'destructive' });
      return;
    }

    const htmlContent = `
      <!DOCTYPE html>
      <html dir="rtl" lang="ar">
      <head>
        <meta charset="UTF-8">
        <title>تقرير الحضور</title>
        <style>
          body { 
            font-family: 'Segoe UI', Tahoma, Arial, sans-serif; 
            padding: 20px; 
            direction: rtl;
          }
          h1 { 
            text-align: center; 
            color: #333;
            margin-bottom: 10px;
          }
          .date { 
            text-align: center; 
            color: #666; 
            margin-bottom: 20px;
          }
          table { 
            width: 100%; 
            border-collapse: collapse; 
            margin-top: 20px;
          }
          th, td { 
            border: 1px solid #ddd; 
            padding: 10px; 
            text-align: right;
          }
          th { 
            background-color: #f5f5f5; 
            font-weight: bold;
          }
          tr:nth-child(even) { 
            background-color: #fafafa;
          }
          .footer {
            margin-top: 30px;
            text-align: center;
            color: #999;
            font-size: 12px;
          }
          @media print {
            body { padding: 0; }
            .no-print { display: none; }
          }
        </style>
      </head>
      <body>
        <h1>تقرير الحضور والانصراف</h1>
        <p class="date">تاريخ التقرير: ${format(new Date(), 'EEEE، dd MMMM yyyy', { locale: ar })}</p>
        <table>
          <thead>
            <tr>
              ${headers.map(h => `<th>${h}</th>`).join('')}
            </tr>
          </thead>
          <tbody>
            ${exportData.map(row => `
              <tr>
                ${headers.map(h => `<td>${row[h]}</td>`).join('')}
              </tr>
            `).join('')}
          </tbody>
        </table>
        <p class="footer">عدد السجلات: ${exportData.length}</p>
        <script>window.print();</script>
      </body>
      </html>
    `;

    printWindow.document.write(htmlContent);
    printWindow.document.close();
  };

  // تنفيذ التصدير
  const handleExport = async () => {
    if (columns.filter(c => c.selected).length === 0) {
      toast({ title: 'اختر عموداً واحداً على الأقل', variant: 'destructive' });
      return;
    }

    setIsExporting(true);
    try {
      switch (selectedFormat) {
        case 'excel':
          exportExcel();
          break;
        case 'csv':
          exportCSV();
          break;
        case 'json':
          exportJSON();
          break;
        case 'print':
          printData();
          break;
      }

      toast({
        title: 'تم التصدير',
        description: `تم تصدير ${data.length} سجل بنجاح`,
      });
      setShowDialog(false);
    } catch (error) {
      toast({
        title: 'فشل التصدير',
        description: 'حدث خطأ أثناء التصدير',
        variant: 'destructive',
      });
    } finally {
      setIsExporting(false);
    }
  };

  // تصدير سريع
  const quickExport = (format: ExportFormat) => {
    setSelectedFormat(format);
    setColumns(defaultColumns);
    
    switch (format) {
      case 'excel':
        exportExcel();
        break;
      case 'csv':
        exportCSV();
        break;
      case 'json':
        exportJSON();
        break;
      case 'print':
        printData();
        break;
    }

    toast({
      title: 'تم التصدير',
      description: `تم تصدير ${data.length} سجل`,
    });
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" className="gap-2">
            <Download className="h-4 w-4" />
            <span className="hidden sm:inline">تصدير</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuLabel>تصدير سريع</DropdownMenuLabel>
          <DropdownMenuItem onClick={() => quickExport('excel')} className="gap-2">
            <FileSpreadsheet className="h-4 w-4 text-green-600" />
            Excel (.xlsx)
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => quickExport('csv')} className="gap-2">
            <FileText className="h-4 w-4 text-blue-600" />
            CSV
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => quickExport('json')} className="gap-2">
            <FileJson className="h-4 w-4 text-orange-600" />
            JSON
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => quickExport('print')} className="gap-2">
            <Printer className="h-4 w-4 text-gray-600" />
            طباعة
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => setShowDialog(true)} className="gap-2">
            <Settings className="h-4 w-4" />
            تصدير متقدم...
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Dialog التصدير المتقدم */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Download className="h-5 w-5" />
              تصدير متقدم
            </DialogTitle>
            <DialogDescription>
              اختر الصيغة والأعمدة المطلوبة للتصدير
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
            {/* اختيار الصيغة */}
            <div className="space-y-3">
              <Label>صيغة التصدير</Label>
              <RadioGroup 
                value={selectedFormat} 
                onValueChange={(v) => setSelectedFormat(v as ExportFormat)}
                className="grid grid-cols-2 gap-2"
              >
                <Label className="flex items-center gap-2 border rounded-lg p-3 cursor-pointer hover:bg-accent [&:has([data-state=checked])]:border-primary">
                  <RadioGroupItem value="excel" />
                  <FileSpreadsheet className="h-4 w-4 text-green-600" />
                  Excel
                </Label>
                <Label className="flex items-center gap-2 border rounded-lg p-3 cursor-pointer hover:bg-accent [&:has([data-state=checked])]:border-primary">
                  <RadioGroupItem value="csv" />
                  <FileText className="h-4 w-4 text-blue-600" />
                  CSV
                </Label>
                <Label className="flex items-center gap-2 border rounded-lg p-3 cursor-pointer hover:bg-accent [&:has([data-state=checked])]:border-primary">
                  <RadioGroupItem value="json" />
                  <FileJson className="h-4 w-4 text-orange-600" />
                  JSON
                </Label>
                <Label className="flex items-center gap-2 border rounded-lg p-3 cursor-pointer hover:bg-accent [&:has([data-state=checked])]:border-primary">
                  <RadioGroupItem value="print" />
                  <Printer className="h-4 w-4 text-gray-600" />
                  طباعة
                </Label>
              </RadioGroup>
            </div>

            {/* اختيار الأعمدة */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>الأعمدة</Label>
                <div className="flex gap-2 text-xs">
                  <Button variant="ghost" size="sm" onClick={selectAll}>تحديد الكل</Button>
                  <Button variant="ghost" size="sm" onClick={deselectAll}>إلغاء الكل</Button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 max-h-[200px] overflow-y-auto p-1">
                {columns.map(col => (
                  <Label 
                    key={col.key}
                    className="flex items-center gap-2 border rounded-lg p-2 cursor-pointer hover:bg-accent"
                  >
                    <Checkbox
                      checked={col.selected}
                      onCheckedChange={() => toggleColumn(col.key)}
                    />
                    <span className="text-sm">{col.label}</span>
                  </Label>
                ))}
              </div>
            </div>

            {/* معلومات */}
            <div className="bg-muted/50 rounded-lg p-3 text-sm text-muted-foreground">
              <p>سيتم تصدير {data.length} سجل</p>
              <p>الأعمدة المحددة: {columns.filter(c => c.selected).length} من {columns.length}</p>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDialog(false)}>
              إلغاء
            </Button>
            <Button onClick={handleExport} disabled={isExporting} className="gap-2">
              {isExporting ? (
                <>جاري التصدير...</>
              ) : (
                <>
                  <Check className="h-4 w-4" />
                  تصدير
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
