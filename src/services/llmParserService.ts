import OpenAI from 'openai';
import { ZodError } from 'zod';
import { ParsedQuery, parsedQuerySchema } from '../types/query.js';

const SYSTEM_PROMPT = `You are an extraction engine for e-commerce product search.
Return strictly valid JSON only with this exact shape:
{
  "budget_min": number | null,
  "budget_max": number | null,
  "category": string | null,
  "brand": string | null,
  "keywords": string[]
}
Rules:
- Infer budget_min and budget_max from user text when clear.
- If the user gives a single budget cap (e.g. \"under 50000\"), use budget_max.
- Keep category and brand lowercase when possible.
- keywords should contain useful search intent tokens only.
- If unknown, use null for scalar fields and [] for keywords.
- Return JSON only, no markdown.`;

export class LlmParserService {
  private readonly client: OpenAI;
  private readonly model: string;

  constructor(apiKey: string, model = 'gpt-4o-mini') {
    this.client = new OpenAI({ apiKey });
    this.model = model;
  }

  async parseQuery(userQuery: string): Promise<ParsedQuery> {
    const completion = await this.client.chat.completions.create({
      model: this.model,
      temperature: 0,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userQuery }
      ]
    });

    const content = completion.choices[0]?.message?.content;
    if (!content) {
      throw new Error('LLM response was empty.');
    }

    let parsedUnknown: unknown;
    try {
      parsedUnknown = JSON.parse(content);
    } catch {
      throw new Error('LLM did not return valid JSON.');
    }

    try {
      const parsed = parsedQuerySchema.parse(parsedUnknown);
      return sanitizeParsedQuery(parsed);
    } catch (error) {
      if (error instanceof ZodError) {
        throw new Error(`LLM output schema validation failed: ${error.message}`);
      }
      throw error;
    }
  }
}

function sanitizeParsedQuery(parsed: ParsedQuery): ParsedQuery {
  const normalizedBudgetMin = parsed.budget_min;
  const normalizedBudgetMax = parsed.budget_max;

  const budget_min =
    normalizedBudgetMin !== null && Number.isFinite(normalizedBudgetMin)
      ? Math.max(0, normalizedBudgetMin)
      : null;
  const budget_max =
    normalizedBudgetMax !== null && Number.isFinite(normalizedBudgetMax)
      ? Math.max(0, normalizedBudgetMax)
      : null;

  const [finalMin, finalMax] =
    budget_min !== null && budget_max !== null && budget_min > budget_max
      ? [budget_max, budget_min]
      : [budget_min, budget_max];

  return {
    budget_min: finalMin,
    budget_max: finalMax,
    category: parsed.category ? parsed.category.toLowerCase().trim() : null,
    brand: parsed.brand ? parsed.brand.toLowerCase().trim() : null,
    keywords: [...new Set(parsed.keywords.map((keyword) => keyword.toLowerCase().trim()))]
      .filter(Boolean)
      .slice(0, 20)
  };
}
