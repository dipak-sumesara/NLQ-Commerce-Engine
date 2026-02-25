import { Product, RankedProduct } from '../types/product.js';
import { ParsedQuery } from '../types/query.js';

export function rankProducts(products: Product[], parsedQuery: ParsedQuery): RankedProduct[] {
  const targetBudget = resolveTargetBudget(parsedQuery);

  return products
    .map((product) => {
      const keywordMatchCount = scoreKeywordMatches(product, parsedQuery.keywords);
      const keywordScore = keywordMatchCount * 25;
      const ratingScore = normalize(product.rating, 0, 5) * 35;
      const priceProximityScore = scorePriceProximity(product.price, targetBudget) * 40;

      const totalScore = round(keywordScore + ratingScore + priceProximityScore);

      const explanation = [
        `keyword_matches=${keywordMatchCount}`,
        `rating=${product.rating}`,
        targetBudget !== null
          ? `budget_target=${targetBudget}, price=${product.price}`
          : `budget_target=none, price=${product.price}`
      ].join(', ');

      return {
        ...product,
        score: totalScore,
        scoreBreakdown: {
          keywordMatchCount,
          ratingScore: round(ratingScore),
          priceProximityScore: round(priceProximityScore),
          totalScore,
          explanation
        }
      };
    })
    .sort((a, b) => {
      if (b.score !== a.score) {
        return b.score - a.score;
      }
      if (b.rating !== a.rating) {
        return b.rating - a.rating;
      }
      return a.price - b.price;
    });
}

function scoreKeywordMatches(product: Product, keywords: string[]): number {
  if (keywords.length === 0) {
    return 0;
  }

  const searchable = [product.name, product.category, product.brand, ...product.tags]
    .join(' ')
    .toLowerCase();

  return keywords.reduce((count, keyword) => {
    return searchable.includes(keyword.toLowerCase()) ? count + 1 : count;
  }, 0);
}

function resolveTargetBudget(parsedQuery: ParsedQuery): number | null {
  if (parsedQuery.budget_min !== null && parsedQuery.budget_max !== null) {
    return (parsedQuery.budget_min + parsedQuery.budget_max) / 2;
  }

  if (parsedQuery.budget_max !== null) {
    return parsedQuery.budget_max;
  }

  if (parsedQuery.budget_min !== null) {
    return parsedQuery.budget_min;
  }

  return null;
}

function scorePriceProximity(price: number, targetBudget: number | null): number {
  if (targetBudget === null || targetBudget <= 0) {
    return 0.5;
  }

  const maxDistance = Math.max(targetBudget, 1);
  const distance = Math.abs(price - targetBudget);
  const normalizedDistance = Math.min(distance / maxDistance, 1);
  return 1 - normalizedDistance;
}

function normalize(value: number, min: number, max: number): number {
  if (max <= min) {
    return 0;
  }
  const bounded = Math.min(Math.max(value, min), max);
  return (bounded - min) / (max - min);
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}
