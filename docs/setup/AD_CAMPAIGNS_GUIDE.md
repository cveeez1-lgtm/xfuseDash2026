# دليل نظام إدارة الحملات الإعلانية - XFuse Dashboard

## نظرة عامة

تم بناء نظام إدارة الحملات الإعلانية المتكامل مع Facebook Ads API لتوفير رؤى شاملة وإدارة فعالة للحملات الإعلانية.

## المميزات الرئيسية

### 1. صفحة رؤى إعلانية (Ad Insights)
- **الموقع**: `/ad-insights`
- **الصلاحيات**: متاحة للمديرين (admin) والميديا بايرز (media_buyer) فقط
- **المميزات**:
  - عرض المقاييس الأساسية (الإنفاق، التكلفة لكل نتيجة، النتائج، نسبة النمو)
  - تتبع أداء الحملات النشطة
  - توصيات ذكية لتحسين الأداء
  - تحليل الصحة العامة للحملات

### 2. ربط حسابات فيسبوك الإعلانية
- مكون `ConnectFacebookDialog` لربط حسابات Facebook بسهولة
- OAuth 2.0 authentication آمن
- إمكانية ربط عدة حسابات إعلانية
- عرض معلومات الحساب (ID، العملة، المنطقة الزمنية)

### 3. قاعدة البيانات

تم إنشاء الجداول التالية:

#### `ad_accounts`
يخزن حسابات Facebook الإعلانية المتصلة:
- `fb_account_id`: معرف حساب Facebook الإعلاني
- `fb_account_name`: اسم الحساب
- `access_token`: رمز الوصول (مشفر)
- `status`: حالة الحساب (active, disconnected, expired)
- `currency`, `timezone`: إعدادات الحساب

#### `ad_campaigns`
يخزن الحملات الإعلانية من Facebook:
- `fb_campaign_id`: معرف الحملة
- `fb_campaign_name`: اسم الحملة
- `objective`: هدف الحملة
- `status`: حالة الحملة (ACTIVE, PAUSED, DELETED, ARCHIVED)
- `daily_budget`, `lifetime_budget`: الميزانيات
- `start_time`, `stop_time`: جدولة الحملة

#### `campaign_insights`
يخزن مقاييس الأداء:
- `spend`, `cpm`, `cpc`, `ctr`: مقاييس التكلفة
- `impressions`, `clicks`, `reach`, `frequency`: مقاييس الوصول
- `conversions`, `conversion_rate`: مقاييس التحويل
- `roas`: العائد على الإنفاق الإعلاني

#### `ad_creative_assets`
يخزن الأصول الإبداعية (صور، فيديوهات):
- `asset_type`: نوع الأصل (image, video, carousel)
- `asset_url`, `thumbnail_url`: روابط الملفات
- `headline`, `body_text`, `call_to_action`: محتوى الإعلان

#### `campaign_recommendations`
توصيات ذكية لتحسين الحملات:
- `type`: نوع التوصية (budget, targeting, creative, bidding, schedule)
- `severity`: درجة الأهمية (low, medium, high, critical)
- `suggested_action`: الإجراء المقترح
- `potential_impact`: التأثير المحتمل

## API Endpoints

### 1. OAuth Flow

#### `GET /api/facebook/oauth`
- يبدأ عملية OAuth مع Facebook
- يوجه المستخدم لصفحة تسجيل الدخول بـ Facebook

#### `GET /api/facebook/callback`
- يستقبل الكود من Facebook
- يبادله بـ access token
- يحفظ الحسابات الإعلانية في قاعدة البيانات

### 2. Data Fetching

#### `GET /api/facebook/campaigns`
- يجلب جميع الحملات من الحسابات المتصلة
- يحدث قاعدة البيانات بآخر البيانات

#### `GET /api/facebook/insights`
- يجلب مقاييس الأداء للحملات
- معامل `date_preset` اختياري (last_7d, last_30d, إلخ)
- يحفظ البيانات في `campaign_insights`

## الإعداد والتكوين

### 1. متغيرات البيئة المطلوبة

أضف المتغيرات التالية لملف `.env.local`:

```env
# Facebook Marketing API
NEXT_PUBLIC_FACEBOOK_APP_ID=your_facebook_app_id
FACEBOOK_APP_SECRET=your_facebook_app_secret
NEXT_PUBLIC_APP_URL=https://your-domain.com
```

### 2. إعداد Facebook App

1. اذهب إلى [Facebook Developers](https://developers.facebook.com/)
2. أنشئ تطبيق جديد أو استخدم موجود
3. أضف منتج "Marketing API"
4. في إعدادات OAuth:
   - أضف Callback URL: `https://your-domain.com/api/facebook/callback`
5. احصل على App ID و App Secret

### 3. الأذونات المطلوبة

يطلب التطبيق الأذونات التالية:
- `ads_read`: قراءة بيانات الإعلانات
- `ads_management`: إدارة الإعلانات
- `read_insights`: قراءة الإحصائيات
- `business_management`: إدارة الأعمال

### 4. تطبيق Migrations

قم بتطبيق migrations قاعدة البيانات:

```bash
# Migration 023: إنشاء جداول نظام الحملات
# Migration 024: إضافة RLS policies
```

استخدم Supabase Dashboard أو أي أداة migration للتطبيق.

## الاستخدام

### للمديرين والميديا بايرز:

1. **الوصول للصفحة**:
   - اذهب إلى قسم "التسويق" في السايد بار
   - اضغط على "رؤى إعلانية"

2. **ربط حساب Facebook**:
   - اضغط على "ربط حساب فيسبوك"
   - سجل الدخول بحساب Facebook
   - اختر الحسابات الإعلانية المراد ربطها
   - اضغط "إنهاء"

3. **عرض الرؤى**:
   - بعد الربط، ستظهر المقاييس تلقائياً
   - استخدم فلتر التاريخ لتحديد الفترة
   - استعرض الحملات النشطة والتوصيات

## Row-Level Security (RLS)

تم تطبيق سياسات أمان على مستوى الصفوف:

- **المديرين والميديا بايرز**: يمكنهم رؤية وإدارة جميع الحسابات والحملات
- **المستخدمون العاديون**: يمكنهم رؤية حساباتهم وحملاتهم فقط
- **الحذف**: المديرون فقط يمكنهم حذف الحسابات

## المكونات الرئيسية

### صفحات:
- `src/app/(app)/ad-insights/page.tsx` - صفحة رؤى إعلانية

### مكونات:
- `src/components/ad-campaigns/connect-fb-dialog.tsx` - مكون ربط Facebook

### API Routes:
- `src/app/api/facebook/oauth/route.ts` - OAuth initialization
- `src/app/api/facebook/callback/route.ts` - OAuth callback
- `src/app/api/facebook/campaigns/route.ts` - Campaigns fetching
- `src/app/api/facebook/insights/route.ts` - Insights fetching

## التطويرات المستقبلية المقترحة

1. **Webhooks**: إضافة webhooks لتحديث البيانات تلقائياً
2. **تقارير مخصصة**: إنشاء تقارير قابلة للتخصيص
3. **تنبيهات ذكية**: إشعارات عند تجاوز الميزانية أو انخفاض الأداء
4. **A/B Testing**: أدوات لإجراء اختبارات A/B
5. **إدارة Creative**: رفع وإدارة الأصول الإبداعية
6. **جدولة الحملات**: جدولة بدء وإيقاف الحملات
7. **تكامل مع منصات أخرى**: Google Ads, TikTok Ads, إلخ

## الدعم والمساعدة

للمساعدة أو الإبلاغ عن مشكلات:
- افحص logs في Console
- تحقق من صلاحيات Facebook App
- تأكد من صلاحية access tokens

## الإصدار

- **الإصدار**: 1.0.0
- **تاريخ الإنشاء**: 2025-01-17
- **آخر تحديث**: 2025-01-17

---

تم التطوير بواسطة XFuse Team 🚀
