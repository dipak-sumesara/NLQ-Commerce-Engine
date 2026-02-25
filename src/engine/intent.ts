import { ParsedQuery } from '../types/query.js';

export interface SearchIntent {
  cheapestOnly: boolean;
}

export function detectSearchIntent(rawQuery: string, parsedQuery: ParsedQuery): SearchIntent {
  const normalized = rawQuery.toLowerCase();

  // Handle common typo variants like "cheaptest" and superlatives.
  const cheapestOnlyRequested = /(cheapest|cheaptest|lowest\s+price|lowest\s+cost)/.test(normalized);
  const hasExplicitBudget = parsedQuery.budget_min !== null || parsedQuery.budget_max !== null;

  return {
    cheapestOnly: cheapestOnlyRequested && !hasExplicitBudget
  };
}
