'use server';
/**
 * @fileOverview Generates an image based on an idea, brand guidelines, and style preferences.
 *
 * - generateImageForContent - A function that generates an image for content.
 * - GenerateImageForContentInput - The input type for the generateImageForContent function.
 * - GenerateImageForContentOutput - The return type for the generateImageForContent function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateImageForContentInputSchema = z.object({
  idea: z.string().describe('The idea for the image.'),
  brandGuidelines: z.string().describe('The brand guidelines to follow.'),
  stylePreferences: z.string().describe('The style preferences for the image.'),
});
export type GenerateImageForContentInput = z.infer<typeof GenerateImageForContentInputSchema>;

const GenerateImageForContentOutputSchema = z.object({
  imageUrl: z.string().describe('The URL of the generated image.'),
  progress: z.string().describe('Short summary of what has been generated')
});
export type GenerateImageForContentOutput = z.infer<typeof GenerateImageForContentOutputSchema>;

export async function generateImageForContent(input: GenerateImageForContentInput): Promise<GenerateImageForContentOutput> {
  return generateImageForContentFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateImageForContentPrompt',
  input: {schema: GenerateImageForContentInputSchema},
  output: {schema: GenerateImageForContentOutputSchema},
  prompt: `You are a creative assistant that generates images for content.

You will take in an idea, brand guidelines, and style preferences, and generate an image.

Idea: {{{idea}}}
Brand Guidelines: {{{brandGuidelines}}}
Style Preferences: {{{stylePreferences}}}

Ensure the image is high quality and relevant to the idea.

Return the URL of the generated image.
`,
});

const generateImageForContentFlow = ai.defineFlow(
  {
    name: 'generateImageForContentFlow',
    inputSchema: GenerateImageForContentInputSchema,
    outputSchema: GenerateImageForContentOutputSchema,
  },
  async input => {
    const {media} = await ai.generate({
      model: 'googleai/imagen-4.0-fast-generate-001',
      prompt: `${input.idea}, ${input.brandGuidelines}, ${input.stylePreferences}`,
    });

    const imageUrl = media?.url || '';
    
    return {
      imageUrl: imageUrl,
      progress: 'Generated a high-quality image based on the provided idea, brand guidelines, and style preferences.'
    };
  }
);
