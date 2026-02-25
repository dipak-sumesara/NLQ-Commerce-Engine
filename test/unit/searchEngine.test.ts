import { describe, expect, it } from 'vitest';
import { searchProducts } from '../../src/engine/searchEngine.js';
import { Product } from '../../src/types/product.js';
import { ParsedQuery } from '../../src/types/query.js';

const products: Product[] = [
  {
    id: 'p1',
    name: 'Budget Laptop A',
    category: 'laptop',
    brand: 'Asus',
    price: 45000,
    rating: 4.2,
    tags: ['gaming'],
    stock: 10
  },
  {
    id: 'p2',
    name: 'Budget Laptop B',
    category: 'laptop',
    brand: 'Lenovo',
    price: 42000,
    rating: 4.1,
    tags: ['gaming'],
    stock: 10
  },
  {
    id: 'p3',
    name: 'Premium Laptop',
    category: 'laptop',
    brand: 'Apple',
    price: 95000,
    rating: 4.9,
    tags: ['creator'],
    stock: 10
  }
];

describe('searchProducts intent behavior', () => {
  it('returns only one cheapest product for cheapest/cheaptest query without explicit budget', () => {
    const parsedQuery: ParsedQuery = {
      budget_min: null,
      budget_max: null,
      category: 'laptop',
      brand: null,
      keywords: ['cheaptest', 'laptop']
    };

    const result = searchProducts(products, parsedQuery, 'cheaptest laptop');

    expect(result.matchedProducts).toHaveLength(1);
    expect(result.matchedProducts[0]?.id).toBe('p2');
  });

  it('returns multiple products when explicit budget is present', () => {
    const parsedQuery: ParsedQuery = {
      budget_min: null,
      budget_max: 50000,
      category: 'laptop',
      brand: null,
      keywords: ['laptop']
    };

    const result = searchProducts(products, parsedQuery, 'products under 50000 dollars');

    expect(result.matchedProducts.length).toBeGreaterThan(1);
    expect(result.matchedProducts.every((item) => item.price <= 50000)).toBe(true);
  });
});
