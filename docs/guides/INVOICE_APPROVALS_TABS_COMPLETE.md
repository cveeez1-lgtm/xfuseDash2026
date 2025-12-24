# ✅ ميزة Tabs للموافقة على الفواتير - مكتملة!

## 📋 الملخص

تم تطبيق نظام Tabs في صفحة الموافقة على الفواتير بنجاح. الآن يمكن:
- عرض الفواتير المعلقة (تحتاج موافقة)
- عرض الفواتير الموافق عليها (مع تاريخ الموافقة ومن وافق)
- عرض الفواتير المرفوضة (مع سبب الرفض ومن رفض)

---

## 🎯 التعديلات المنفذة

### 1. Server Component (Page)

**الملف**: [`/src/app/(app)/financial-approvals/page.tsx`](src/app/(app)/financial-approvals/page.tsx)

**التعديلات**:

1. **جلب جميع الفواتير** بدلاً من المعلقة فقط:
```typescript
// قبل: جلب الفواتير المعلقة فقط
const { data: pendingInvoices } = await supabase
  .from('client_invoices')
  .eq('approval_status', 'pending_approval')

// بعد: جلب جميع الفواتير
const { data: allInvoices } = await supabase
  .from('client_invoices')
  .select('*')
  .order('created_at', { ascending: false });
```

2. **إضافة بيانات المدير الذي وافق/رفض**:
```typescript
// جلب بيانات من وافق
let approver = null;
if (invoice.approved_by) {
  const { data: approverData } = await supabase
    .from('users')
    .select('uid, full_name, email, role')
    .eq('uid', invoice.approved_by)
    .single();
  approver = approverData;
}

// جلب بيانات من رفض
let rejecter = null;
if (invoice.rejected_by) {
  const { data: rejecterData } = await supabase
    .from('users')
    .select('uid, full_name, email, role')
    .eq('uid', invoice.rejected_by)
    .single();
  rejecter = rejecterData;
}
```

3. **تمرير جميع الفواتير للـ Component**:
```typescript
return (
  <FinancialApprovalsPage
    currentUser={user}
    allInvoices={invoicesWithCreator || []}
    stats={approvalStats}
  />
);
```

---

### 2. Client Component (Financial Approvals Page)

**الملف**: [`/src/components/financial/financial-approvals-page.tsx`](src/components/financial/financial-approvals-page.tsx)

**التعديلات الرئيسية**:

#### أ. استيراد Tabs Component:
```typescript
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
```

#### ب. تحديث Interface:
```typescript
interface Invoice {
  // ... الحقول الموجودة
  approved_by?: string;
  approved_at?: string;
  rejected_by?: string;
  rejected_at?: string;
  rejection_reason?: string;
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

interface FinancialApprovalsPageProps {
  currentUser: User;
  allInvoices: Invoice[];  // بدلاً من pendingInvoices
  stats: { ... };
}
```

#### ج. إضافة State وFilter:
```typescript
const [allInvoices, setAllInvoices] = useState(initialAllInvoices);
const [activeTab, setActiveTab] = useState('pending');

// فلترة الفواتير حسب الحالة
const pendingInvoices = allInvoices.filter(
  inv => inv.approval_status === 'pending_approval'
);
const approvedInvoices = allInvoices.filter(
  inv => inv.approval_status === 'approved'
);
const rejectedInvoices = allInvoices.filter(
  inv => inv.approval_status === 'rejected'
);
```

#### د. تحديث دوال الموافقة والرفض:
```typescript
// عند الموافقة
setAllInvoices(prev => prev.map(inv =>
  inv.id === selectedInvoice.id
    ? {
        ...inv,
        approval_status: 'approved',
        approved_by: currentUser.uid,
        approved_at: new Date().toISOString()
      }
    : inv
));

// عند الرفض
setAllInvoices(prev => prev.map(inv =>
  inv.id === selectedInvoice.id
    ? {
        ...inv,
        approval_status: 'rejected',
        rejected_by: currentUser.uid,
        rejected_at: new Date().toISOString(),
        rejection_reason: rejectionReason
      }
    : inv
));
```

#### هـ. إضافة Tabs UI:
```tsx
<Tabs value={activeTab} onValueChange={setActiveTab}>
  <TabsList className="grid w-full grid-cols-3">
    <TabsTrigger value="pending">
      <Clock className="h-4 w-4" />
      معلقة ({pendingInvoices.length})
    </TabsTrigger>
    <TabsTrigger value="approved">
      <CheckCircle className="h-4 w-4" />
      موافق عليها ({approvedInvoices.length})
    </TabsTrigger>
    <TabsTrigger value="rejected">
      <XCircle className="h-4 w-4" />
      مرفوضة ({rejectedInvoices.length})
    </TabsTrigger>
  </TabsList>

  <TabsContent value="pending">
    {/* الفواتير المعلقة */}
  </TabsContent>

  <TabsContent value="approved">
    {/* الفواتير الموافق عليها */}
  </TabsContent>

  <TabsContent value="rejected">
    {/* الفواتير المرفوضة */}
  </TabsContent>
</Tabs>
```

---

## 🎨 مميزات كل Tab

### 1. Tab الفواتير المعلقة (Pending)

**المميزات**:
- ✅ عرض الفواتير التي تحتاج موافقة
- ✅ badge "عاجل" للفواتير القديمة (+3 أيام)
- ✅ عرض عدد الأيام منذ الإنشاء
- ✅ أزرار: التفاصيل، موافقة، رفض
- ✅ رسالة عند عدم وجود فواتير معلقة

**الألوان**:
- Border: Default
- Badge: Yellow/Amber للانتظار

---

### 2. Tab الفواتير الموافق عليها (Approved)

**المميزات**:
- ✅ عرض الفواتير الموافق عليها
- ✅ badge "موافق عليها" باللون الأخضر
- ✅ عرض تاريخ الموافقة
- ✅ عرض اسم المدير الذي وافق
- ✅ زر: التفاصيل فقط (لا يمكن الموافقة مرة أخرى)
- ✅ رسالة عند عدم وجود فواتير موافق عليها

**الألوان**:
- Border: Emerald (أخضر)
- Badge: Emerald
- Info text: Emerald

**مثال النص**:
```
✓ تمت الموافقة في: 19/11/2025 14:30 بواسطة: أحمد محمد
```

---

### 3. Tab الفواتير المرفوضة (Rejected)

**المميزات**:
- ✅ عرض الفواتير المرفوضة
- ✅ badge "مرفوضة" باللون الأحمر
- ✅ عرض تاريخ الرفض
- ✅ عرض اسم المدير الذي رفض
- ✅ **عرض سبب الرفض** في box مميز
- ✅ زر: التفاصيل فقط
- ✅ رسالة عند عدم وجود فواتير مرفوضة

**الألوان**:
- Border: Red
- Badge: Red (destructive)
- Info text: Red
- Rejection reason box: Red background

**مثال سبب الرفض**:
```
┌───────────────────────────────────────┐
│ سبب الرفض:                            │
│ البيانات غير كاملة والمبلغ غير صحيح  │
└───────────────────────────────────────┘
```

---

## 🔄 التفاعل والتحديث

### عند الموافقة على فاتورة:
1. ✅ تختفي من tab "معلقة"
2. ✅ تظهر في tab "موافق عليها"
3. ✅ يتم حفظ التاريخ واسم المدير
4. ✅ تحديث الـ Stats في الأعلى

### عند رفض فاتورة:
1. ✅ تختفي من tab "معلقة"
2. ✅ تظهر في tab "مرفوضة"
3. ✅ يتم حفظ التاريخ واسم المدير وسبب الرفض
4. ✅ تحديث الـ Stats في الأعلى

### Real-time Updates:
- ✅ يتم تحديث الـ state محلياً بدون reload
- ✅ عند router.refresh() يتم جلب البيانات المحدثة من Server

---

## 🎯 واجهة المستخدم

### Tabs Header:
```
┌────────────────────────────────────────────────────┐
│ [🕐 معلقة (3)]  [✓ موافق عليها (5)]  [✗ مرفوضة (2)] │
└────────────────────────────────────────────────────┘
```

### Tab المعلقة:
```
┌─────────────────────────────────────────┐
│ 📄 الفواتير المعلقة                    │
│ الفواتير التي تحتاج إلى مراجعتك       │
├─────────────────────────────────────────┤
│ ┌─────────────────────────────────────┐ │
│ │ INV-123456  [⚠ عاجل] [🕐 منذ 5 يوم]│ │
│ │ العميل: شركة ABC                    │ │
│ │ من: محمد علي                        │ │
│ │ 💰 $5,000                           │ │
│ │ [👁 التفاصيل] [✓ موافقة] [✗ رفض]   │ │
│ └─────────────────────────────────────┘ │
└─────────────────────────────────────────┘
```

### Tab الموافق عليها:
```
┌─────────────────────────────────────────┐
│ ✓ الفواتير الموافق عليها               │
│ الفواتير التي تمت الموافقة عليها       │
├─────────────────────────────────────────┤
│ ┌─────────────────────────────────────┐ │
│ │ INV-123456  [✓ موافق عليها]        │ │
│ │ العميل: شركة ABC                    │ │
│ │ من: محمد علي                        │ │
│ │ 💰 $5,000                           │ │
│ │ ✓ تمت الموافقة في: 19/11/2025      │ │
│ │   بواسطة: أحمد المدير               │ │
│ │ [👁 التفاصيل]                       │ │
│ └─────────────────────────────────────┘ │
└─────────────────────────────────────────┘
```

### Tab المرفوضة:
```
┌─────────────────────────────────────────┐
│ ✗ الفواتير المرفوضة                    │
│ الفواتير التي تم رفضها                 │
├─────────────────────────────────────────┤
│ ┌─────────────────────────────────────┐ │
│ │ INV-123456  [✗ مرفوضة]             │ │
│ │ العميل: شركة ABC                    │ │
│ │ من: محمد علي                        │ │
│ │ 💰 $5,000                           │ │
│ │ ✗ تم الرفض في: 19/11/2025          │ │
│ │   بواسطة: أحمد المدير               │ │
│ │ ┌─────────────────────────────────┐ │ │
│ │ │ سبب الرفض:                      │ │ │
│ │ │ البيانات غير كاملة والمبلغ غير │ │ │
│ │ │ صحيح                            │ │ │
│ │ └─────────────────────────────────┘ │ │
│ │ [👁 التفاصيل]                       │ │
│ └─────────────────────────────────────┘ │
└─────────────────────────────────────────┘
```

---

## ✅ الميزات المكتملة

- ✅ إضافة Tabs (معلقة، موافق عليها، مرفوضة)
- ✅ فلترة الفواتير حسب approval_status
- ✅ عرض تاريخ الموافقة/الرفض
- ✅ عرض اسم المدير الذي وافق/رفض
- ✅ عرض سبب الرفض في box مميز
- ✅ ألوان مميزة لكل حالة (أخضر/أحمر)
- ✅ Badges تعكس حالة الفاتورة
- ✅ تحديث State محلياً عند الموافقة/الرفض
- ✅ رسائل واضحة عند عدم وجود فواتير
- ✅ دعم Dark Mode
- ✅ Responsive Design

---

## 🎨 نظام الألوان

### Pending (معلقة):
- **Border**: Default
- **Badge**: Amber/Yellow
- **Urgent Badge**: Red (destructive) + animate-pulse

### Approved (موافق عليها):
- **Border**: `border-emerald-200 dark:border-emerald-800`
- **Badge**: `bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400`
- **Info Text**: `text-emerald-600 dark:text-emerald-400`

### Rejected (مرفوضة):
- **Border**: `border-red-200 dark:border-red-800`
- **Badge**: `variant="destructive"`
- **Info Text**: `text-red-600 dark:text-red-400`
- **Reason Box**: `bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800`

---

## 🔍 تفاصيل الـ State Management

### Initial State:
```typescript
const [allInvoices, setAllInvoices] = useState(initialAllInvoices);
const [activeTab, setActiveTab] = useState('pending');
```

### Filtering:
```typescript
const pendingInvoices = allInvoices.filter(
  inv => inv.approval_status === 'pending_approval'
);
const approvedInvoices = allInvoices.filter(
  inv => inv.approval_status === 'approved'
);
const rejectedInvoices = allInvoices.filter(
  inv => inv.approval_status === 'rejected'
);
```

### Update on Approve:
```typescript
setAllInvoices(prev => prev.map(inv =>
  inv.id === selectedInvoice.id
    ? {
        ...inv,
        approval_status: 'approved',
        approved_by: currentUser.uid,
        approved_at: new Date().toISOString()
      }
    : inv
));
```

### Update on Reject:
```typescript
setAllInvoices(prev => prev.map(inv =>
  inv.id === selectedInvoice.id
    ? {
        ...inv,
        approval_status: 'rejected',
        rejected_by: currentUser.uid,
        rejected_at: new Date().toISOString(),
        rejection_reason: rejectionReason
      }
    : inv
));
```

---

## 📊 Stats Cards

Stats Cards في أعلى الصفحة تعرض:
- **معلقة**: عدد الفواتير بانتظار الموافقة (Yellow/Amber)
- **موافق عليها**: عدد الفواتير الموافق عليها (Green/Emerald)
- **مرفوضة**: عدد الفواتير المرفوضة (Red)
- **إجمالي**: إجمالي عدد الفواتير (Indigo)

يتم تحديث الـ Stats تلقائياً عند الموافقة أو الرفض.

---

## 🚀 كيفية الاستخدام

### 1. المدير يفتح صفحة الموافقات:
```
/financial-approvals
```

### 2. يشاهد Statistics Cards:
- 3 فواتير معلقة
- 5 فواتير موافق عليها
- 2 فواتير مرفوضة

### 3. يتصفح Tabs:
- **Tab "معلقة"**: يشاهد الفواتير المعلقة ويوافق أو يرفض
- **Tab "موافق عليها"**: يشاهد الفواتير الموافق عليها مع التاريخ ومن وافق
- **Tab "مرفوضة"**: يشاهد الفواتير المرفوضة مع سبب الرفض

### 4. عند الموافقة على فاتورة:
- تختفي من tab "معلقة"
- تظهر في tab "موافق عليها"
- Stats يتحدث: معلقة (2)، موافق عليها (6)

### 5. عند رفض فاتورة:
- تختفي من tab "معلقة"
- تظهر في tab "مرفوضة" مع سبب الرفض
- Stats يتحدث: معلقة (1)، مرفوضة (3)

---

## 🎉 النتيجة النهائية

الآن النظام يدعم:
1. ✅ Tabs للتنقل بين الفواتير المعلقة/الموافق عليها/المرفوضة
2. ✅ عرض تاريخ واسم المدير الذي اتخذ القرار
3. ✅ عرض سبب الرفض في box مميز
4. ✅ ألوان مميزة لكل حالة
5. ✅ تحديث فوري عند الموافقة/الرفض
6. ✅ واجهة واضحة وسهلة الاستخدام

---

**🚀 جاهز للاستخدام!**
