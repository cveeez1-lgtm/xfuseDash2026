import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { text, clientType = 'quick' } = body;

    if (!text || text.trim().length === 0) {
      return NextResponse.json(
        { success: false, error: 'النص مطلوب' },
        { status: 400 }
      );
    }

    // Build prompt based on client type
    let promptText = '';

    if (clientType === 'quick') {
      promptText = `
أنت مساعد ذكي متخصص في استخراج بيانات العملاء من النصوص.

النص المُدخل:
${text}

المطلوب: استخرج البيانات التالية بصيغة JSON فقط بدون أي مقدمات أو شرح:

{
  "name": "اسم العميل الكامل",
  "phone": "رقم الهاتف (أرقام فقط)",
  "business_name": "اسم النشاط التجاري",
  "business_field": "مجال النشاط"
}

ملاحظات:
- إذا لم تجد معلومة معينة، ضع قيمة فارغة ""
- رقم الهاتف يجب أن يكون أرقام فقط
- أعد JSON فقط بدون أي نص إضافي

JSON:`;
    } else {
      promptText = `
أنت مساعد ذكي متخصص في استخراج بيانات العملاء التفصيلية من النصوص.

النص المُدخل:
${text}

المطلوب: استخرج البيانات التالية بصيغة JSON فقط بدون أي مقدمات أو شرح:

{
  "name": "اسم مسؤول التواصل",
  "phone": "رقم الموبايل (أرقام فقط)",
  "business_name": "اسم الشركة/المشروع",
  "business_field": "مجال/صناعة النشاط",
  "important_data": {
    "client_type_category": "نوع العميل (owner/small_company/large_company/nonprofit/other)",
    "brand_name": "اسم العلامة التجارية",
    "contact_position": "المسمى الوظيفي",
    "email": "البريد الإلكتروني",
    "preferred_channel": "قناة التواصل المفضلة (whatsapp/phone/email/telegram/other)",
    "preferred_language": "اللغة المفضلة (arabic/english/both)",
    "how_heard": "كيف سمع عن XFUSE",
    "country": "الدولة",
    "city": "المدينة",
    "business_model": "نموذج العمل (b2c/b2b/both/other)",
    "project_stage": "مرحلة المشروع (idea/new/growing/stable)",
    "business_description": "وصف النشاط",
    "top_products": "أهم المنتجات",
    "average_price": "متوسط السعر",
    "marketing_goal": "الهدف التسويقي",
    "success_metric": "مؤشر النجاح",
    "expected_timeline": "المدة المتوقعة",
    "marketing_challenge": "التحدي التسويقي",
    "customer_types": "أنواع العملاء",
    "age_range": "الفئة العمرية",
    "gender": "النوع (male/female/both)",
    "geographic_target": "المنطقة المستهدفة",
    "income_level": "شريحة الدخل (economic/medium/above_medium/high)",
    "buyer_persona": "وصف العميل المثالي",
    "has_website": "لديه موقع (yes/no/in_progress)",
    "website_url": "رابط الموقع",
    "has_ecommerce": "لديه متجر (own_website/external/no)",
    "social_accounts": "حسابات السوشيال",
    "social_links": "روابط الحسابات",
    "monthly_ad_budget": "ميزانية الإعلانات (<5k/5-15k/15-30k/>30k/none/unsure)",
    "previous_agency": "تعامل مع شركة تسويق (currently/previously/no)",
    "previous_agency_feedback": "رأيه في التجربة السابقة",
    "has_logo": "لديه لوجو (yes/no/multiple)",
    "has_brand_guide": "لديه دليل هوية (yes/no/partial)",
    "brand_tone": "أسلوب البراند",
    "brand_examples": "أمثلة براندات مفضلة",
    "top_competitors": "المنافسين الرئيسيين",
    "competitor_links": "روابط المنافسين",
    "usp": "نقاط التميز",
    "price_comparison": "مقارنة الأسعار (below/equal/above/varied)",
    "branch_address": "عنوان الفرع",
    "working_hours": "مواعيد العمل",
    "has_delivery": "يوفر توصيل (yes/no/third_party)",
    "delivery_areas": "مناطق التوصيل",
    "peak_seasons": "مواسم الذروة",
    "report_delivery_method": "طريقة استلام التقرير (whatsapp_pdf/email/zoom/phone)",
    "best_contact_time": "أفضل وقت للتواصل (morning/afternoon/evening/anytime)",
    "data_consent": true,
    "additional_notes": "ملاحظات إضافية"
  }
}

ملاحظات:
- استخرج فقط المعلومات الموجودة في النص
- إذا لم تجد معلومة، ضع قيمة فارغة ""
- رقم الهاتف أرقام فقط
- القيم المحددة (مثل client_type_category) استخدم القيم المقترحة بالإنجليزية
- أعد JSON فقط بدون أي نص إضافي

JSON:`;
    }

    let extractedText = '';
    let apiUsed = 'gemini';

    // Try Gemini API first
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent?key=${apiKey}`;

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: promptText
            }]
          }],
          generationConfig: {
            temperature: 0.2,
            topK: 40,
            topP: 0.95,
          }
        }),
      });

      if (!response.ok) {
        throw new Error(`Gemini API error: ${response.status}`);
      }

      const data = await response.json();
      extractedText = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';

    } catch (geminiError: any) {
      console.log('Gemini API failed, trying OpenRouter DeepSeek...', geminiError.message);

      try {
        // Try OpenRouter DeepSeek first
        const openRouterKey = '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';

        const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${openRouterKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: 'deepseek/deepseek-r1:free',
            messages: [{
              role: 'user',
              content: promptText
            }]
          }),
        });

        if (!response.ok) {
          throw new Error(`OpenRouter DeepSeek error: ${response.status}`);
        }

        const data = await response.json();
        extractedText = data.choices?.[0]?.message?.content?.trim() || '';
        apiUsed = 'openrouter-deepseek';

      } catch (deepseekError: any) {
        console.log('OpenRouter DeepSeek failed, trying Llama...', deepseekError.message);

        // Final fallback: OpenRouter Llama
        const openRouterKey = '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';

        const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${openRouterKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: 'meta-llama/llama-3.3-70b-instruct:free',
            messages: [{
              role: 'user',
              content: promptText
            }]
          }),
        });

        if (!response.ok) {
          const errorData = await response.text();
          throw new Error(`جميع خدمات الذكاء الاصطناعي غير متاحة حالياً. يرجى المحاولة لاحقاً.`);
        }

        const data = await response.json();
        extractedText = data.choices?.[0]?.message?.content?.trim() || '';
        apiUsed = 'openrouter-llama';
      }
    }

    // Try to parse JSON from response
    let extractedData = null;
    try {
      // Remove markdown code blocks if present
      const jsonText = extractedText
        .replace(/```json\n?/g, '')
        .replace(/```\n?/g, '')
        .trim();

      extractedData = JSON.parse(jsonText);
    } catch (parseError) {
      console.error('Failed to parse JSON:', extractedText);
      throw new Error('فشل في تحليل البيانات المستخرجة');
    }

    return NextResponse.json({
      success: true,
      data: extractedData,
      apiUsed: apiUsed, // للمعلومية فقط
    });

  } catch (error: any) {
    console.error('Error extracting client data:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'فشل في استخراج البيانات',
      },
      { status: 500 }
    );
  }
}
