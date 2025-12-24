import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase/server';

const HF_API_TOKEN = process.env.HUGGING_FACE_TOKEN || '';

// Available Hugging Face models
const AVAILABLE_MODELS = {
  'flux-dev': 'black-forest-labs/FLUX.1-dev',
  'flux-schnell': 'black-forest-labs/FLUX.1-schnell',
  'sdxl': 'stabilityai/stable-diffusion-xl-base-1.0',
  'sd-3': 'stabilityai/stable-diffusion-3-medium-diffusers',
};

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { prompt, model = 'flux-dev', ideaId } = body;

    if (!prompt) {
      return NextResponse.json(
        { success: false, error: 'البرومبت مطلوب' },
        { status: 400 }
      );
    }

    // Get the model endpoint
    const modelEndpoint = AVAILABLE_MODELS[model as keyof typeof AVAILABLE_MODELS] || AVAILABLE_MODELS['flux-dev'];

    // Call Hugging Face Inference API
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
      throw new Error(`Hugging Face API error: ${errorText}`);
    }

    // Get the image blob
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

      if (!fetchError && existingIdea) {
        const generatedImages = existingIdea.generated_images || [];

        // Add new image to the array
        generatedImages.push({
          url: publicUrl,
          storage_path: filePath,
          prompt: prompt,
          model: model,
          model_endpoint: modelEndpoint,
          generated_at: new Date().toISOString(),
        });

        // Update the record
        const { error: updateError } = await supabase
          .from('creative_ideas')
          .update({ generated_images: generatedImages })
          .eq('id', ideaId);

        if (updateError) {
          console.error('Error updating creative_ideas:', updateError);
        }
      }
    }

    return NextResponse.json({
      success: true,
      imageUrl: publicUrl,
      storagePath: filePath,
      model: model,
      modelEndpoint: modelEndpoint,
    });

  } catch (error: any) {
    console.error('Error generating image with Hugging Face:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'فشل في توليد الصورة',
      },
      { status: 500 }
    );
  }
}
