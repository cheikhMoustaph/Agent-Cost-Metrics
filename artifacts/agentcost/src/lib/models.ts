export interface ModelPricing {
  id: string;
  name: string;
  inputPrice: number; // per 1M tokens
  outputPrice: number; // per 1M tokens
}

export const models: ModelPricing[] = [
  { id: 'gpt-4o-mini', name: 'GPT-4o mini', inputPrice: 0.15, outputPrice: 0.60 },
  { id: 'gpt-4o', name: 'GPT-4o', inputPrice: 2.50, outputPrice: 10.00 },
  { id: 'claude-3-5-sonnet', name: 'Claude 3.5 Sonnet', inputPrice: 3.00, outputPrice: 15.00 },
  { id: 'claude-3-haiku', name: 'Claude 3 Haiku', inputPrice: 0.25, outputPrice: 1.25 },
  { id: 'gemini-1-5-flash', name: 'Gemini 1.5 Flash', inputPrice: 0.075, outputPrice: 0.30 },
  { id: 'gemini-1-5-pro', name: 'Gemini 1.5 Pro', inputPrice: 1.25, outputPrice: 5.00 },
];
