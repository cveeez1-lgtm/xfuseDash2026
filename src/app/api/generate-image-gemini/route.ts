import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { createServerClient } from '@/lib/supabase/server';

// Initialize Gemini AI
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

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

    // Use Gemini 2.5 Flash for image generation
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

    // Generate image with Gemini
    const result = await model.generateContent([
      {
        text: `Generate an image based on this prompt: ${prompt}`,
      },
    ]);

    const response = await result.response;

    // Extract image data from response
    // Note: Gemini API may return image in different formats, adjust as needed
    const imageData = response.text();

    if (!imageData) {
      throw new Error('No image data received from Gemini');
    }

    // For Gemini, we'll need to handle the response format
    // This is a placeholder - actual implementation depends on Gemini's response format
    // Typically, Gemini might return base64 encoded image or URL

    // Generate unique filename
    const timestamp = Date.now();
    const filename = `generated-gemini-${ideaId || 'temp'}-${timestamp}.png`;
    const filePath = `generated-images/${filename}`;

    // Convert response to buffer (adjust based on actual Gemini response format)
    let buffer: Buffer;
    if (imageData.startsWith('data:image')) {
      // Base64 encoded image
      const base64Data = imageData.split(',')[1];
      buffer = Buffer.from(base64Data, 'base64');
    } else {
      throw new Error('Unsupported image format from Gemini');
    }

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
          model: 'gemini-2.5-flash',
          model_endpoint: 'Google Gemini',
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
      model: 'gemini-2.5-flash',
      modelEndpoint: 'Google Gemini',
    });

  } catch (error: any) {
    console.error('Error generating image with Gemini:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'فشل في توليد الصورة',
      },
      { status: 500 }
    );
  }
}
