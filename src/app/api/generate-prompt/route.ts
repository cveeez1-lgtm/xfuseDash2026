import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const {
      title,
      caption,
      designNotes,
      platform,
      contentType,
      postGoal,
      contentPillar,
      language,
      targetAudience,
      aspectRatio,
      provider = 'gemini-api', // gemini-api, gemini-backup, openrouter
    } = body;

    // Build the content description for Gemini
    const contentDescription = `
مطلوب إنشاء برومبت احترافي لتوليد صورة بالذكاء الاصطناعي بناءً على المعلومات التالية:

العنوان: ${title || 'غير محدد'}
النص/الكابشن: ${caption || 'غير محدد'}
ملاحظات التصميم: ${designNotes || 'غير محدد'}
المنصة: ${platform || 'غير محدد'}
نوع المحتوى: ${contentType || 'غير محدد'}
هدف البوست: ${postGoal || 'غير محدد'}
ركيزة المحتوى: ${contentPillar || 'غير محدد'}
اللغة: ${language || 'غير محدد'}
الجمهور المستهدف: ${targetAudience || 'غير محدد'}
النسبة/المقاس: ${aspectRatio || 'غير محدد'}

يرجى إنشاء برومبت باللغة الإنجليزية يكون:
1. واضح ومحدد للغاية
2. يحتوي على تفاصيل بصرية دقيقة (الألوان، التكوين، الإضاءة، الأسلوب)
3. مناسب لتوليد صورة ${contentType} لمنصة ${platform}
4. يعكس هدف ${postGoal} ويخاطب ${targetAudience}
5. بنسبة ${aspectRatio}
6. احترافي وجاهز للاستخدام مباشرة في نماذج توليد الصور

البرومبت فقط بدون أي مقدمات أو شرح:
`.trim();

    let generatedPrompt = '';

    // Choose provider based on selection
    if (provider.startsWith('openrouter')) {
      // OpenRouter API
      const apiKey = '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';

      // Select model based on provider variant
      let modelId = 'meta-llama/llama-3.3-8b-instruct:free'; // default
      if (provider === 'openrouter-deepseek') {
        modelId = 'deepseek/deepseek-r1:free';
      } else if (provider === 'openrouter-mistral') {
        modelId = 'mistral/mistral-small-24b-instruct-2501:free';
      } else if (provider === 'openrouter-qwen') {
        modelId = 'qwen/qwen2.5-vl-32b-instruct:free';
      }

      const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: modelId,
          messages: [{
            role: 'user',
            content: contentDescription
          }]
        }),
      });

      if (!response.ok) {
        const errorData = await response.text();
        throw new Error(`OpenRouter API error: ${response.status} - ${errorData}`);
      }

      const data = await response.json();
      generatedPrompt = data.choices?.[0]?.message?.content?.trim() || '';

    } else if (provider === 'gemini-backup') {
      // Gemini Backup API (Alternative Gemini Key)
      const apiKey = 'AIzaSyDc9EmN9EJSqenkjPVUs7FHmoHWsw46xPA';
      const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent?key=${apiKey}`;

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: contentDescription
            }]
          }]
        }),
      });

      if (!response.ok) {
        const errorData = await response.text();
        throw new Error(`Gemini Backup API error: ${response.status} - ${errorData}`);
      }

      const data = await response.json();
      generatedPrompt = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';

    } else {
      // Default: Gemini API (Primary)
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
              text: contentDescription
            }]
          }]
        }),
      });

      if (!response.ok) {
        const errorData = await response.text();
        throw new Error(`Gemini API error: ${response.status} - ${errorData}`);
      }

      const data = await response.json();
      generatedPrompt = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';
    }

    return NextResponse.json({
      success: true,
      prompt: generatedPrompt,
    });

  } catch (error: any) {
    console.error('Error generating prompt:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'فشل في توليد البرومبت',
      },
      { status: 500 }
    );
  }
}
