// Summarize market research files

'use server';
/**
 * @fileOverview A Genkit flow for summarizing market research files using AI.
 *
 * This file exports:
 * - `summarizeMarketResearch`: A function to summarize market research files.
 * - `SummarizeMarketResearchInput`: The input type for the summarizeMarketResearch function.
 * - `SummarizeMarketResearchOutput`: The return type for the summarizeMarketResearch function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SummarizeMarketResearchInputSchema = z.object({
  fileUrl: z
    .string()
    .describe(
      'URL of the market research file to summarize. The file should be accessible for download.'
    ),
});
export type SummarizeMarketResearchInput = z.infer<typeof SummarizeMarketResearchInputSchema>;

const SummarizeMarketResearchOutputSchema = z.object({
  summary: z
    .string()
    .describe('AI-generated summary of the market research file with actionable insights.'),
  progress: z.string().describe('Progress of generating the summary'),
});
export type SummarizeMarketResearchOutput = z.infer<typeof SummarizeMarketResearchOutputSchema>;

export async function summarizeMarketResearch(
  input: SummarizeMarketResearchInput
): Promise<SummarizeMarketResearchOutput> {
  return summarizeMarketResearchFlow(input);
}

const summarizeMarketResearchPrompt = ai.definePrompt({
  name: 'summarizeMarketResearchPrompt',
  input: {schema: SummarizeMarketResearchInputSchema},
  output: {schema: SummarizeMarketResearchOutputSchema},
  prompt: `You are an expert market research analyst. Summarize the key findings and actionable insights from the following market research file.  Return the result in the "summary" field. Be concise. 

Market Research File: {{fileUrl}}`,
});

const summarizeMarketResearchFlow = ai.defineFlow(
  {
    name: 'summarizeMarketResearchFlow',
    inputSchema: SummarizeMarketResearchInputSchema,
    outputSchema: SummarizeMarketResearchOutputSchema,
  },
  async input => {
    const {output} = await summarizeMarketResearchPrompt(input);
    return {
      ...output!,
      progress: 'Generated a short summary of the uploaded market research file.',
    };
  }
);
