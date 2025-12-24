'use client';

import { Client } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  User,
  Building2,
  Globe,
  Target,
  Users,
  Palette,
  TrendingUp,
  Settings,
  Mail,
} from 'lucide-react';

interface ImportantClientDataSectionProps {
  client: Client;
}

export function ImportantClientDataSection({ client }: ImportantClientDataSectionProps) {
  const data = client.important_data;

  if (!data || Object.keys(data).length === 0) {
    return null;
  }

  const getDisplayValue = (value: any): string => {
    if (value === undefined || value === null || value === '') return 'غير محدد';
    if (typeof value === 'boolean') return value ? 'نعم' : 'لا';
    return value.toString();
  };

  const getLabelForField = (field: string): string => {
    const labels: Record<string, string> = {
      // 1️⃣ بيانات أساسية
      client_type_category: 'نوع العميل',
      brand_name: 'اسم العلامة التجارية',
      contact_position: 'المسمى الوظيفي',
      email: 'البريد الإلكتروني',
      preferred_channel: 'قناة التواصل المفضلة',
      preferred_language: 'لغة التواصل المفضلة',
      how_heard: 'كيف سمعت عن XFUSE؟',

      // 2️⃣ بيانات النشاط
      country: 'الدولة',
      city: 'المدينة',
      business_model: 'نموذج العمل',
      project_stage: 'مرحلة المشروع',
      business_description: 'وصف النشاط',
      top_products: 'أهم المنتجات/الخدمات',
      average_price: 'متوسط السعر',

      // 3️⃣ الأهداف
      marketing_goal: 'الهدف التسويقي',
      success_metric: 'مؤشر النجاح',
      expected_timeline: 'المدة الزمنية المتوقعة',
      marketing_challenge: 'التحدي التسويقي',

      // 4️⃣ الجمهور
      customer_types: 'نوع العملاء',
      age_range: 'الفئة العمرية',
      gender: 'النوع',
      geographic_target: 'المنطقة الجغرافية',
      income_level: 'شريحة الدخل',
      buyer_persona: 'العميل المثالي',

      // 5️⃣ الوجود الرقمي
      has_website: 'لديه موقع؟',
      website_url: 'رابط الموقع',
      has_ecommerce: 'لديه متجر إلكتروني؟',
      social_accounts: 'حسابات السوشيال',
      social_links: 'روابط الحسابات',
      monthly_ad_budget: 'الإنفاق الإعلاني الشهري',
      previous_agency: 'تعامل مع شركة تسويق؟',
      previous_agency_feedback: 'ملاحظات على التجربة السابقة',

      // 6️⃣ الهوية البصرية
      has_logo: 'لديه لوجو؟',
      has_brand_guide: 'لديه دليل هوية؟',
      brand_tone: 'أسلوب البراند',
      brand_examples: 'أمثلة براندات يعجبه',

      // 7️⃣ المنافسين
      top_competitors: 'أهم المنافسين',
      competitor_links: 'روابط المنافسين',
      usp: 'نقاط التميز',
      price_comparison: 'مستوى الأسعار',

      // 8️⃣ تفاصيل تشغيلية
      branch_address: 'العنوان',
      working_hours: 'مواعيد العمل',
      has_delivery: 'يوفر توصيل؟',
      delivery_areas: 'مناطق التوصيل',
      peak_seasons: 'مواسم الذروة',

      // 9️⃣ التقرير
      report_delivery_method: 'طريقة استلام التقرير',
      best_contact_time: 'أنسب وقت للتواصل',
      data_consent: 'الموافقة على استخدام البيانات',
      additional_notes: 'ملاحظات إضافية',
    };

    return labels[field] || field;
  };

  const getValueDisplayName = (field: string, value: string): string => {
    const valueLabels: Record<string, Record<string, string>> = {
      client_type_category: {
        owner: 'صاحب مشروع / فريلانس شخصي',
        small_company: 'شركة صغيرة/متوسطة',
        large_company: 'شركة كبيرة',
        nonprofit: 'مؤسسة غير ربحية',
        other: 'أخرى',
      },
      preferred_channel: {
        whatsapp: 'واتساب',
        phone: 'مكالمة هاتف',
        email: 'بريد إلكتروني',
        telegram: 'تليجرام',
        other: 'أخرى',
      },
      preferred_language: {
        arabic: 'عربي',
        english: 'إنجليزي',
        both: 'الاثنين معًا',
      },
      how_heard: {
        referral: 'صديق/ترشيح',
        facebook: 'فيسبوك',
        instagram: 'إنستجرام',
        tiktok: 'تيك توك',
        google: 'جوجل',
        previous_client: 'عميل سابق',
        other: 'أخرى',
      },
      business_model: {
        b2c: 'B2C (بيع للمستهلك)',
        b2b: 'B2B (بيع للشركات)',
        both: 'الاثنين',
        other: 'أخرى',
      },
      project_stage: {
        idea: 'في مرحلة الفكرة/الإطلاق',
        new: 'بدأ من أقل من سنة',
        growing: 'في مرحلة نمو',
        stable: 'مشروع مستقر (أكثر من 3 سنوات)',
      },
      marketing_goal: {
        online_sales: 'زيادة المبيعات أونلاين',
        store_orders: 'زيادة الطلبات داخل المحل',
        leads: 'زيادة عدد العملاء المحتملين',
        awareness: 'زيادة الوعي بالعلامة التجارية',
        launch: 'إطلاق منتج/خدمة جديدة',
        bookings: 'زيادة الحجوزات/المواعيد',
        community: 'بناء مجتمع حول البراند',
        other: 'أخرى',
      },
      success_metric: {
        sales_count: 'عدد المبيعات',
        leads_count: 'عدد العملاء المحتملين',
        roi: 'العائد على الإعلانات (ROI)',
        website_visits: 'زيارات الموقع',
        engagement: 'التفاعل على السوشيال',
        followers: 'عدد المتابعين المؤهلين',
      },
      expected_timeline: {
        '1-3': 'خلال 1–3 شهور',
        '3-6': '3–6 شهور',
        '6+': 'أكثر من 6 شهور',
        unsure: 'لست متأكدًا',
      },
      gender: {
        male: 'ذكور',
        female: 'إناث',
        both: 'الاثنين',
      },
      income_level: {
        economic: 'اقتصادية',
        medium: 'متوسطة',
        above_medium: 'فوق المتوسطة',
        high: 'عالية',
      },
      has_website: {
        yes: 'نعم',
        no: 'لا',
        in_progress: 'تحت التطوير',
      },
      has_ecommerce: {
        own_website: 'نعم على موقعي',
        external: 'نعم على منصة خارجية',
        no: 'لا',
      },
      monthly_ad_budget: {
        none: 'لا يوجد حاليًا',
        '<5k': 'أقل من 5,000 جنيه',
        '5-15k': '5,000–15,000',
        '15-30k': '15,000–30,000',
        '>30k': 'أكثر من 30,000',
        unsure: 'لست متأكدًا',
      },
      previous_agency: {
        currently: 'نعم حاليًا',
        previously: 'نعم سابقًا',
        no: 'لا',
      },
      has_logo: {
        yes: 'نعم',
        no: 'لا',
        multiple: 'أكثر من نسخة',
      },
      has_brand_guide: {
        yes: 'نعم',
        no: 'لا',
        partial: 'جزئي',
      },
      price_comparison: {
        below: 'أقل من السوق',
        equal: 'مساوي للسوق تقريبًا',
        above: 'أعلى من السوق',
        varied: 'باقات متنوعة حسب الخدمة',
      },
      has_delivery: {
        yes: 'نعم',
        no: 'لا',
        third_party: 'مع طرف ثالث',
      },
      report_delivery_method: {
        whatsapp_pdf: 'رسالة PDF على واتساب',
        email: 'رسالة على البريد الإلكتروني',
        zoom: 'مكالمة Zoom / Google Meet',
        phone: 'اتصال هاتفي',
      },
      best_contact_time: {
        morning: 'صباحًا',
        afternoon: 'بعد الظهر',
        evening: 'مساءً',
        anytime: 'أي وقت مناسب',
      },
    };

    return valueLabels[field]?.[value] || value;
  };

  interface Section {
    title: string;
    icon: any;
    fields: string[];
  }

  const sections: Section[] = [
    {
      title: 'بيانات أساسية عن العميل',
      icon: User,
      fields: [
        'client_type_category',
        'brand_name',
        'contact_position',
        'email',
        'preferred_channel',
        'preferred_language',
        'how_heard',
      ],
    },
    {
      title: 'بيانات النشاط التجاري',
      icon: Building2,
      fields: [
        'country',
        'city',
        'business_model',
        'project_stage',
        'business_description',
        'top_products',
        'average_price',
      ],
    },
    {
      title: 'الأهداف التسويقية الرئيسية',
      icon: Target,
      fields: ['marketing_goal', 'success_metric', 'expected_timeline', 'marketing_challenge'],
    },
    {
      title: 'الجمهور المستهدف',
      icon: Users,
      fields: [
        'customer_types',
        'age_range',
        'gender',
        'geographic_target',
        'income_level',
        'buyer_persona',
      ],
    },
    {
      title: 'الوجود الرقمي الحالي',
      icon: Globe,
      fields: [
        'has_website',
        'website_url',
        'has_ecommerce',
        'social_accounts',
        'social_links',
        'monthly_ad_budget',
        'previous_agency',
        'previous_agency_feedback',
      ],
    },
    {
      title: 'الهوية البصرية والمحتوى',
      icon: Palette,
      fields: ['has_logo', 'has_brand_guide', 'brand_tone', 'brand_examples'],
    },
    {
      title: 'المنافسين وتميّز المشروع',
      icon: TrendingUp,
      fields: ['top_competitors', 'competitor_links', 'usp', 'price_comparison'],
    },
    {
      title: 'تفاصيل تشغيلية',
      icon: Settings,
      fields: [
        'branch_address',
        'working_hours',
        'has_delivery',
        'delivery_areas',
        'peak_seasons',
      ],
    },
    {
      title: 'استلام تقرير البحث المجاني',
      icon: Mail,
      fields: [
        'report_delivery_method',
        'best_contact_time',
        'data_consent',
        'additional_notes',
      ],
    },
  ];

  const hasAnyData = (fields: string[]) => {
    return fields.some(
      (field) =>
        data[field as keyof typeof data] !== undefined &&
        data[field as keyof typeof data] !== null &&
        data[field as keyof typeof data] !== ''
    );
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Building2 className="h-5 w-5 text-primary" />
          <CardTitle>بيانات العميل التفصيلية</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {sections.map((section, sectionIndex) => {
          if (!hasAnyData(section.fields)) return null;

          const Icon = section.icon;

          return (
            <div key={sectionIndex} className="space-y-4">
              <div className="flex items-center gap-2">
                <Icon className="h-4 w-4 text-muted-foreground" />
                <h3 className="font-semibold text-base">{section.title}</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {section.fields.map((field) => {
                  const value = data[field as keyof typeof data];
                  if (value === undefined || value === null || value === '') return null;

                  const displayValue = getValueDisplayName(field, getDisplayValue(value));
                  const isLongText = displayValue.length > 100;

                  return (
                    <div
                      key={field}
                      className={`space-y-1 ${isLongText ? 'md:col-span-2' : ''}`}
                    >
                      <p className="text-sm text-muted-foreground">{getLabelForField(field)}</p>
                      {field === 'website_url' && typeof value === 'string' ? (
                        <a
                          href={value}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm font-medium text-primary hover:underline break-all"
                        >
                          {value}
                        </a>
                      ) : isLongText ? (
                        <p className="text-sm font-medium whitespace-pre-wrap">{displayValue}</p>
                      ) : (
                        <p className="text-sm font-medium">{displayValue}</p>
                      )}
                    </div>
                  );
                })}
              </div>

              {sectionIndex < sections.length - 1 && hasAnyData(section.fields) && (
                <Separator className="mt-4" />
              )}
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
