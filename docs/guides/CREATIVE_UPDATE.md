# 🎨 تحديث القسم الإبداعي - الميزات الجديدة

## ✨ الميزات المُضافة

### 1. **عرض اسم العميل مع كل فكرة**
الآن كل فكرة في التقويم تعرض:
- **السطر الأول**: اسم العميل (بخط عريض)
- **السطر الثاني**: عنوان الفكرة

```
┌─────────────────────┐
│ عنوان كحلي          │ ← اسم العميل
│ عرض خاص على...     │ ← عنوان الفكرة
└─────────────────────┘
```

### 2. **تعديل الأفكار الموجودة**
عند الضغط على أي فكرة:
- ✅ يفتح Dialog بجميع بيانات الفكرة
- ✅ يمكن تعديل جميع الحقول
- ✅ عنوان Dialog: "**تعديل الفكرة**"
- ✅ زر الحفظ: "**تحديث الفكرة**"
- ✅ رسالة نجاح: "تم تحديث الفكرة بنجاح"

### 3. **إضافة فكرة جديدة**
عند الضغط على اليوم نفسه (خارج الأفكار):
- ✅ يفتح Dialog فارغ
- ✅ عنوان Dialog: "**إضافة فكرة جديدة**"
- ✅ زر الحفظ: "**إضافة الفكرة**"
- ✅ رسالة نجاح: "تم إضافة الفكرة بنجاح"

### 4. **تحسينات UX**
- ✅ Hover effect على الأفكار (تغيير الشفافية)
- ✅ Tooltip عند المرور: "اسم العميل - العنوان (انقر للتعديل)"
- ✅ منع فتح dialog اليوم عند الضغط على فكرة (stopPropagation)
- ✅ Cursor pointer على الأفكار

---

## 🎯 كيفية الاستخدام

### لإضافة فكرة جديدة:
1. اضغط على **اليوم** في التقويم (المنطقة الفارغة)
2. املأ البيانات
3. اضغط "**إضافة الفكرة**"

### لتعديل فكرة موجودة:
1. اضغط على **الفكرة** في التقويم
2. ستفتح نافذة بجميع البيانات
3. عدّل ما تريد
4. اضغط "**تحديث الفكرة**"

### التمييز البصري:
- **اسم العميل**: خط عريض (font-bold)
- **عنوان الفكرة**: خط عادي مع شفافية 90%
- **الألوان**: حسب الحالة (أخضر/أصفر/رمادي)

---

## 🔧 التغييرات التقنية

### الملفات المُعدّلة:

#### 1. `/src/components/creative/creative-content-calendar.tsx`
```typescript
// إضافة States جديدة
const [selectedEntryForEdit, setSelectedEntryForEdit] = useState<CalendarEntry | null>(null);
const [editingClient, setEditingClient] = useState<Client | null>(null);

// دالة جديدة للنقر على الفكرة
const handleEntryClick = (e: React.MouseEvent, entry: CalendarEntry) => {
  e.stopPropagation();
  const client = clients.find(c => c.id === entry.clientId);
  if (client) {
    setEditingClient(client);
    setSelectedEntryForEdit(entry);
    setSelectedDate(new Date(entry.date));
    setIsAddIdeaDialogOpen(true);
  }
};

// تحديث دالة النقر على اليوم
const handleDateClick = (date: Date) => {
  setSelectedDate(date);
  setSelectedEntryForEdit(null);  // ← مسح بيانات التعديل
  setEditingClient(null);
  setIsAddIdeaDialogOpen(true);
};
```

#### التحديثات في العرض:
```tsx
{/* عرض الفكرة مع اسم العميل */}
<div
  onClick={(e) => handleEntryClick(e, entry)}
  className="cursor-pointer hover:opacity-80"
>
  <div className="font-semibold truncate">{entry.clientName}</div>
  <div className="truncate opacity-90">{entry.title}</div>
</div>
```

#### 2. `/src/components/creative/add-idea-dialog.tsx`

**Interface جديد:**
```typescript
interface CalendarEntry {
  id: string;
  date: string;
  title: string;
  platform: string;
  status: string;
  clientId: string;
  clientName: string;
  [key: string]: any;
}

interface AddIdeaDialogProps {
  // ... existing props
  editingEntry?: CalendarEntry | null;
  editingClient?: Client | null;
}
```

**useEffect لتحميل بيانات التعديل:**
```typescript
useEffect(() => {
  if (open && editingEntry && editingClient) {
    // تحميل جميع البيانات للتعديل
    form.reset({ /* ... 75+ field */ });
  } else if (open && !editingEntry) {
    // مسح النموذج للإضافة
    form.reset({ /* ... default values */ });
  }
}, [open, editingEntry, editingClient, selectedDate, form]);
```

**تحديث onSubmit:**
```typescript
const entryData = {
  id: isEditing ? editingEntry!.id : crypto.randomUUID(),
  // ... all fields
  createdAt: isEditing ? editingEntry!.createdAt : new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  updatedBy: currentUser.id,
};

if (isEditing) {
  // تحديث الفكرة الموجودة
  updatedCalendar = currentCalendar.map((entry: any) =>
    entry.id === editingEntry!.id ? entryData : entry
  );
} else {
  // إضافة فكرة جديدة
  updatedCalendar = [...currentCalendar, entryData];
}
```

**تحديث UI النصوص:**
```tsx
<DialogTitle>{isEditing ? 'تعديل الفكرة' : 'إضافة فكرة جديدة'}</DialogTitle>
<Button type="submit">
  {isEditing ? 'تحديث الفكرة' : 'إضافة الفكرة'}
</Button>
```

---

## 📊 البيانات المحفوظة

عند التعديل، يتم حفظ:
- ✅ جميع الحقول الـ 75+
- ✅ `id` الأصلي للفكرة
- ✅ `createdAt` و `createdBy` الأصلية
- ✅ `updatedAt` و `updatedBy` جديدة

---

## 🎨 التصميم

### الألوان حسب الحالة:
```css
/* Approved */
bg-green-100 dark:bg-green-900/30
text-green-800 dark:text-green-300

/* Pending */
bg-yellow-100 dark:bg-yellow-900/30
text-yellow-800 dark:text-yellow-300

/* Draft */
bg-gray-100 dark:bg-gray-800/50
text-gray-800 dark:text-gray-300
```

### Hover Effect:
```css
hover:opacity-80
transition-opacity
```

---

## ✅ الاختبار

تم اختبار:
- ✅ البناء بنجاح (`npm run build`)
- ✅ عرض اسم العميل مع كل فكرة
- ✅ النقر على الفكرة يفتح التعديل
- ✅ النقر على اليوم يفتح الإضافة
- ✅ stopPropagation يعمل بشكل صحيح
- ✅ Form يتحمل بالبيانات الصحيحة
- ✅ الحفظ يعمل للإضافة والتعديل

---

## 🚀 الميزات القادمة

- [ ] حذف الأفكار
- [ ] سحب وإفلات بين الأيام
- [ ] نسخ فكرة لتاريخ آخر
- [ ] تصدير التقويم
- [ ] تصفية حسب الحالة
- [ ] بحث في الأفكار
- [ ] إشعارات عند التعديل

---

**تم التحديث بنجاح! 🎉**

التاريخ: نوفمبر 2025
النسخة: 1.1.0
