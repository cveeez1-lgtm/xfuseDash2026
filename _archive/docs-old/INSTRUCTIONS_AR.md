-- Migration: Create creative_ideas table
-- Created: 2025-01-13
-- Purpose: Move creative ideas from JSONB field to dedicated table for better performance and querying

-- ========================================
-- CREATE CREATIVE IDEAS TABLE
-- ========================================

CREATE TABLE creative_ideas (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

  -- Client reference
  client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,

  -- 1. التخطيط والمعلومات الأساسية
  date DATE NOT NULL,
  title TEXT NOT NULL,
  platform TEXT NOT NULL,
  content_type TEXT NOT NULL,
  post_goal TEXT NOT NULL,
  content_pillar TEXT NOT NULL,
  language TEXT NOT NULL,
  campaign TEXT,
  target_audience TEXT,

  -- 2. تفاصيل الكرييتيف والنسخ
  caption TEXT,
  cta TEXT,
  hashtags TEXT,
  design_notes TEXT,
  reference_url TEXT,
  has_logo BOOLEAN DEFAULT false,
  has_brand_guide BOOLEAN DEFAULT false,
  has_raw_images BOOLEAN DEFAULT false,
  has_product_library BOOLEAN DEFAULT false,

  -- 3. المواصفات الفنية
  aspect_ratio TEXT,
  video_duration TEXT,
  export_settings TEXT,
  has_subtitles BOOLEAN DEFAULT false,

  -- 4. سير العمل والتسليمات
  writer_id UUID REFERENCES users(id),
  designer_id UUID REFERENCES users(id),
  approval_status TEXT DEFAULT 'draft' CHECK (approval_status IN ('draft', 'pending', 'approved', 'rejected')),

  -- 5. النشر والترويج
  publish_method TEXT,
  scheduling_tool TEXT,
  post_url TEXT,
  has_boost BOOLEAN DEFAULT false,
  utm_parameters TEXT,

  -- 6. قياس الأداء
  reach TEXT,
  impressions TEXT,
  likes TEXT,
  comments TEXT,
  shares TEXT,
  saves TEXT,
  ctr TEXT,
  cpc TEXT,
  cpl TEXT,
  roas TEXT,
  performance_notes TEXT,

  -- Audit fields
  created_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID NOT NULL REFERENCES users(id),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  updated_by UUID NOT NULL REFERENCES users(id)
);

-- ========================================
-- CREATE INDEXES
-- ========================================

CREATE INDEX idx_creative_ideas_client_id ON creative_ideas(client_id);
CREATE INDEX idx_creative_ideas_date ON creative_ideas(date);
CREATE INDEX idx_creative_ideas_platform ON creative_ideas(platform);
CREATE INDEX idx_creative_ideas_approval_status ON creative_ideas(approval_status);
CREATE INDEX idx_creative_ideas_writer_id ON creative_ideas(writer_id);
CREATE INDEX idx_creative_ideas_designer_id ON creative_ideas(designer_id);
CREATE INDEX idx_creative_ideas_created_at ON creative_ideas(created_at DESC);

-- ========================================
-- CREATE TRIGGERS
-- ========================================

CREATE TRIGGER update_creative_ideas_updated_at BEFORE UPDATE ON creative_ideas
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ========================================
-- COMMENTS
-- ========================================

COMMENT ON TABLE creative_ideas IS 'جدول الأفكار الإبداعية - يحتوي على جميع معلومات الأفكار الإبداعية للعملاء';
COMMENT ON COLUMN creative_ideas.client_id IS 'معرف العميل - Foreign Key إلى جدول clients';
COMMENT ON COLUMN creative_ideas.approval_status IS 'حالة الموافقة - draft, pending, approved, rejected';
COMMENT ON COLUMN creative_ideas.platform IS 'المنصة - facebook, instagram, twitter, linkedin, tiktok, snapchat, youtube';
COMMENT ON COLUMN creative_ideas.content_type IS 'نوع المحتوى - image, carousel, video, reel, story, article';

-- ========================================
-- SUCCESS MESSAGE
-- ========================================

DO $$
BEGIN
  RAISE NOTICE '✅ Creative Ideas table created successfully!';
  RAISE NOTICE '📊 Ready to migrate data from clients.content_calendar JSONB field';
END $$;
# تعليمات تطبيق تحديث الأفكار الإبداعية 📋

## المشكلة التي تم حلها ❌

كانت الأفكار الإبداعية محفوظة داخل حقل JSONB في جدول العملاء، مما يسبب:
- صعوبة البحث والفلترة
- أداء بطيء مع زيادة البيانات
- صعوبة عمل التقارير
- عدم وجود علاقات صحيحة مع الجداول الأخرى

## الحل الجديد ✅

تم إنشاء جدول منفصل للأفكار الإبداعية مع:
- 45+ حقل منظم ومرتب
- فهارس (Indexes) لتحسين الأداء
- سياسات أمان (RLS Policies)
- علاقات صحيحة مع جداول المستخدمين والعملاء

---

## كيفية التطبيق (خطوة بخطوة) 🚀

### الخطوة 1: افتح Supabase

1. افتح هذا الرابط في متصفحك:
   https://app.supabase.com/project/jpnilzwszqiubxhvqtjt/sql

2. سجل دخول إذا لم تكن مسجلاً

### الخطوة 2: طبّق Migration الأول (إنشاء الجدول)

1. افتح الملف: `supabase/migrations/012_creative_ideas_table.sql`

2. انسخ **كل** محتوى الملف (Ctrl+A ثم Ctrl+C)

3. الصق في محرر SQL في Supabase (Ctrl+V)

4. اضغط على زر **Run** أو اضغط (Ctrl+Enter)

5. انتظر حتى تظهر رسالة نجاح: ✅ Creative Ideas table created successfully!

### الخطوة 3: طبّق Migration الثاني (سياسات الأمان)

1. افتح الملف: `supabase/migrations/013_creative_ideas_rls.sql`

2. انسخ **كل** المحتوى

3. الصق في محرر SQL

4. اضغط **Run**

5. تأكد من ظهور رسالة النجاح

### الخطوة 4: طبّق Migration الثالث (نقل البيانات)

**مهم جداً:** هذا سينقل جميع أفكارك الموجودة إلى الجدول الجديد

1. افتح الملف: `supabase/migrations/014_migrate_existing_data.sql`

2. انسخ **كل** المحتوى

3. الصق في محرر SQL

4. اضغط **Run**

5. ستظهر رسالة توضح عدد الأفكار التي تم نقلها

### الخطوة 5: تحقق من النجاح

في محرر SQL، اكتب هذا الاستعلام واضغط Run:

```sql
SELECT COUNT(*) as total_ideas FROM creative_ideas;
```

يجب أن ترى عدد الأفكار التي تم نقلها.

---

## الاختبار النهائي 🧪

1. **افتح التطبيق:** اذهب إلى صفحة Creative Content Calendar

2. **أضف فكرة جديدة:**
   - اضغط على أي تاريخ في التقويم
   - املأ التفاصيل
   - اضغط "إضافة الفكرة"
   - تأكد من ظهورها في التقويم

3. **عدّل فكرة موجودة:**
   - اضغط على فكرة في التقويم
   - غيّر بعض التفاصيل
   - احفظ التغييرات
   - تأكد من حفظها

4. **احذف فكرة:**
   - اضغط على زر الحذف (🗑️)
   - وافق على الحذف
   - تأكد من اختفائها

5. **جرّب الفلتر:**
   - اختر عميل معين من القائمة المنسدلة
   - تأكد من عرض أفكاره فقط

---

## ماذا لو حدثت مشكلة؟ 🆘

### المشكلة: لا تظهر الأفكار في التقويم

**الحل:**
```sql
-- تحقق من وجود البيانات
SELECT * FROM creative_ideas LIMIT 10;

-- إذا كانت فارغة، طبّق Migration 014 مرة أخرى
```

### المشكلة: خطأ عند إضافة فكرة جديدة

**الحل:**
1. افتح Console في المتصفح (F12)
2. اذهب إلى تبويب Network
3. أضف فكرة وانظر للأخطاء
4. تحقق من RLS Policies

### المشكلة: "Permission denied"

**الحل:**
```sql
-- تحقق من RLS Policies
SELECT * FROM pg_policies WHERE tablename = 'creative_ideas';

-- إذا لم تكن موجودة، طبّق Migration 013 مرة أخرى
```

---

## ملاحظات مهمة ⚠️

1. ✅ **لا تحذف** حقل `content_calendar` من جدول clients إلا بعد التأكد من نجاح كل شيء

2. ✅ **احتفظ بنسخة احتياطية** قبل أي تعديلات

3. ✅ **البيانات القديمة آمنة** - النظام الجديد لا يحذف البيانات القديمة

4. ✅ **التوافق** - الكود يعمل مع البيانات القديمة والجديدة معاً حتى تتم الترقية

---

## الخطوة الاختيارية: مسح البيانات القديمة 🗑️

**⚠️ تحذير: قم بهذا فقط بعد التأكد 100% من نجاح كل شيء!**

### قبل المسح، تحقق:

```sql
-- 1. عدد الأفكار في الجدول الجديد
SELECT COUNT(*) as new_table FROM creative_ideas;

-- 2. عدد العملاء الذين لديهم أفكار في النظام القديم
SELECT COUNT(*) as old_system
FROM clients
WHERE content_calendar IS NOT NULL
AND jsonb_array_length(content_calendar) > 0;

-- 3. إذا كانت الأرقام متطابقة، يمكنك المسح بأمان
```

### للمسح النهائي:

```sql
-- امسح content_calendar من جميع العملاء
UPDATE clients
SET content_calendar = '[]'::jsonb
WHERE content_calendar IS NOT NULL;

-- أضف تعليق توضيحي
COMMENT ON COLUMN clients.content_calendar IS
'DEPRECATED - Data migrated to creative_ideas table on 2025-01-13';
```

---

## استعلامات مفيدة 💡

### عرض آخر 10 أفكار تم إضافتها

```sql
SELECT
  ci.title,
  ci.date,
  ci.platform,
  c.name as client_name,
  u.name as created_by_name
FROM creative_ideas ci
JOIN clients c ON ci.client_id = c.id
JOIN users u ON ci.created_by = u.id
ORDER BY ci.created_at DESC
LIMIT 10;
```

### إحصائيات شهرية

```sql
SELECT
  TO_CHAR(date, 'YYYY-MM') as month,
  COUNT(*) as total_ideas,
  COUNT(DISTINCT client_id) as unique_clients,
  COUNT(*) FILTER (WHERE approval_status = 'approved') as approved,
  COUNT(*) FILTER (WHERE approval_status = 'draft') as drafts
FROM creative_ideas
GROUP BY TO_CHAR(date, 'YYYY-MM')
ORDER BY month DESC;
```

### أكثر المنصات استخداماً

```sql
SELECT
  platform,
  COUNT(*) as total_posts,
  ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER (), 2) as percentage
FROM creative_ideas
GROUP BY platform
ORDER BY total_posts DESC;
```

---

## هيكل الجدول الجديد 📊

الجدول `creative_ideas` يحتوي على 6 أقسام رئيسية:

### 1. التخطيط والمعلومات الأساسية
- التاريخ، العنوان، المنصة، نوع المحتوى
- هدف البوست، ركيزة المحتوى، اللغة
- الحملة، الجمهور المستهدف

### 2. تفاصيل الكرييتيف والنسخ
- النص/الكابشن، CTA، الهاشتاجات
- ملاحظات التصميم، روابط المراجع
- الأصول المتاحة (لوجو، دليل هوية، صور، مكتبة منتجات)

### 3. المواصفات الفنية
- المقاس/النسبة، مدة الفيديو
- إعدادات التصدير، الترجمة

### 4. سير العمل والتسليمات
- المسؤول عن الكتابة
- المسؤول عن التصميم
- حالة الموافقة

### 5. النشر والترويج
- طريقة النشر، أداة الجدولة
- رابط المنشور، Boost/Ads
- UTM Parameters

### 6. قياس الأداء
- Reach, Impressions, Likes, Comments, Shares, Saves
- CTR, CPC, CPL, ROAS
- ملاحظات الأداء

---

## تم بنجاح! 🎉

بعد إكمال جميع الخطوات، ستحصل على:
- ✅ نظام أفضل وأسرع للأفكار الإبداعية
- ✅ إمكانية عمل تقارير متقدمة
- ✅ أداء محسّن في البحث والفلترة
- ✅ بيانات منظمة ومرتبة

---

للمساعدة أو الأسئلة، راجع:
- `CREATIVE_IDEAS_MIGRATION.md` - التفاصيل الكاملة
- `README_CREATIVE_IDEAS.md` - الخطوات السريعة
