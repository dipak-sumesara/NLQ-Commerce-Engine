# Conversational Product Discovery Engine

A production-ready TypeScript Node.js application that converts natural language shopping intent into structured filters using OpenAI, then applies deterministic filtering and explainable ranking over a static catalog.

## Features

- Fastify backend with modular architecture
- `POST /search` endpoint for conversational product search
- OpenAI-powered query parser with strict JSON schema validation
- Deterministic filtering (budget/category/brand/stock)
- Explainable ranking (keyword matches + rating + budget proximity)
- Structured JSON logging and request timing hooks
- Health check endpoint (`GET /health`)
- TypeScript strict mode
- Docker + Docker Compose support
- Tests:
  - Integration test for `/search`
  - Unit test for filtering logic

## Architecture

```text
src/
  app.ts                    # Fastify app builder + middleware/hooks
  server.ts                 # App bootstrap + env loading
  routes/
    search.ts               # /search route and request/response handling
  services/
    llmParserService.ts     # OpenAI natural language -> structured JSON parser
    productRepository.ts    # Loads static products catalog
  engine/
    filtering.ts            # Deterministic filtering logic
    ranking.ts              # Ranking/scoring logic with explanation
    searchEngine.ts         # Orchestration: filter + rank
  types/
    product.ts              # Product and ranked product types
    query.ts                # Parsed query schema (zod)
data/
  products.json             # Static catalog (16 products)
test/
  integration/search.test.ts
  unit/filtering.test.ts
```

## API

### `POST /search`

Input:

```json
{
  "query": "My budget is 50000 and I want a gaming laptop from Asus"
}
```

Example output:

```json
{
  "parsed_query": {
    "budget_min": null,
    "budget_max": 50000,
    "category": "laptop",
    "brand": "asus",
    "keywords": ["gaming", "asus", "laptop"]
  },
  "matched_products": [
    {
      "id": "p-001",
      "name": "Asus ROG Strix G16",
      "category": "laptop",
      "brand": "Asus",
      "price": 48999,
      "rating": 4.6,
      "tags": ["gaming", "16gb ram", "rtx 4060", "high refresh"],
      "stock": 12,
      "ranking": {
        "keywordMatchCount": 3,
        "ratingScore": 32.2,
        "priceProximityScore": 39.2,
        "totalScore": 146.4,
        "explanation": "keyword_matches=3, rating=4.6, budget_target=50000, price=48999"
      }
    }
  ]
}
```

## How LLM Parsing Works

1. User query is sent to OpenAI with a constrained system prompt.
2. Model is required to return JSON only with shape:

```json
{
  "budget_min": null,
  "budget_max": null,
  "category": null,
  "brand": null,
  "keywords": []
}
```

3. Output is parsed and validated using `zod`.
4. Sanitization is applied:
- lowercase normalization for `category` and `brand`
- deduplicated lowercase keywords
- invalid/negative budgets normalized
- swapped budgets fixed if `budget_min > budget_max`

If parsing/validation fails, `/search` returns `500` with safe error messaging.

## How Deterministic Filtering Works

Filtering (`src/engine/filtering.ts`):

- Excludes out-of-stock products (`stock <= 0`)
- Applies budget range constraints
- Applies exact category match (case-insensitive normalized)
- Applies exact brand match (case-insensitive normalized)

Ranking (`src/engine/ranking.ts`):

- `keywordMatchCount` from product name/category/brand/tags
- `ratingScore` normalized from 0-5 to weighted score
- `priceProximityScore` based on distance to inferred budget target
- Final `totalScore` is weighted sum and included with explanation text

## Configuration

Create `.env` from `.env.example`:

```bash
cp .env.example .env
```

Required variables:

- `PARSER_MODE`:
  - `rule-based` for free local testing (no API cost)
  - `openai` for LLM-powered extraction

Conditionally required:

- `OPENAI_API_KEY` when `PARSER_MODE=openai`

Optional:

- `PORT` (default: `3000`)
- `HOST` (default: `0.0.0.0`)
- `LOG_LEVEL` (default: `info`)

## Run Locally

```bash
npm install
npm run dev
```

Free mode quick start:

```bash
cp .env.example .env
# ensure PARSER_MODE=rule-based
npm run dev
```

Build and run production:

```bash
npm run build
npm start
```

Health check:

```bash
curl http://localhost:3000/health
```

Search example:

```bash
curl -X POST http://localhost:3000/search \
  -H "Content-Type: application/json" \
  -d '{"query":"My budget is 50000 and I want a gaming laptop from Asus"}'
```

## Docker

Build and run with Docker Compose:

```bash
docker compose up --build
```

Service runs on `http://localhost:3000`.

## Testing

Run tests:

```bash
npm test
```

Included tests:

- `test/unit/filtering.test.ts` (deterministic filtering)
- `test/integration/search.test.ts` (`POST /search` response shape and ranking explanation)

## Error Handling and Observability

- Fastify structured logs (JSON)
- Request timing captured in `onRequest` and `onResponse` hooks
- Route-level validation errors return `400`
- Internal failures return `500` and are logged with context

## Limitations

- Product catalog is static JSON (no DB, no pagination)
- Ranking weights are heuristic, not learned
- Category/brand matching is exact string-based after normalization
- LLM extraction quality depends on prompt/model behavior

## Future Improvements

- Add synonym mapping and fuzzy matching
- Add caching for repeated queries
- Introduce DB-backed product catalog and indexing
- Add auth + rate limiting for production APIs
- Add contract tests and load tests
- Add trace IDs and OpenTelemetry integration
