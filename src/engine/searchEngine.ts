import { filterProducts } from './filtering.js';
import { rankProducts } from './ranking.js';
import { Product, RankedProduct } from '../types/product.js';
import { ParsedQuery } from '../types/query.js';
import { detectSearchIntent } from './intent.js';

export interface SearchResult {
  parsedQuery: ParsedQuery;
  matchedProducts: RankedProduct[];
}

export function searchProducts(
  products: Product[],
  parsedQuery: ParsedQuery,
  rawQuery: string
): SearchResult {
  const filtered = filterProducts(products, parsedQuery);
  const ranked = rankProducts(filtered, parsedQuery);
  const intent = detectSearchIntent(rawQuery, parsedQuery);
  const matchedProducts = intent.cheapestOnly ? pickCheapest(ranked) : ranked;

  return {
    parsedQuery,
    matchedProducts
  };
}

function pickCheapest(products: RankedProduct[]): RankedProduct[] {
  if (products.length === 0) {
    return [];
  }

  const cheapest = products.reduce((current, candidate) => {
    if (candidate.price < current.price) {
      return candidate;
    }
    if (candidate.price === current.price && candidate.rating > current.rating) {
      return candidate;
    }
    return current;
  });

  return [cheapest];
}
