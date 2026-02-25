import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { Product } from '../types/product.js';

let cachedProducts: Product[] | null = null;

export async function loadProducts(): Promise<Product[]> {
  if (cachedProducts) {
    return cachedProducts;
  }

  const productsPath = path.resolve(process.cwd(), 'data/products.json');
  const fileContent = await readFile(productsPath, 'utf-8');
  const parsed = JSON.parse(fileContent) as Product[];
  cachedProducts = parsed;
  return parsed;
}
