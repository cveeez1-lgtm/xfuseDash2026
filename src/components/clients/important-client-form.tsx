'use client';

import { UseFormReturn } from 'react-hook-form';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { UserBasic } from '@/lib/types';

interface ImportantClientFormProps {
  form: UseFormReturn<any>;
  moderators?: UserBasic[];
  followUpUsers?: UserBasic[];
}

export function ImportantClientForm({ form, moderators = [], followUpUsers = [] }: ImportantClientFormProps) {
  return (
    <ScrollArea className="h-[600px] pr-4">
      <div className="space-y-6">
        {/* 1️⃣ بيانات أساسية عن العميل */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold border-b pb-2">1️⃣ بيانات أساسية عن العميل</h3>

          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>اسم مسؤول التواصل *</FormLabel>
                <FormControl>
                  <Input placeholder="مثال: أحمد محمد" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="moderator_id"
            render={({ field }) => (
              <FormItem>
                <FormLabel>المودريتور المسؤول (اختياري)</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="اختر المودريتور المسؤول عن العميل" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {moderators.map((moderator) => (
                      <SelectItem key={moderator.id} value={moderator.id}>
                        {moderator.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="follow_up_owner_id"
            render={({ field }) => (
              <FormItem>
                <FormLabel>شخص المتابعة (اختياري)</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="اختر الشخص المسؤول عن المتابعة" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {followUpUsers.map((user) => (
                      <SelectItem key={user.id} value={user.id}>
                        {user.name} ({user.role})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="important_data.client_type_category"
            render={({ field }) => (
              <FormItem>
                <FormLabel>نوع العميل *</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="اختر نوع العميل" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="owner">صاحب مشروع / فريلانس شخصي</SelectItem>
                    <SelectItem value="small_company">شركة صغيرة/متوسطة</SelectItem>
                    <SelectItem value="large_company">شركة كبيرة</SelectItem>
                    <SelectItem value="nonprofit">مؤسسة غير ربحية</SelectItem>
                    <SelectItem value="other">أخرى</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="business_name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>اسم الشركة / المشروع *</FormLabel>
                <FormControl>
                  <Input placeholder="مثال: شركة الأمل" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="important_data.brand_name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>اسم العلامة التجارية (لو مختلف)</FormLabel>
                <FormControl>
                  <Input placeholder="اسم البراند" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="important_data.contact_position"
            render={({ field }) => (
              <FormItem>
                <FormLabel>المسمى الوظيفي لمسؤول التواصل</FormLabel>
                <FormControl>
                  <Input placeholder="مثال: مدير التسويق" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="phone"
            render={({ field }) => (
              <FormItem>
                <FormLabel>رقم الموبايل (واتساب) *</FormLabel>
                <FormControl>
                  <Input placeholder="01012345678" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="important_data.email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>بريد إلكتروني</FormLabel>
                <FormControl>
                  <Input type="email" placeholder="example@email.com" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="important_data.preferred_channel"
            render={({ field }) => (
              <FormItem>
                <FormLabel>قناة التواصل المفضلة</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="اختر القناة" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="whatsapp">واتساب</SelectItem>
                    <SelectItem value="phone">مكالمة هاتف</SelectItem>
                    <SelectItem value="email">بريد إلكتروني</SelectItem>
                    <SelectItem value="telegram">تليجرام</SelectItem>
                    <SelectItem value="other">أخرى</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="important_data.preferred_language"
            render={({ field }) => (
              <FormItem>
                <FormLabel>لغة التواصل المفضلة</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="اختر اللغة" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="arabic">عربي</SelectItem>
                    <SelectItem value="english">إنجليزي</SelectItem>
                    <SelectItem value="both">الاثنين معًا</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="important_data.how_heard"
            render={({ field }) => (
              <FormItem>
                <FormLabel>كيف سمعت عن XFUSE؟</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="اختر الإجابة" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="referral">صديق/ترشيح</SelectItem>
                    <SelectItem value="facebook">فيسبوك</SelectItem>
                    <SelectItem value="instagram">إنستجرام</SelectItem>
                    <SelectItem value="tiktok">تيك توك</SelectItem>
                    <SelectItem value="google">جوجل</SelectItem>
                    <SelectItem value="previous_client">عميل سابق</SelectItem>
                    <SelectItem value="other">أخرى</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {/* 2️⃣ بيانات النشاط التجاري */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold border-b pb-2">2️⃣ بيانات النشاط التجاري</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="important_data.country"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>الدولة</FormLabel>
                  <FormControl>
                    <Input placeholder="مصر" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="important_data.city"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>المدينة / المنطقة</FormLabel>
                  <FormControl>
                    <Input placeholder="القاهرة" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name="business_field"
            render={({ field }) => (
              <FormItem>
                <FormLabel>مجال / صناعة النشاط *</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="اختر المجال" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="restaurants">مطاعم وكافيهات</SelectItem>
                    <SelectItem value="fashion">ملابس وأزياء</SelectItem>
                    <SelectItem value="beauty">تجميل وصالونات</SelectItem>
                    <SelectItem value="medical">عيادات ومراكز طبية</SelectItem>
                    <SelectItem value="education">تعليم وكورسات</SelectItem>
                    <SelectItem value="real_estate">عقارات</SelectItem>
                    <SelectItem value="food_products">منتجات غذائية</SelectItem>
                    <SelectItem value="professional">خدمات مهنية (محاماة/محاسبة/استشارات)</SelectItem>
                    <SelectItem value="ecommerce">تجارة إلكترونية عامة</SelectItem>
                    <SelectItem value="other">أخرى</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="important_data.business_model"
            render={({ field }) => (
              <FormItem>
                <FormLabel>نموذج العمل</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="اختر النموذج" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="b2c">B2C (بيع للمستهلك)</SelectItem>
                    <SelectItem value="b2b">B2B (بيع للشركات)</SelectItem>
                    <SelectItem value="both">الاثنين</SelectItem>
                    <SelectItem value="other">أخرى</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="important_data.project_stage"
            render={({ field }) => (
              <FormItem>
                <FormLabel>مرحلة المشروع الحالية</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="اختر المرحلة" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="idea">في مرحلة الفكرة/الإطلاق</SelectItem>
                    <SelectItem value="new">بدأ من أقل من سنة</SelectItem>
                    <SelectItem value="growing">في مرحلة نمو</SelectItem>
                    <SelectItem value="stable">مشروع مستقر (أكثر من 3 سنوات)</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="important_data.business_description"
            render={({ field }) => (
              <FormItem>
                <FormLabel>وصف مختصر للنشاط</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="اكتب وصف مختصر للنشاط التجاري..."
                    rows={3}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="important_data.top_products"
            render={({ field }) => (
              <FormItem>
                <FormLabel>أهم 3 منتجات أو خدمات رئيسية</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="1. المنتج الأول&#10;2. المنتج الثاني&#10;3. المنتج الثالث"
                    rows={3}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="important_data.average_price"
            render={({ field }) => (
              <FormItem>
                <FormLabel>متوسط سعر المنتج/الخدمة الأساسي</FormLabel>
                <FormControl>
                  <Input placeholder="مثال: 500 جنيه" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {/* 3️⃣ الأهداف التسويقية الرئيسية */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold border-b pb-2">3️⃣ الأهداف التسويقية الرئيسية</h3>

          <FormField
            control={form.control}
            name="important_data.marketing_goal"
            render={({ field }) => (
              <FormItem>
                <FormLabel>الهدف الرئيسي من التسويق الآن</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="اختر الهدف" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="online_sales">زيادة المبيعات أونلاين</SelectItem>
                    <SelectItem value="store_orders">زيادة الطلبات داخل المحل</SelectItem>
                    <SelectItem value="leads">زيادة عدد العملاء المحتملين (Leads)</SelectItem>
                    <SelectItem value="awareness">زيادة الوعي بالعلامة التجارية</SelectItem>
                    <SelectItem value="launch">إطلاق منتج/خدمة جديدة</SelectItem>
                    <SelectItem value="bookings">زيادة الحجوزات/المواعيد</SelectItem>
                    <SelectItem value="community">بناء مجتمع حول البراند</SelectItem>
                    <SelectItem value="other">أخرى</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="important_data.success_metric"
            render={({ field }) => (
              <FormItem>
                <FormLabel>أهم مؤشر لقياس النجاح</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="اختر المؤشر" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="sales_count">عدد المبيعات</SelectItem>
                    <SelectItem value="leads_count">عدد العملاء المحتملين</SelectItem>
                    <SelectItem value="roi">العائد على الإعلانات (ROI)</SelectItem>
                    <SelectItem value="website_visits">زيارات الموقع</SelectItem>
                    <SelectItem value="engagement">التفاعل على السوشيال</SelectItem>
                    <SelectItem value="followers">عدد المتابعين المؤهلين</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="important_data.expected_timeline"
            render={({ field }) => (
              <FormItem>
                <FormLabel>المدة الزمنية المتوقعة لرؤية نتائج واضحة</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="اختر المدة" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="1-3">خلال 1–3 شهور</SelectItem>
                    <SelectItem value="3-6">3–6 شهور</SelectItem>
                    <SelectItem value="6+">أكثر من 6 شهور</SelectItem>
                    <SelectItem value="unsure">لست متأكدًا</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="important_data.marketing_challenge"
            render={({ field }) => (
              <FormItem>
                <FormLabel>أكبر تحدٍّ تسويقي تواجهه حاليًا</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="اكتب التحدي الرئيسي..."
                    rows={3}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {/* 4️⃣ الجمهور المستهدف */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold border-b pb-2">4️⃣ الجمهور المستهدف</h3>

          <FormField
            control={form.control}
            name="important_data.customer_types"
            render={({ field }) => (
              <FormItem>
                <FormLabel>نوع العملاء الأساسيين</FormLabel>
                <FormControl>
                  <Input placeholder="أفراد، شركات صغيرة، إلخ..." {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="important_data.age_range"
            render={({ field }) => (
              <FormItem>
                <FormLabel>الفئة العمرية الأساسية</FormLabel>
                <FormControl>
                  <Input placeholder="مثال: 25-34" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="important_data.gender"
            render={({ field }) => (
              <FormItem>
                <FormLabel>النوع</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="اختر النوع" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="male">ذكور</SelectItem>
                    <SelectItem value="female">إناث</SelectItem>
                    <SelectItem value="both">الاثنين</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="important_data.geographic_target"
            render={({ field }) => (
              <FormItem>
                <FormLabel>المنطقة الجغرافية المستهدفة</FormLabel>
                <FormControl>
                  <Input placeholder="مثال: القاهرة الكبرى" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="important_data.income_level"
            render={({ field }) => (
              <FormItem>
                <FormLabel>شريحة الدخل التقريبية</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="اختر الشريحة" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="economic">اقتصادية</SelectItem>
                    <SelectItem value="medium">متوسطة</SelectItem>
                    <SelectItem value="above_medium">فوق المتوسطة</SelectItem>
                    <SelectItem value="high">عالية</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="important_data.buyer_persona"
            render={({ field }) => (
              <FormItem>
                <FormLabel>وصف العميل المثالي (Buyer Persona)</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="اكتب وصف تفصيلي للعميل المثالي..."
                    rows={3}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {/* 5️⃣ الوجود الرقمي الحالي */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold border-b pb-2">5️⃣ الوجود الرقمي الحالي</h3>

          <FormField
            control={form.control}
            name="important_data.has_website"
            render={({ field }) => (
              <FormItem>
                <FormLabel>هل لديك موقع إلكتروني؟</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="اختر الإجابة" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="yes">نعم</SelectItem>
                    <SelectItem value="no">لا</SelectItem>
                    <SelectItem value="in_progress">تحت التطوير</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="important_data.website_url"
            render={({ field }) => (
              <FormItem>
                <FormLabel>رابط الموقع (إن وجد)</FormLabel>
                <FormControl>
                  <Input type="url" placeholder="https://example.com" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="important_data.has_ecommerce"
            render={({ field }) => (
              <FormItem>
                <FormLabel>هل لديك متجر إلكتروني للبيع أونلاين؟</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="اختر الإجابة" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="own_website">نعم على موقعي</SelectItem>
                    <SelectItem value="external">نعم على منصة خارجية</SelectItem>
                    <SelectItem value="no">لا</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="important_data.social_accounts"
            render={({ field }) => (
              <FormItem>
                <FormLabel>حسابات السوشيال الحالية</FormLabel>
                <FormControl>
                  <Input placeholder="فيسبوك، إنستجرام، تيك توك، إلخ..." {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="important_data.social_links"
            render={({ field }) => (
              <FormItem>
                <FormLabel>روابط أهم الحسابات</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="ضع روابط الحسابات، كل رابط في سطر..."
                    rows={3}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="important_data.monthly_ad_budget"
            render={({ field }) => (
              <FormItem>
                <FormLabel>متوسط الإنفاق الإعلاني شهريًا</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="اختر المدى" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="none">لا يوجد حاليًا</SelectItem>
                    <SelectItem value="<5k">أقل من 5,000 جنيه</SelectItem>
                    <SelectItem value="5-15k">5,000–15,000</SelectItem>
                    <SelectItem value="15-30k">15,000–30,000</SelectItem>
                    <SelectItem value=">30k">أكثر من 30,000</SelectItem>
                    <SelectItem value="unsure">لست متأكدًا</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="important_data.previous_agency"
            render={({ field }) => (
              <FormItem>
                <FormLabel>هل تتعامل حاليًا أو تعاملت سابقًا مع شركة تسويق؟</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="اختر الإجابة" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="currently">نعم حاليًا</SelectItem>
                    <SelectItem value="previously">نعم سابقًا</SelectItem>
                    <SelectItem value="no">لا</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="important_data.previous_agency_feedback"
            render={({ field }) => (
              <FormItem>
                <FormLabel>ما أكثر شيء لم يعجبك في التجربة السابقة؟</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="اكتب ملاحظاتك..."
                    rows={3}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {/* 6️⃣ الهوية البصرية والمحتوى */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold border-b pb-2">6️⃣ الهوية البصرية والمحتوى</h3>

          <FormField
            control={form.control}
            name="important_data.has_logo"
            render={({ field }) => (
              <FormItem>
                <FormLabel>هل لديك لوجو جاهز؟</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="اختر الإجابة" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="yes">نعم</SelectItem>
                    <SelectItem value="no">لا</SelectItem>
                    <SelectItem value="multiple">أكثر من نسخة</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="important_data.has_brand_guide"
            render={({ field }) => (
              <FormItem>
                <FormLabel>هل لديك دليل هوية بصرية؟</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="اختر الإجابة" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="yes">نعم</SelectItem>
                    <SelectItem value="no">لا</SelectItem>
                    <SelectItem value="partial">جزئي</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="important_data.brand_tone"
            render={({ field }) => (
              <FormItem>
                <FormLabel>أسلوب البراند (Tone of Voice) المفضل</FormLabel>
                <FormControl>
                  <Input placeholder="مثال: رسمي وجاد، مرح وودود، إلخ..." {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="important_data.brand_examples"
            render={({ field }) => (
              <FormItem>
                <FormLabel>أمثلة لحسابات أو براندات يعجبك أسلوبها</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="اكتب أسماء أو روابط الحسابات..."
                    rows={3}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {/* 7️⃣ المنافسين وتميّز المشروع */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold border-b pb-2">7️⃣ المنافسين وتميّز المشروع</h3>

          <FormField
            control={form.control}
            name="important_data.top_competitors"
            render={({ field }) => (
              <FormItem>
                <FormLabel>أهم 3 منافسين مباشرين</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="1. المنافس الأول&#10;2. المنافس الثاني&#10;3. المنافس الثالث"
                    rows={3}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="important_data.competitor_links"
            render={({ field }) => (
              <FormItem>
                <FormLabel>روابط أو أسماء صفحات المنافسين</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="ضع الروابط أو الأسماء..."
                    rows={3}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="important_data.usp"
            render={({ field }) => (
              <FormItem>
                <FormLabel>ما الذي يميزك عن المنافسين؟ (USP)</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="اكتب نقاط التميز الرئيسية..."
                    rows={3}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="important_data.price_comparison"
            render={({ field }) => (
              <FormItem>
                <FormLabel>مستوى الأسعار مقارنة بالسوق</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="اختر المستوى" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="below">أقل من السوق</SelectItem>
                    <SelectItem value="equal">مساوي للسوق تقريبًا</SelectItem>
                    <SelectItem value="above">أعلى من السوق</SelectItem>
                    <SelectItem value="varied">باقات متنوعة حسب الخدمة</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {/* 8️⃣ تفاصيل تشغيلية */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold border-b pb-2">8️⃣ تفاصيل تشغيلية</h3>

          <FormField
            control={form.control}
            name="important_data.branch_address"
            render={({ field }) => (
              <FormItem>
                <FormLabel>عنوان الفرع/الفروع الرئيسية</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="اكتب العنوان بالتفصيل..."
                    rows={2}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="important_data.working_hours"
            render={({ field }) => (
              <FormItem>
                <FormLabel>مواعيد العمل</FormLabel>
                <FormControl>
                  <Input placeholder="مثال: من 9 صباحًا إلى 10 مساءً" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="important_data.has_delivery"
            render={({ field }) => (
              <FormItem>
                <FormLabel>هل توفر توصيل (Delivery)؟</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="اختر الإجابة" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="yes">نعم</SelectItem>
                    <SelectItem value="no">لا</SelectItem>
                    <SelectItem value="third_party">مع طرف ثالث</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="important_data.delivery_areas"
            render={({ field }) => (
              <FormItem>
                <FormLabel>مناطق التوصيل الرئيسية</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="اكتب المناطق..."
                    rows={2}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="important_data.peak_seasons"
            render={({ field }) => (
              <FormItem>
                <FormLabel>مواسم الذروة في شغلك</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="مثال: رمضان، الأعياد، بداية العام الدراسي..."
                    rows={2}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {/* 9️⃣ استلام تقرير البحث المجاني */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold border-b pb-2">9️⃣ استلام تقرير البحث المجاني</h3>

          <FormField
            control={form.control}
            name="important_data.report_delivery_method"
            render={({ field }) => (
              <FormItem>
                <FormLabel>الطريقة المفضلة لاستلام التقرير</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="اختر الطريقة" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="whatsapp_pdf">رسالة PDF على واتساب</SelectItem>
                    <SelectItem value="email">رسالة على البريد الإلكتروني</SelectItem>
                    <SelectItem value="zoom">مكالمة Zoom / Google Meet</SelectItem>
                    <SelectItem value="phone">اتصال هاتفي</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="important_data.best_contact_time"
            render={({ field }) => (
              <FormItem>
                <FormLabel>الوقت الأنسب للتواصل</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="اختر الوقت" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="morning">صباحًا</SelectItem>
                    <SelectItem value="afternoon">بعد الظهر</SelectItem>
                    <SelectItem value="evening">مساءً</SelectItem>
                    <SelectItem value="anytime">أي وقت مناسب</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="important_data.data_consent"
            render={({ field }) => (
              <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                <FormControl>
                  <Checkbox
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                </FormControl>
                <div className="space-y-1 leading-none mr-2">
                  <FormLabel>
                    أوافق على استخدام البيانات في تحليل داخلي دون مشاركتها مع أطراف أخرى
                  </FormLabel>
                </div>
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="important_data.additional_notes"
            render={({ field }) => (
              <FormItem>
                <FormLabel>ملاحظات أو طلبات إضافية</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="اكتب أي ملاحظات أو طلبات إضافية..."
                    rows={3}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
      </div>
    </ScrollArea>
  );
}
