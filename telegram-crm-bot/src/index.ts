import { loadConfig } from './config';
import { logger } from './logging';
import { buildBot } from './telegram/bot';

async function main(): Promise<void> {
  loadConfig();
  const bot = buildBot();

  process.once('SIGINT', () => bot.stop('SIGINT'));
  process.once('SIGTERM', () => bot.stop('SIGTERM'));

  logger.info('Starting bot (long-polling)');
  await bot.launch();
}

main().catch((err) => {
  logger.error({ err }, 'Fatal error during startup');
  process.exit(1);
});
