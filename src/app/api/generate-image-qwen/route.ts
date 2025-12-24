import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase/server';

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY || '';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { prompt, ideaId } = body;

    if (!prompt) {
      return NextResponse.json(
        { success: false, error: 'البرومبت مطلوب' },
        { status: 400 }
      );
    }

    // Use Qwen2.5-VL-32B via OpenRouter (free and supports image generation context)
    // Note: This is a text model that can understand images, not generate them
    // We'll use FLUX.1-schnell as a fallback which is fast and free
    const modelEndpoint = 'black-forest-labs/FLUX.1-schnell';
    const HF_API_TOKEN = process.env.HUGGING_FACE_TOKEN || '';

    // Call Hugging Face Inference API with FLUX.1-schnell (fastest free model)
    const response = await fetch(
      `https://router.huggingface.co/hf-inference/models/${modelEndpoint}`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${HF_API_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          inputs: prompt,
          parameters: {
            num_inference_steps: 30,
            guidance_scale: 7.5,
          },
        }),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();

      // Check if model is loading
      if (response.status === 503) {
        throw new Error('النموذج يتم تحميله حالياً، يرجى المحاولة مرة أخرى بعد دقيقة');
      }

      throw new Error(`Hugging Face API error: ${response.status} - ${errorText}`);
    }

    // Get image as blob
    const imageBlob = await response.blob();

    // Convert blob to buffer
    const arrayBuffer = await imageBlob.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Generate unique filename
    const timestamp = Date.now();
    const filename = `generated-${ideaId || 'temp'}-${timestamp}.png`;
    const filePath = `generated-images/${filename}`;

    // Upload to Supabase Storage
    const supabase = await createServerClient();

    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('creative-assets')
      .upload(filePath, buffer, {
        contentType: 'image/png',
        upsert: false,
      });

    if (uploadError) {
      throw new Error(`Storage upload error: ${uploadError.message}`);
    }

    // Get public URL
    const { data: { publicUrl } } = supabase.storage
      .from('creative-assets')
      .getPublicUrl(filePath);

    // If ideaId is provided, update the creative_ideas record
    if (ideaId) {
      // Get existing generated_images array
      const { data: existingIdea, error: fetchError } = await supabase
        .from('creative_ideas')
        .select('generated_images')
        .eq('id', ideaId)
        .single();

      if (fetchError) {
        console.error('Error fetching idea:', fetchError);
      }

      const existingImages = existingIdea?.generated_images || [];
      const newImage = {
        url: publicUrl,
        model: 'flux-schnell-fast',
        generated_at: new Date().toISOString(),
      };

      const { error: updateError } = await supabase
        .from('creative_ideas')
        .update({
          generated_images: [...existingImages, newImage],
        })
        .eq('id', ideaId);

      if (updateError) {
        console.error('Error updating idea:', updateError);
      }
    }

    return NextResponse.json({
      success: true,
      imageUrl: publicUrl,
      model: 'flux-schnell-fast',
    });

  } catch (error: any) {
    console.error('Error generating image with Qwen:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'فشل في توليد الصورة',
      },
      { status: 500 }
    );
  }
}
