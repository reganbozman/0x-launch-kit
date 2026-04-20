# Telegram CRM Bot

Telegram bot that ingests forwarded deal messages from a specified Telegram
channel, structures them with Claude, and writes them into an Airtable CRM base.

## How it works

1. A user forwards a deal into the configured Telegram channel.
2. The user @-mentions the bot — either in the forwarded message itself, or as
   a reply to a forwarded message.
3. The bot gathers the target message (the replied-to message when mentioned in
   a reply, otherwise the mention message), plus forward metadata.
4. Claude is invoked with a `record_deal` tool whose schema forces structured
   output (`company_name`, `company_summary`, `deck_url`, `status`, `source`, …).
5. If a DocSend or Notion deck is present, the bot converts it to PDF via the
   configured third-party service and attaches it to the Airtable record.
6. The `Companies` table is checked for an existing row with the same name. If
   found, the bot replies with an inline keyboard offering *Update existing*,
   *Create new anyway*, or *Cancel*. Otherwise a new record is created.
7. The `Source` field is populated with a link to a `Funds` or `Contacts`
   record, creating a `Contacts` row if needed.
8. The bot replies in-thread with the Airtable record URL.

## Project layout

```
src/
  index.ts              entrypoint
  config.ts             env-driven typed config
  logging.ts, errors.ts

  telegram/             bot setup, mention handler, inline-button callbacks,
                        in-memory TTL store for pending duplicate decisions,
                        reply formatters
  extractor/            Claude tool-use extractor, Zod schema, URL classifier
  deck/                 DeckFetcher interface + docsend2pdf implementation
  airtable/             base client, Companies/Contacts/Funds/Attachments
                        helpers, telegram→airtable user map
  pipeline/             orchestration (ingest) + source resolution
```

## Setup

```sh
cd telegram-crm-bot
yarn install
cp .env.example .env              # fill in secrets
cp config/user-map.example.json config/user-map.json
```

Required environment variables are listed in `.env.example`. Override any
Airtable table/field names there if your base uses different labels.

The user map maps a Telegram username (without the leading `@`) to an Airtable
user record so that the `Owner` field is set to whoever sent the message:

```json
{
  "alice_tg": { "airtableUserId": "usrXXXX", "email": "alice@example.com" }
}
```

## Run

```sh
yarn dev          # ts-node-dev, long-polling
yarn build        # emit to dist/
yarn start        # node dist/index.js
```

## Notes

- **Trigger:** the bot only reacts when it is explicitly @-mentioned in a
  message whose chat id matches `TELEGRAM_CHANNEL_ID`.
- **Duplicate prompt state** is kept in-process with a 15-minute TTL. If you
  run multiple instances, swap `src/telegram/pending.ts` for a Redis-backed
  implementation.
- **Deck capture** is behind a `DeckFetcher` interface. The default
  implementation expects a docsend2pdf-compatible JSON POST endpoint (`{ url }`
  → PDF body) and is configurable via `DOCSEND2PDF_ENDPOINT` /
  `DOCSEND2PDF_API_KEY`.
- **Airtable attachments** are uploaded via the
  `https://content.airtable.com/v0/{baseId}/{recordId}/{fieldId}/uploadAttachment`
  endpoint; no external hosting is required.
