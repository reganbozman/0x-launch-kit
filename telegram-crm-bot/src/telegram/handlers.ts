import { Context, Markup } from 'telegraf';
import { Message, MessageEntity, Update } from 'telegraf/types';
import { loadConfig } from '../config';
import { logger } from '../logging';
import { ingest } from '../pipeline/ingest';
import {
  formatCreatedMessage,
  formatDuplicatePrompt,
  formatError,
} from './format';
import { putPending } from './pending';

type MentionContext = Context<Update.MessageUpdate<Message.TextMessage>>;

function isTextMessage(msg: Message): msg is Message.TextMessage {
  return 'text' in msg && typeof (msg as Message.TextMessage).text === 'string';
}

function mentionsBot(
  text: string,
  entities: readonly MessageEntity[] | undefined,
  botUsername: string,
): boolean {
  if (!entities) return false;
  const target = `@${botUsername.toLowerCase()}`;
  return entities.some((e) => {
    if (e.type !== 'mention') return false;
    const fragment = text.substring(e.offset, e.offset + e.length).toLowerCase();
    return fragment === target;
  });
}

function buildForwardContext(msg: Message): string | null {
  const parts: string[] = [];
  const anyMsg = msg as Message & {
    forward_from?: { first_name?: string; last_name?: string; username?: string };
    forward_from_chat?: { title?: string; username?: string };
    forward_sender_name?: string;
    forward_date?: number;
  };
  if (anyMsg.forward_from) {
    const f = anyMsg.forward_from;
    const name = [f.first_name, f.last_name].filter(Boolean).join(' ');
    parts.push(
      `Forwarded from user: ${name}${f.username ? ` (@${f.username})` : ''}`,
    );
  }
  if (anyMsg.forward_from_chat) {
    const c = anyMsg.forward_from_chat;
    parts.push(
      `Forwarded from chat: ${c.title ?? ''}${c.username ? ` (@${c.username})` : ''}`.trim(),
    );
  }
  if (anyMsg.forward_sender_name) {
    parts.push(`Forwarded from hidden user: ${anyMsg.forward_sender_name}`);
  }
  return parts.length ? parts.join('\n') : null;
}

function chatIdMatches(ctx: MentionContext): boolean {
  const allowed = loadConfig().telegram.channelId;
  return String(ctx.chat.id) === allowed;
}

export async function onMention(ctx: MentionContext): Promise<void> {
  const cfg = loadConfig();
  if (!chatIdMatches(ctx)) {
    logger.debug({ chatId: ctx.chat.id }, 'Ignoring message from non-allowlisted chat');
    return;
  }

  const mentionMsg = ctx.message;
  if (!mentionsBot(mentionMsg.text, mentionMsg.entities, cfg.telegram.botUsername)) {
    return;
  }

  const reply = (mentionMsg as Message.TextMessage & { reply_to_message?: Message })
    .reply_to_message;
  const targetMsg: Message = reply ?? mentionMsg;

  const targetText = isTextMessage(targetMsg)
    ? targetMsg.text
    : (targetMsg as Message.CaptionableMessage).caption ?? '';

  if (!targetText.trim()) {
    await ctx.reply('No text found in the message to ingest.', {
      reply_parameters: { message_id: mentionMsg.message_id },
    });
    return;
  }

  const forwardContext = buildForwardContext(targetMsg);
  const rawBlob = [targetText, forwardContext ? `\n[meta]\n${forwardContext}` : '']
    .filter(Boolean)
    .join('');

  try {
    const result = await ingest({
      messageText: targetText,
      forwardContext,
      senderUsername: ctx.from?.username,
      rawBlob,
    });

    if (result.kind === 'created') {
      await ctx.reply(formatCreatedMessage(result), {
        reply_parameters: { message_id: mentionMsg.message_id },
        parse_mode: 'Markdown',
        link_preview_options: { is_disabled: true },
      });
      return;
    }

    const token = putPending(result.pending);
    await ctx.reply(
      formatDuplicatePrompt({
        incoming: result.pending.deal,
        existing: result.existing,
      }),
      {
        reply_parameters: { message_id: mentionMsg.message_id },
        parse_mode: 'Markdown',
        ...Markup.inlineKeyboard([
          [
            Markup.button.callback('Update existing', `dup:update:${token}`),
            Markup.button.callback('Create new anyway', `dup:new:${token}`),
          ],
          [Markup.button.callback('Cancel', `dup:cancel:${token}`)],
        ]),
      },
    );
  } catch (err) {
    logger.error({ err }, 'Ingest failed');
    await ctx.reply(formatError(err), {
      reply_parameters: { message_id: mentionMsg.message_id },
    });
  }
}
