import { Telegraf } from 'telegraf';
import { loadConfig } from '../config';
import { logger } from '../logging';
import { onDuplicateCallback } from './callbacks';
import { onMention } from './handlers';

export function buildBot(): Telegraf {
  const cfg = loadConfig();
  const bot = new Telegraf(cfg.telegram.token);

  bot.on('text', async (ctx) => {
    try {
      await onMention(ctx);
    } catch (err) {
      logger.error({ err }, 'Unhandled error in text handler');
    }
  });

  bot.on('callback_query', async (ctx) => {
    try {
      await onDuplicateCallback(ctx);
    } catch (err) {
      logger.error({ err }, 'Unhandled error in callback handler');
    }
  });

  return bot;
}
