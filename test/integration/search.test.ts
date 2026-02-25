import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { FastifyInstance } from 'fastify';
import { buildApp } from '../../src/app.js';

describe('POST /search', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildApp({
      llmParserService: {
        async parseQuery() {
          return {
            budget_min: null,
            budget_max: 50000,
            category: 'laptop',
            brand: 'asus',
            keywords: ['gaming', 'asus', 'laptop']
          };
        }
      }
    });
  });

  afterAll(async () => {
    await app.close();
  });

  it('returns parsed query and ranked products', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/search',
      payload: {
        query: 'My budget is 50000 and I want a gaming laptop from Asus'
      }
    });

    expect(response.statusCode).toBe(200);

    const body = response.json() as {
      parsed_query: { budget_max: number | null; brand: string | null };
      matched_products: Array<{ brand: string; category: string; ranking: { explanation: string } }>;
    };

    expect(body.parsed_query.budget_max).toBe(50000);
    expect(body.parsed_query.brand).toBe('asus');
    expect(body.matched_products.length).toBeGreaterThan(0);
    expect(body.matched_products[0]?.brand.toLowerCase()).toBe('asus');
    expect(body.matched_products[0]?.category.toLowerCase()).toBe('laptop');
    expect(body.matched_products[0]?.ranking.explanation).toContain('keyword_matches=');
  });
});
