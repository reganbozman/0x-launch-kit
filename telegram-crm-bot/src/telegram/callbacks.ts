import { Context } from 'telegraf';
import { Update } from 'telegraf/types';
import { logger } from '../logging';
import {
  applyCreateNewAnyway,
  applyUpdateToExisting,
} from '../pipeline/ingest';
import {
  formatCancelledMessage,
  formatCreatedAnywayMessage,
  formatError,
  formatExpired,
  formatUpdatedMessage,
} from './format';
import { takePending } from './pending';

type CallbackCtx = Context<Update.CallbackQueryUpdate>;

export async function onDuplicateCallback(ctx: CallbackCtx): Promise<void> {
  const query = ctx.callbackQuery;
  const data = 'data' in query ? query.data : undefined;
  if (!data || !data.startsWith('dup:')) return;
  const [, action, token] = data.split(':');
  if (!action || !token) {
    await ctx.answerCbQuery('Malformed action');
    return;
  }

  if (action === 'cancel') {
    takePending(token);
    await ctx.editMessageText(formatCancelledMessage());
    await ctx.answerCbQuery('Cancelled');
    return;
  }

  const pending = takePending(token);
  if (!pending) {
    await ctx.editMessageText(formatExpired());
    await ctx.answerCbQuery('Expired');
    return;
  }

  try {
    if (action === 'update') {
      const res = await applyUpdateToExisting(pending);
      await ctx.editMessageText(formatUpdatedMessage(res.url, res.deckAttached));
      await ctx.answerCbQuery('Updated');
    } else if (action === 'new') {
      const res = await applyCreateNewAnyway(pending);
      await ctx.editMessageText(formatCreatedAnywayMessage(res.url));
      await ctx.answerCbQuery('Created');
    } else {
      await ctx.answerCbQuery('Unknown action');
    }
  } catch (err) {
    logger.error({ err, action }, 'Duplicate callback handling failed');
    await ctx.editMessageText(formatError(err));
    await ctx.answerCbQuery('Error');
  }
}
