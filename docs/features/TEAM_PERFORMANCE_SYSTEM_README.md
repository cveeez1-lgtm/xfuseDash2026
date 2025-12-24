# 📊 نظام تقارير أداء الفريق ومتابعة المواعيد
### Team Performance & Follow-up Tracking System

## 🎯 نظرة عامة

تم تطوير نظام شامل ومتقدم لمتابعة أداء الموظفين وتتبع مواعيد المتابعة مع العملاء. النظام مبني على أفضل الممارسات العالمية لعام 2025 ويوفر رؤى تحليلية عميقة لتحسين الأداء.

---

## ✨ المزايا الرئيسية

### 1. **تقارير أداء شاملة**
- 📈 متابعة أداء كل موظف بشكل فردي
- 📊 تحليل أداء الفريق الكامل
- 🎯 حساب نقاط الأداء (Performance Score من 100)
- 🏆 ترتيب تلقائي للموظفين حسب الأداء
- 📉 تحديد الموظفين الذين يحتاجون تحسين

### 2. **متابعة شاملة**
- ✅ **الحضور**: معدلات الحضور والانضباط
- 📝 **التقارير اليومية**: معدل تسليم التقارير
- 📅 **مواعيد المتابعة**: متابعة كل موعد ونتيجته
- 👥 **العملاء**: العملاء المسؤول عنهم كل موظف

### 3. **تحليلات متقدمة**
- 📊 رسوم بيانية تفاعلية (Charts)
- 🔄 مقارنات الفترات الزمنية
- 📈 اتجاهات الأداء (Trends)
- 💡 رؤى وتوصيات ذكية

### 4. **واجهة مستخدم احترافية**
- 🎨 تصميم حديث وجذاب
- 📱 متوافق مع الهواتف المحمولة
- 🌙 دعم الوضع الليلي (Dark Mode)
- ⚡ سريع وسلس

---

## 📁 بنية الملفات

### الملفات الجديدة المُضافة:

```
src/
├── lib/types/reports.ts                          # تحديث - أنواع جديدة
├── hooks/use-team-performance.ts                 # جديد - Hooks للبيانات
├── app/(app)/team-performance/page.tsx           # جديد - الصفحة الرئيسية
├── components/reports/                           # موجود - مكونات التقارير
└── lib/constants.ts                              # تحديث - إضافة الصفحة للـ Sidebar
```

---

## 🔑 الأنواع الجديدة (Types)

### 1. `EmployeePerformanceStats`
إحصائيات شاملة لأداء موظف واحد:

```typescript
interface EmployeePerformanceStats {
  userId: string;
  userName: string;
  userRole: string;
  employeeId?: string;

  attendance: {
    totalDays: number;
    presentDays: number;
    absentDays: number;
    lateDays: number;
    attendanceRate: number;          // نسبة مئوية
    punctualityRate: number;         // نسبة الانضباط
    averageCheckInTime: string;      // متوسط وقت الحضور
    totalWorkHours: number;
    averageWorkHoursPerDay: number;
  };

  dailyReports: {
    totalReports: number;
    submittedReports: number;
    missingReports: number;
    lateSubmissions: number;
    submissionRate: number;          // نسبة مئوية
    lastReportDate?: string;
  };

  followUps: {
    totalEvents: number;
    scheduledEvents: number;
    completedEvents: number;
    canceledEvents: number;
    overdueEvents: number;
    noShowEvents: number;
    completionRate: number;          // نسبة الإتمام
    conversionRate: number;          // نسبة التحويل إلى صفقات
    averageEventsPerWeek: number;
  };

  clients: {
    totalClients: number;
    activeClients: number;
    newClientsThisPeriod: number;
    convertedClients: number;
    conversionRate: number;
  };

  overall: {
    performanceScore: number;        // من 100
    productivity: number;            // نسبة مئوية
    efficiency: number;              // نسبة مئوية
    ranking?: number;                // الترتيب بين الفريق
  };
}
```

### 2. `TeamFollowUpReport`
تقرير شامل للفريق:

```typescript
interface TeamFollowUpReport {
  period: {
    startDate: string;
    endDate: string;
    label: string;
  };

  summary: {
    totalEmployees: number;
    activeEmployees: number;
    averagePerformanceScore: number;
    totalFollowUpEvents: number;
    completedEvents: number;
    overdueEvents: number;
    teamProductivity: number;
    teamAttendanceRate: number;
  };

  employees: EmployeePerformanceStats[];

  topPerformers: Array<{
    userId: string;
    userName: string;
    performanceScore: number;
    category: 'attendance' | 'follow_ups' | 'conversion' | 'overall';
  }>;

  needsImprovement: Array<{
    userId: string;
    userName: string;
    issue: string;
    severity: 'low' | 'medium' | 'high';
    recommendation: string;
  }>;

  followUpStats: {
    byStatus: Array<{
      status: FollowUpEventStatus;
      count: number;
      percentage: number;
    }>;
    byContactType: Array<{
      contactType: ContactType;
      count: number;
      percentage: number;
    }>;
    byOutcome: Array<{
      outcome: EventOutcome | null;
      count: number;
      percentage: number;
    }>;
    dailyTrend: Array<{
      date: string;
      scheduled: number;
      completed: number;
      canceled: number;
    }>;
  };

  comparisons: {
    previousPeriod: {
      eventsChange: number;
      completionRateChange: number;
      conversionRateChange: number;
      performanceChange: number;
    };
  };
}
```

---

## 🎣 Hooks المتاحة

### 1. `useEmployeePerformance(userId, filters)`
لجلب إحصائيات موظف واحد:

```typescript
const { stats, isLoading, error, refetch } = useEmployeePerformance(userId, {
  period: 'month',
  startDate: '2025-01-01',
  endDate: '2025-01-31',
});
```

### 2. `useTeamPerformance(filters)`
لجلب تقرير الفريق الشامل:

```typescript
const { report, isLoading, error, refetch } = useTeamPerformance({
  period: 'month',
  userIds: ['user1', 'user2'],  // اختياري
});
```

---

## 📊 حساب نقاط الأداء (Performance Score)

يتم حساب نقاط الأداء بناءً على الصيغة التالية:

```
Performance Score =
  (Attendance Rate × 25%) +
  (Reports Submission Rate × 25%) +
  (Follow-ups Completion Rate × 30%) +
  (Conversion Rate × 20%)
```

### مستويات الأداء:
- 🟢 **ممتاز** (80-100): أداء متميز
- 🟡 **جيد** (60-79): أداء جيد يحتاج بعض التحسين
- 🔴 **يحتاج تحسين** (<60): يحتاج متابعة ودعم

---

## 🎨 واجهة المستخدم

### التبويبات (Tabs):

1. **نظرة عامة** (Overview)
   - ملخص عام للفريق
   - توزيع مستويات الأداء
   - أفضل الموظفين أداءً
   - الموظفين الذين يحتاجون تحسين

2. **أداء الموظفين** (Employees)
   - قائمة تفصيلية بأداء كل موظف
   - إمكانية الفلترة حسب الموظف
   - عرض جميع المقاييس لكل موظف
   - Progress bars تفاعلية

3. **مواعيد المتابعة** (Follow-ups)
   - توزيع المواعيد حسب الحالة
   - توزيع حسب نوع التواصل
   - نتائج المواعيد

4. **رؤى وتحليلات** (Insights)
   - ملخص الأداء
   - تحذيرات
   - توصيات ذكية

---

## 🔐 الصلاحيات

الصفحة متاحة فقط لـ:
- ✅ `admin` (مدير النظام)
- ✅ `moderator` (المشرف)

---

## 🚀 كيفية الاستخدام

### 1. الوصول للصفحة:
- من الـ Sidebar: **التسويق** → **تقارير أداء الفريق**
- أو من صفحة التقارير الرئيسية: زر **تقارير أداء الفريق**
- الرابط المباشر: `/team-performance`

### 2. اختيار الفترة الزمنية:
استخدم الفلتر العلوي لاختيار:
- اليوم
- هذا الأسبوع
- هذا الشهر
- هذا الربع
- هذا العام
- فترة مخصصة

### 3. التصدير:
- PDF: تقرير بصيغة PDF
- Excel: جداول بيانات Excel

---

## 📈 المؤشرات المتتبعة (KPIs)

### للموظف الفردي:
1. **معدل الحضور** (Attendance Rate)
2. **معدل الانضباط** (Punctuality Rate)
3. **معدل تسليم التقارير** (Reports Submission Rate)
4. **معدل إتمام المواعيد** (Follow-ups Completion Rate)
5. **معدل التحويل** (Conversion Rate)
6. **الإنتاجية** (Productivity)
7. **الكفاءة** (Efficiency)
8. **نقاط الأداء** (Performance Score)

### للفريق:
1. **متوسط الأداء** (Average Performance)
2. **معدل الحضور الجماعي** (Team Attendance)
3. **إنتاجية الفريق** (Team Productivity)
4. **إجمالي المواعيد** (Total Events)
5. **المواعيد المكتملة** (Completed Events)
6. **المواعيد المتأخرة** (Overdue Events)

---

## 🎯 الميزات المتقدمة

### 1. **الترتيب التلقائي**
- يتم ترتيب الموظفين تلقائياً حسب نقاط الأداء
- كل موظف يحصل على رقم ترتيب (Ranking)

### 2. **التوصيات الذكية**
النظام يقدم توصيات تلقائية مثل:
- "تحسين الانتظام في الحضور والالتزام بمواعيد العمل"
- "الالتزام بتسليم التقارير اليومية في موعدها"
- "متابعة المواعيد وإتمامها بشكل أفضل"
- "تحسين مهارات التحويل والإقناع"

### 3. **التحذيرات**
- تحذير تلقائي عند وجود مواعيد متأخرة
- تحذير عند انخفاض الأداء
- تحذير عند زيادة التقارير المفقودة

### 4. **الرسوم البيانية التفاعلية**
- Pie Charts لتوزيع البيانات
- Bar Charts للمقارنات
- Progress Bars للنسب المئوية

---

## 🔄 التحديثات المستقبلية (TODO)

### قريباً:
- [ ] Real-time updates عبر Supabase Subscriptions
- [ ] إشعارات فورية عند تغير الأداء
- [ ] Trends Analysis (تحليل الاتجاهات)
- [ ] مقارنات الفترات الزمنية
- [ ] تقارير فردية تفصيلية لكل موظف
- [ ] تصدير متقدم للتقارير
- [ ] Dashboard للموظف الفردي
- [ ] Goals vs Achievements (الأهداف vs الإنجاز)

---

## 🎨 التصميم

### الألوان المستخدمة:
- 🟢 **أخضر** (#10b981): للأداء الممتاز والإيجابيات
- 🟡 **أصفر** (#f59e0b): للأداء الجيد والتحذيرات
- 🔴 **أحمر** (#ef4444): للأداء الضعيف والمشاكل
- 🔵 **أزرق** (#3b82f6): للمعلومات العامة
- 🟣 **بنفسجي** (#8b5cf6): للعناصر الثانوية

### Icons:
- 📊 BarChart3: للتقارير
- 👥 Users: للموظفين
- ✅ CheckCircle: للمكتمل
- ⏰ Clock: للمتأخر
- 🎯 Target: للأهداف
- 🏆 Award: للمتميزين
- ⚠️ AlertTriangle: للتحذيرات

---

## 📱 الاستجابة للشاشات

الصفحة متوافقة بالكامل مع:
- 💻 Desktop (شاشات كبيرة)
- 💻 Laptop (شاشات متوسطة)
- 📱 Tablet (أجهزة لوحية)
- 📱 Mobile (هواتف محمولة)

---

## 🔧 التكامل مع قاعدة البيانات

### الجداول المستخدمة:
1. `users` - بيانات الموظفين
2. `attendance` - سجلات الحضور
3. `daily_reports` - التقارير اليومية
4. `follow_up_events` - مواعيد المتابعة
5. `clients` - العملاء

### Functions المستخدمة:
- `get_follow_up_stats()` - إحصائيات المتابعة
- `get_overdue_events()` - المواعيد المتأخرة

---

## 💻 أمثلة الاستخدام

### مثال 1: عرض أداء موظف محدد
```typescript
const userId = 'user-123';
const { stats, isLoading } = useEmployeePerformance(userId, {
  period: 'month'
});

if (!isLoading && stats) {
  console.log('Performance Score:', stats.overall.performanceScore);
  console.log('Attendance Rate:', stats.attendance.attendanceRate);
}
```

### مثال 2: الحصول على أفضل 5 موظفين
```typescript
const { report } = useTeamPerformance({ period: 'month' });

if (report) {
  const topFive = report.topPerformers.slice(0, 5);
  topFive.forEach(performer => {
    console.log(performer.userName, performer.performanceScore);
  });
}
```

---

## 🐛 المشاكل المعروفة

لا توجد مشاكل معروفة حالياً.

---

## 📞 الدعم

للدعم والاستفسارات، تواصل مع فريق التطوير.

---

## 📄 الترخيص

هذا النظام جزء من XFuse Marketing Management System.

---

**تم التطوير بواسطة:** Claude Code
**التاريخ:** نوفمبر 2025
**الإصدار:** 1.0.0

---

## 🎉 استمتع بالنظام الجديد!

نتمنى أن يساعدك هذا النظام في تحسين أداء فريقك وزيادة الإنتاجية! 🚀
