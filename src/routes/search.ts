import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { loadProducts } from '../services/productRepository.js';
import { searchProducts } from '../engine/searchEngine.js';

export interface QueryParser {
  parseQuery(userQuery: string): Promise<{
    budget_min: number | null;
    budget_max: number | null;
    category: string | null;
    brand: string | null;
    keywords: string[];
  }>;
}

const searchRequestSchema = z.object({
  query: z.string().trim().min(1)
});

export async function registerSearchRoutes(
  app: FastifyInstance,
  llmParserService: QueryParser
): Promise<void> {
  app.post('/search', async (request, reply) => {
    const parsedBody = searchRequestSchema.safeParse(request.body);
    if (!parsedBody.success) {
      return reply.status(400).send({
        error: 'Invalid request body',
        details: parsedBody.error.flatten()
      });
    }

    try {
      const parsedQuery = await llmParserService.parseQuery(parsedBody.data.query);
      const products = await loadProducts();
      const result = searchProducts(products, parsedQuery, parsedBody.data.query);

      return reply.status(200).send({
        parsed_query: result.parsedQuery,
        matched_products: result.matchedProducts.map((product) => ({
          id: product.id,
          name: product.name,
          category: product.category,
          brand: product.brand,
          price: product.price,
          rating: product.rating,
          tags: product.tags,
          stock: product.stock,
          ranking: product.scoreBreakdown
        }))
      });
    } catch (error) {
      request.log.error({ error }, 'Search failed');
      return reply.status(500).send({
        error: 'Unable to process search query'
      });
    }
  });
}
