import { describe, expect, it } from 'vitest';
import { filterProducts } from '../../src/engine/filtering.js';
import { Product } from '../../src/types/product.js';
import { ParsedQuery } from '../../src/types/query.js';

const products: Product[] = [
  {
    id: 'a1',
    name: 'Asus ROG',
    category: 'laptop',
    brand: 'Asus',
    price: 50000,
    rating: 4.5,
    tags: ['gaming'],
    stock: 3
  },
  {
    id: 'a2',
    name: 'Asus Zenbook',
    category: 'laptop',
    brand: 'Asus',
    price: 70000,
    rating: 4.4,
    tags: ['ultrabook'],
    stock: 5
  },
  {
    id: 'a3',
    name: 'Lenovo Legion',
    category: 'laptop',
    brand: 'Lenovo',
    price: 48000,
    rating: 4.6,
    tags: ['gaming'],
    stock: 4
  },
  {
    id: 'a4',
    name: 'Out of Stock Laptop',
    category: 'laptop',
    brand: 'Asus',
    price: 49000,
    rating: 4.2,
    tags: ['gaming'],
    stock: 0
  }
];

describe('filterProducts', () => {
  it('filters by budget, category, brand, and stock', () => {
    const query: ParsedQuery = {
      budget_min: null,
      budget_max: 55000,
      category: 'laptop',
      brand: 'asus',
      keywords: ['gaming']
    };

    const filtered = filterProducts(products, query);

    expect(filtered).toHaveLength(1);
    expect(filtered[0]?.id).toBe('a1');
  });
});
