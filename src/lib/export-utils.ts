import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { format } from 'date-fns';
import type { TeamFollowUpReport, FollowUpReportFilters, EmployeePerformanceStats } from '@/lib/types/reports';

// ========================================
// Team Performance PDF Export
// ========================================

export async function generateTeamPerformancePDF(
  report: TeamFollowUpReport,
  filters: FollowUpReportFilters
) {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  let yPosition = 20;
  const pageWidth = doc.internal.pageSize.getWidth();

  // Title
  doc.setFontSize(20);
  doc.text('Team Performance Report', pageWidth / 2, yPosition, { align: 'center' });
  doc.text('تقرير أداء الفريق', pageWidth / 2, yPosition + 8, { align: 'center' });
  yPosition += 20;

  // Period
  doc.setFontSize(12);
  doc.text(`Period: ${report.period.label}`, 20, yPosition);
  doc.text(`From: ${report.period.startDate} To: ${report.period.endDate}`, 20, yPosition + 6);
  yPosition += 18;

  // Summary Stats
  doc.setFontSize(14);
  doc.text('Summary / الملخص', 20, yPosition);
  yPosition += 8;

  const summaryData = [
    ['Total Employees / الموظفين', report.summary.totalEmployees.toString()],
    ['Active Employees / النشطين', report.summary.activeEmployees.toString()],
    ['Average Performance / متوسط الأداء', `${report.summary.averagePerformanceScore.toFixed(1)}%`],
    ['Total Events / المواعيد', report.summary.totalFollowUpEvents.toString()],
    ['Completed / المكتملة', report.summary.completedEvents.toString()],
    ['Team Productivity / الإنتاجية', `${report.summary.teamProductivity.toFixed(1)}%`],
    ['Attendance Rate / نسبة الحضور', `${report.summary.teamAttendanceRate.toFixed(1)}%`],
  ];

  autoTable(doc, {
    startY: yPosition,
    head: [['Metric / المقياس', 'Value / القيمة']],
    body: summaryData,
    theme: 'striped',
    styles: { fontSize: 10, cellPadding: 3 },
    headStyles: { fillColor: [59, 130, 246] },
    columnStyles: { 0: { cellWidth: 80 }, 1: { cellWidth: 50 } },
  });

  yPosition = (doc as any).lastAutoTable.finalY + 15;

  // Top Performers
  if (report.topPerformers.length > 0) {
    doc.setFontSize(14);
    doc.text('Top Performers / أفضل الموظفين', 20, yPosition);
    yPosition += 8;

    const topPerformersData = report.topPerformers.map((emp: any, idx: number) => [
      (idx + 1).toString(),
      emp.userName,
      emp.userRole || emp.category,
      `${emp.performanceScore.toFixed(1)}%`,
      emp.attendance?.attendanceRate ? `${emp.attendance.attendanceRate.toFixed(1)}%` : 'N/A',
      emp.dailyReports?.submissionRate ? `${emp.dailyReports.submissionRate.toFixed(1)}%` : 'N/A',
    ]);

    autoTable(doc, {
      startY: yPosition,
      head: [['#', 'Name / الاسم', 'Role / الدور', 'Performance / الأداء', 'Attendance / الحضور', 'Reports / التقارير']],
      body: topPerformersData,
      theme: 'striped',
      styles: { fontSize: 9, cellPadding: 2 },
      headStyles: { fillColor: [34, 197, 94] },
    });

    yPosition = (doc as any).lastAutoTable.finalY + 15;
  }

  // Check if need new page
  if (yPosition > 180) {
    doc.addPage();
    yPosition = 20;
  }

  // All Employees Stats
  doc.setFontSize(14);
  doc.text('All Employees / جميع الموظفين', 20, yPosition);
  yPosition += 8;

  const employeesData = report.employees.map((emp: EmployeePerformanceStats) => [
    emp.userName,
    emp.userRole,
    `${emp.overall?.performanceScore?.toFixed(1) || 0}%`,
    `${emp.attendance.presentDays}/${emp.attendance.totalDays}`,
    `${emp.dailyReports.submittedReports}/${emp.dailyReports.totalReports}`,
    emp.followUps?.completedEvents?.toString() || '0',
  ]);

  autoTable(doc, {
    startY: yPosition,
    head: [['Name / الاسم', 'Role / الدور', 'Score / النتيجة', 'Days / الأيام', 'Reports / التقارير', 'Events / المواعيد']],
    body: employeesData,
    theme: 'grid',
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: [59, 130, 246] },
  });

  // Footer
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.text(
      `Page ${i} of ${pageCount} | Generated: ${format(new Date(), 'yyyy-MM-dd HH:mm')}`,
      pageWidth / 2,
      doc.internal.pageSize.getHeight() - 10,
      { align: 'center' }
    );
  }

  // Save
  const fileName = `team-performance-${format(new Date(), 'yyyy-MM-dd')}.pdf`;
  doc.save(fileName);
}

// ========================================
// Team Performance Excel Export
// ========================================

export async function generateTeamPerformanceExcel(
  report: TeamFollowUpReport,
  filters: FollowUpReportFilters
) {
  const wb = XLSX.utils.book_new();

  // Summary Sheet
  const summaryData = [
    ['تقرير أداء الفريق', ''],
    ['', ''],
    ['الفترة', report.period.label],
    ['من', report.period.startDate],
    ['إلى', report.period.endDate],
    ['', ''],
    ['الملخص', ''],
    ['إجمالي الموظفين', report.summary.totalEmployees],
    ['الموظفين النشطين', report.summary.activeEmployees],
    ['متوسط الأداء', `${report.summary.averagePerformanceScore.toFixed(1)}%`],
    ['إجمالي المواعيد', report.summary.totalFollowUpEvents],
    ['المواعيد المكتملة', report.summary.completedEvents],
    ['المواعيد المتأخرة', report.summary.overdueEvents],
    ['إنتاجية الفريق', `${report.summary.teamProductivity.toFixed(1)}%`],
    ['نسبة الحضور', `${report.summary.teamAttendanceRate.toFixed(1)}%`],
  ];

  const summarySheet = XLSX.utils.aoa_to_sheet(summaryData);
  XLSX.utils.book_append_sheet(wb, summarySheet, 'الملخص');

  // Employees Sheet
  const employeesHeaders = [
    'الاسم',
    'الدور',
    'نتيجة الأداء',
    'أيام الحضور',
    'أيام الغياب',
    'نسبة الحضور',
    'التقارير المرسلة',
    'التقارير المفقودة',
    'نسبة التسليم',
    'المواعيد المكتملة',
    'المواعيد المعلقة',
    'نسبة الإتمام',
  ];

  const employeesRows = report.employees.map((emp: EmployeePerformanceStats) => [
    emp.userName,
    emp.userRole,
    `${emp.overall?.performanceScore?.toFixed(1) || 0}%`,
    emp.attendance.presentDays,
    emp.attendance.absentDays,
    `${emp.attendance.attendanceRate.toFixed(1)}%`,
    emp.dailyReports.submittedReports,
    emp.dailyReports.missingReports,
    `${emp.dailyReports.submissionRate.toFixed(1)}%`,
    emp.followUps?.completedEvents || 0,
    emp.followUps?.scheduledEvents || 0,
    `${emp.followUps?.completionRate?.toFixed(1) || 0}%`,
  ]);

  const employeesData = [employeesHeaders, ...employeesRows];
  const employeesSheet = XLSX.utils.aoa_to_sheet(employeesData);
  XLSX.utils.book_append_sheet(wb, employeesSheet, 'الموظفين');

  // Top Performers Sheet
  if (report.topPerformers.length > 0) {
    const topHeaders = ['المركز', 'الاسم', 'الفئة', 'نتيجة الأداء'];
    const topRows = report.topPerformers.map((emp: any, idx: number) => [
      idx + 1,
      emp.userName,
      emp.category || emp.userRole,
      `${emp.performanceScore.toFixed(1)}%`,
    ]);

    const topData = [topHeaders, ...topRows];
    const topSheet = XLSX.utils.aoa_to_sheet(topData);
    XLSX.utils.book_append_sheet(wb, topSheet, 'أفضل الموظفين');
  }

  // Needs Improvement Sheet
  if (report.needsImprovement.length > 0) {
    const improvementHeaders = ['الاسم', 'المشكلة', 'الخطورة', 'التوصية'];
    const improvementRows = report.needsImprovement.map((emp: any) => [
      emp.userName,
      emp.issue,
      emp.severity,
      emp.recommendation,
    ]);

    const improvementData = [improvementHeaders, ...improvementRows];
    const improvementSheet = XLSX.utils.aoa_to_sheet(improvementData);
    XLSX.utils.book_append_sheet(wb, improvementSheet, 'يحتاج تحسين');
  }

  // Save
  const fileName = `team-performance-${format(new Date(), 'yyyy-MM-dd')}.xlsx`;
  XLSX.writeFile(wb, fileName);
}

// ========================================
// Invoice PDF Export
// ========================================

export async function generateInvoicePDF(invoice: any) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  let yPosition = 20;

  // Header
  doc.setFontSize(24);
  doc.setTextColor(59, 130, 246);
  doc.text('INVOICE', pageWidth / 2, yPosition, { align: 'center' });
  doc.text('فاتورة', pageWidth / 2, yPosition + 10, { align: 'center' });
  yPosition += 25;

  // Invoice Details
  doc.setFontSize(12);
  doc.setTextColor(0, 0, 0);
  
  doc.text(`Invoice #: ${invoice.invoice_number || 'N/A'}`, 20, yPosition);
  doc.text(`Date: ${format(new Date(invoice.invoice_date), 'yyyy-MM-dd')}`, pageWidth - 20, yPosition, { align: 'right' });
  yPosition += 8;

  doc.text(`Status: ${invoice.status}`, 20, yPosition);
  if (invoice.due_date) {
    doc.text(`Due Date: ${format(new Date(invoice.due_date), 'yyyy-MM-dd')}`, pageWidth - 20, yPosition, { align: 'right' });
  }
  yPosition += 15;

  // Client Info
  doc.setFontSize(14);
  doc.text('Bill To / فاتورة إلى:', 20, yPosition);
  yPosition += 8;
  
  doc.setFontSize(11);
  doc.text(invoice.client?.name || 'N/A', 20, yPosition);
  yPosition += 20;

  // Items Table
  if (invoice.items && invoice.items.length > 0) {
    const itemsData = invoice.items.map((item: any, idx: number) => [
      (idx + 1).toString(),
      item.description || '',
      item.quantity?.toString() || '1',
      `${(item.unit_price || 0).toLocaleString()} EGP`,
      `${(item.total_price || item.unit_price || 0).toLocaleString()} EGP`,
    ]);

    autoTable(doc, {
      startY: yPosition,
      head: [['#', 'Description / الوصف', 'Qty / الكمية', 'Price / السعر', 'Total / الإجمالي']],
      body: itemsData,
      theme: 'striped',
      styles: { fontSize: 10, cellPadding: 4 },
      headStyles: { fillColor: [59, 130, 246] },
    });

    yPosition = (doc as any).lastAutoTable.finalY + 10;
  }

  // Totals
  doc.setFontSize(12);
  const totalsX = pageWidth - 80;

  if (invoice.discount) {
    doc.text(`Discount / الخصم:`, totalsX, yPosition);
    doc.text(`${invoice.discount.toLocaleString()} EGP`, pageWidth - 20, yPosition, { align: 'right' });
    yPosition += 8;
  }

  if (invoice.tax) {
    doc.text(`Tax / الضريبة:`, totalsX, yPosition);
    doc.text(`${invoice.tax.toLocaleString()} EGP`, pageWidth - 20, yPosition, { align: 'right' });
    yPosition += 8;
  }

  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text(`Total / الإجمالي:`, totalsX, yPosition);
  doc.text(`${(invoice.total_amount || 0).toLocaleString()} EGP`, pageWidth - 20, yPosition, { align: 'right' });
  yPosition += 10;

  if (invoice.paid_amount > 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(12);
    doc.text(`Paid / المدفوع:`, totalsX, yPosition);
    doc.text(`${invoice.paid_amount.toLocaleString()} EGP`, pageWidth - 20, yPosition, { align: 'right' });
    yPosition += 8;

    const remaining = (invoice.total_amount || 0) - (invoice.paid_amount || 0);
    doc.setTextColor(remaining > 0 ? 220 : 0, remaining > 0 ? 38 : 128, remaining > 0 ? 38 : 0);
    doc.text(`Remaining / المتبقي:`, totalsX, yPosition);
    doc.text(`${remaining.toLocaleString()} EGP`, pageWidth - 20, yPosition, { align: 'right' });
  }

  // Footer
  doc.setTextColor(128, 128, 128);
  doc.setFontSize(9);
  doc.text(
    `Generated: ${format(new Date(), 'yyyy-MM-dd HH:mm')} | XFuse Marketing System`,
    pageWidth / 2,
    doc.internal.pageSize.getHeight() - 10,
    { align: 'center' }
  );

  // Save
  const fileName = `invoice-${invoice.invoice_number || invoice.id}-${format(new Date(), 'yyyy-MM-dd')}.pdf`;
  doc.save(fileName);
  
  return fileName;
}
