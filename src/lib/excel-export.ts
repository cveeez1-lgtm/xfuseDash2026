import * as XLSX from 'xlsx';

// Export data to Excel
export function exportToExcel(data: any[], filename: string, sheetName: string = 'Sheet1') {
  // Create a new workbook
  const wb = XLSX.utils.book_new();

  // Convert data to worksheet
  const ws = XLSX.utils.json_to_sheet(data);

  // Add worksheet to workbook
  XLSX.utils.book_append_sheet(wb, ws, sheetName);

  // Generate Excel file and trigger download
  XLSX.writeFile(wb, `${filename}.xlsx`);
}

// Export data to CSV
export function exportToCSV(data: any[], filename: string) {
  // Create worksheet
  const ws = XLSX.utils.json_to_sheet(data);

  // Convert to CSV
  const csv = XLSX.utils.sheet_to_csv(ws);

  // Create blob and download
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);

  link.setAttribute('href', url);
  link.setAttribute('download', `${filename}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// Export multiple sheets to Excel
export function exportMultipleSheetsToExcel(
  sheets: { data: any[]; sheetName: string }[],
  filename: string
) {
  const wb = XLSX.utils.book_new();

  sheets.forEach(({ data, sheetName }) => {
    const ws = XLSX.utils.json_to_sheet(data);
    XLSX.utils.book_append_sheet(wb, ws, sheetName);
  });

  XLSX.writeFile(wb, `${filename}.xlsx`);
}

// Export clients to Excel
export function exportClientsToExcel(clients: any[]) {
  const data = clients.map((client) => ({
    'الاسم': client.name || '-',
    'الهاتف': client.phone || '-',
    'البريد الإلكتروني': client.basic_info?.email || '-',
    'اسم العمل': client.business_name || '-',
    'الحالة': client.status || '-',
    'حالة التحويل': client.transfer_status || '-',
    'تاريخ الإنشاء': new Date(client.created_at).toLocaleDateString('ar-EG'),
  }));

  exportToExcel(data, `clients-${Date.now()}`, 'العملاء');
}

// Export transactions to Excel
export function exportTransactionsToExcel(transactions: any[]) {
  const data = transactions.map((t) => ({
    'النوع': t.type === 'income' ? 'إيراد' : 'مصروف',
    'المبلغ': t.amount,
    'الفئة': t.category || '-',
    'الوصف': t.description || '-',
    'الحساب': t.accounts?.name || '-',
    'رقم المرجع': t.reference_number || '-',
    'التاريخ': new Date(t.created_at).toLocaleDateString('ar-EG'),
  }));

  exportToExcel(data, `transactions-${Date.now()}`, 'المعاملات');
}

// Export attendance to Excel
export function exportAttendanceToExcel(attendance: any[]) {
  const data = attendance.map((a) => ({
    'الموظف': a.users?.name || '-',
    'التاريخ': new Date(a.date).toLocaleDateString('ar-EG'),
    'وقت الدخول': a.check_in_time || '-',
    'وقت الخروج': a.check_out_time || '-',
    'الحالة': a.status === 'present' ? 'حاضر' : a.status === 'absent' ? 'غائب' : 'متأخر',
    'ملاحظات': a.notes || '-',
  }));

  exportToExcel(data, `attendance-${Date.now()}`, 'الحضور');
}

// Export users to Excel
export function exportUsersToExcel(users: any[]) {
  const data = users.map((user) => ({
    'الاسم': user.name || '-',
    'البريد الإلكتروني': user.email || '-',
    'الدور': user.role || '-',
    'الحالة': user.is_active ? 'نشط' : 'معطل',
    'تاريخ الإنشاء': new Date(user.created_at).toLocaleDateString('ar-EG'),
  }));

  exportToExcel(data, `users-${Date.now()}`, 'المستخدمون');
}

// Export comprehensive report with multiple sheets
export function exportComprehensiveReport(data: {
  clients: any[];
  transactions: any[];
  attendance: any[];
  users: any[];
}) {
  const sheets = [
    {
      data: data.clients.map((c) => ({
        'الاسم': c.name || '-',
        'الهاتف': c.phone || '-',
        'العمل': c.business_name || '-',
        'الحالة': c.transfer_status || '-',
        'التاريخ': new Date(c.created_at).toLocaleDateString('ar-EG'),
      })),
      sheetName: 'العملاء',
    },
    {
      data: data.transactions.map((t) => ({
        'النوع': t.type === 'income' ? 'إيراد' : 'مصروف',
        'المبلغ': t.amount,
        'الفئة': t.category || '-',
        'التاريخ': new Date(t.created_at).toLocaleDateString('ar-EG'),
      })),
      sheetName: 'المعاملات',
    },
    {
      data: data.attendance.map((a) => ({
        'الموظف': a.users?.name || '-',
        'التاريخ': new Date(a.date).toLocaleDateString('ar-EG'),
        'الدخول': a.check_in_time || '-',
        'الخروج': a.check_out_time || '-',
        'الحالة': a.status || '-',
      })),
      sheetName: 'الحضور',
    },
    {
      data: data.users.map((u) => ({
        'الاسم': u.name || '-',
        'البريد': u.email || '-',
        'الدور': u.role || '-',
        'الحالة': u.is_active ? 'نشط' : 'معطل',
      })),
      sheetName: 'المستخدمون',
    },
  ];

  exportMultipleSheetsToExcel(sheets, `comprehensive-report-${Date.now()}`);
}
