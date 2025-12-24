'use server';
/**
 * @fileOverview An AI agent for creating client profiles from unstructured text.
 *
 * - createClientFromText - A function that handles the client creation process.
 * - CreateClientFromTextInput - The input type for the createClientFromText function.
 * - CreateClientFromTextOutput - The return type for the createClientFromText function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const CreateClientFromTextInputSchema = z.object({
  text: z.string().describe('Unstructured text containing information about a potential client.'),
});
export type CreateClientFromTextInput = z.infer<typeof CreateClientFromTextInputSchema>;

const CreateClientFromTextOutputSchema = z.object({
  name: z.string().describe('The name of the client.'),
  phone: z.string().describe('The phone number of the client.'),
  businessName: z.string().optional().describe('The business name of the client, if available.'),
  businessField: z.string().optional().describe('The business field of the client, if available.'),
});
export type CreateClientFromTextOutput = z.infer<typeof CreateClientFromTextOutputSchema>;

export async function createClientFromText(input: CreateClientFromTextInput): Promise<CreateClientFromTextOutput> {
  return createClientFromTextFlow(input);
}

const prompt = ai.definePrompt({
  name: 'createClientFromTextPrompt',
  input: {schema: CreateClientFromTextInputSchema},
  output: {schema: CreateClientFromTextOutputSchema},
  prompt: `You are an AI assistant tasked with extracting client information from unstructured text.\n\nAnalyze the following text and extract the client's name, phone number, business name (if available), and business field (if available).\n\nText: {{{text}}}`,
});

const createClientFromTextFlow = ai.defineFlow(
  {
    name: 'createClientFromTextFlow',
    inputSchema: CreateClientFromTextInputSchema,
    outputSchema: CreateClientFromTextOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
