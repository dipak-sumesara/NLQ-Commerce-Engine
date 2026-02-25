import { ParsedQuery, parsedQuerySchema } from '../types/query.js';

const CATEGORIES = ['laptop', 'smartphone', 'headphones', 'accessory', 'monitor'];
const BRANDS = [
  'asus',
  'lenovo',
  'hp',
  'dell',
  'apple',
  'samsung',
  'google',
  'oneplus',
  'sony',
  'bose',
  'logitech',
  'razer',
  'lg',
  'acer',
  'msi'
];

const STOP_WORDS = new Set([
  'my',
  'i',
  'want',
  'need',
  'is',
  'the',
  'a',
  'an',
  'and',
  'or',
  'to',
  'for',
  'from',
  'with',
  'under',
  'over',
  'below',
  'above',
  'between',
  'budget'
]);

export class RuleBasedParserService {
  async parseQuery(userQuery: string): Promise<ParsedQuery> {
    const normalized = userQuery.toLowerCase();

    const budget = extractBudget(normalized);
    const category = CATEGORIES.find((item) => normalized.includes(item)) ?? null;
    const brand = BRANDS.find((item) => normalized.includes(item)) ?? null;

    const keywords = normalized
      .split(/[^a-z0-9]+/)
      .filter((token) => token.length > 2)
      .filter((token) => !STOP_WORDS.has(token))
      .filter((token) => Number.isNaN(Number(token)))
      .slice(0, 20);

    const parsed = parsedQuerySchema.parse({
      budget_min: budget.budget_min,
      budget_max: budget.budget_max,
      category,
      brand,
      keywords: [...new Set(keywords)]
    });

    return sanitizeParsedQuery(parsed);
  }
}

function extractBudget(text: string): { budget_min: number | null; budget_max: number | null } {
  const betweenMatch = text.match(/between\s+(\d{3,})\s+(?:and|to)\s+(\d{3,})/);
  if (betweenMatch) {
    const a = Number(betweenMatch[1]);
    const b = Number(betweenMatch[2]);
    return {
      budget_min: Math.min(a, b),
      budget_max: Math.max(a, b)
    };
  }

  const maxMatch = text.match(/(?:under|below|less than|up to|upto|max(?:imum)?\s*)(\d{3,})/);
  if (maxMatch) {
    return { budget_min: null, budget_max: Number(maxMatch[1]) };
  }

  const minMatch = text.match(/(?:over|above|more than|at least|min(?:imum)?\s*)(\d{3,})/);
  if (minMatch) {
    return { budget_min: Number(minMatch[1]), budget_max: null };
  }

  const budgetIsMatch = text.match(/(?:budget\s*(?:is|:)?\s*)(\d{3,})/);
  if (budgetIsMatch) {
    return { budget_min: null, budget_max: Number(budgetIsMatch[1]) };
  }

  return { budget_min: null, budget_max: null };
}

function sanitizeParsedQuery(parsed: ParsedQuery): ParsedQuery {
  const budgetMin = parsed.budget_min !== null ? Math.max(0, parsed.budget_min) : null;
  const budgetMax = parsed.budget_max !== null ? Math.max(0, parsed.budget_max) : null;

  const [budget_min, budget_max] =
    budgetMin !== null && budgetMax !== null && budgetMin > budgetMax
      ? [budgetMax, budgetMin]
      : [budgetMin, budgetMax];

  return {
    budget_min,
    budget_max,
    category: parsed.category ? parsed.category.trim().toLowerCase() : null,
    brand: parsed.brand ? parsed.brand.trim().toLowerCase() : null,
    keywords: [...new Set(parsed.keywords.map((item) => item.toLowerCase().trim()))]
      .filter(Boolean)
      .slice(0, 20)
  };
}
