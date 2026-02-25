import dotenv from 'dotenv';
import { buildApp } from './app.js';
import { LlmParserService } from './services/llmParserService.js';
import { RuleBasedParserService } from './services/ruleBasedParserService.js';
import { QueryParser } from './routes/search.js';

dotenv.config();

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const PORT = Number(process.env.PORT ?? 3000);
const HOST = process.env.HOST ?? '0.0.0.0';
const PARSER_MODE = (process.env.PARSER_MODE ?? 'openai').toLowerCase();

async function main(): Promise<void> {
  let parserService: QueryParser;

  if (PARSER_MODE === 'rule-based') {
    parserService = new RuleBasedParserService();
  } else {
    if (!OPENAI_API_KEY) {
      throw new Error(
        'OPENAI_API_KEY is required when PARSER_MODE=openai. Set PARSER_MODE=rule-based for free local testing.'
      );
    }
    parserService = new LlmParserService(OPENAI_API_KEY);
  }

  const app = await buildApp({ llmParserService: parserService });

  await app.listen({ port: PORT, host: HOST });
}

main().catch((error) => {
  // eslint-disable-next-line no-console
  console.error(error);
  process.exit(1);
});
