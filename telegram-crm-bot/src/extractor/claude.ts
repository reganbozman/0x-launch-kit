import Anthropic from '@anthropic-ai/sdk';
import { loadConfig } from '../config';
import { ExtractionError } from '../errors';
import { logger } from '../logging';
import {
  SYSTEM_PROMPT,
  TOOL_DESCRIPTION,
  TOOL_INPUT_SCHEMA,
  TOOL_NAME,
} from './prompt';
import { Deal, DealSchema } from './schema';

let client: Anthropic | null = null;

function getClient(): Anthropic {
  if (!client) {
    client = new Anthropic({ apiKey: loadConfig().anthropic.apiKey });
  }
  return client;
}

export interface ExtractInput {
  messageText: string;
  forwardContext: string | null;
  urls: string[];
}

export async function extractDeal(input: ExtractInput): Promise<Deal> {
  const cfg = loadConfig();
  const userContent = [
    '--- MESSAGE TEXT ---',
    input.messageText || '(empty)',
    '',
    '--- FORWARD CONTEXT ---',
    input.forwardContext || '(none)',
    '',
    '--- URLS FOUND IN MESSAGE ---',
    input.urls.length ? input.urls.join('\n') : '(none)',
  ].join('\n');

  const response = await getClient().messages.create({
    model: cfg.anthropic.model,
    max_tokens: 1024,
    system: SYSTEM_PROMPT,
    tools: [
      {
        name: TOOL_NAME,
        description: TOOL_DESCRIPTION,
        input_schema: TOOL_INPUT_SCHEMA as unknown as Anthropic.Tool.InputSchema,
      },
    ],
    tool_choice: { type: 'tool', name: TOOL_NAME },
    messages: [{ role: 'user', content: userContent }],
  });

  const toolUse = response.content.find(
    (block): block is Anthropic.ToolUseBlock => block.type === 'tool_use',
  );
  if (!toolUse) {
    logger.error({ response }, 'Claude did not return a tool_use block');
    throw new ExtractionError('Claude did not return a tool_use block');
  }

  const parsed = DealSchema.safeParse(toolUse.input);
  if (!parsed.success) {
    logger.error(
      { issues: parsed.error.issues, rawInput: toolUse.input },
      'Claude tool_use payload failed Zod validation',
    );
    throw new ExtractionError(
      `Extracted deal did not match schema: ${parsed.error.message}`,
    );
  }
  return parsed.data;
}
