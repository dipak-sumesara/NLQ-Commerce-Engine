import { Product } from '../types/product.js';
import { ParsedQuery } from '../types/query.js';

export function filterProducts(products: Product[], parsedQuery: ParsedQuery): Product[] {
  return products.filter((product) => {
    if (product.stock <= 0) {
      return false;
    }

    if (parsedQuery.budget_min !== null && product.price < parsedQuery.budget_min) {
      return false;
    }

    if (parsedQuery.budget_max !== null && product.price > parsedQuery.budget_max) {
      return false;
    }

    if (parsedQuery.category !== null) {
      const normalizedCategory = product.category.toLowerCase();
      if (normalizedCategory !== parsedQuery.category) {
        return false;
      }
    }

    if (parsedQuery.brand !== null) {
      const normalizedBrand = product.brand.toLowerCase();
      if (normalizedBrand !== parsedQuery.brand) {
        return false;
      }
    }

    return true;
  });
}
