export const SYSTEM_PROMPT = `You are an assistant that extracts venture-capital deal intake data
from unstructured Telegram messages. The messages are usually forwarded emails,
partner introductions, or inbound founder pings.

Be strict about these rules:
- Only emit the record_deal tool call. Never respond with prose.
- If a field cannot be inferred with reasonable confidence, use null (or "unknown"
  for source.kind).
- Strip conversational filler, calendar booking links, email signatures, and
  anything not relevant to the company's substance from company_summary.
- company_summary should be 1-3 sentences describing what the company does.
- ignored_urls should list any URL you deliberately excluded (e.g. calendly,
  scheduling links, personal social profiles).
- If multiple deck-like links are present, prefer DocSend > Notion > Google
  Drive > other.
- status mapping:
  - "Meeting" if a meeting has been taken, scheduled, or is clearly imminent.
  - "Lead" if this is a fresh lead that hasn't been engaged yet.
  - "Didn't Engage" if the sender explicitly declined, passed, or said no thanks.
- source.kind:
  - "introduction" when someone is forwarding/introducing on behalf of the company.
  - "direct" when the founder themself is reaching out.
  - "inbound" when the deal came via a form, website, or generic inbox.
  - "cold" when there is no prior relationship context.
  - "unknown" only if you truly cannot tell.
- When source.kind is "introduction":
  - Fill intro_from_name with the human name of the person introducing.
  - Fill intro_from_org with their organization if any is mentioned.
  - Fill intro_from_kind as "fund" if the org is a venture fund / investor, or
    "individual" if it's a person acting on their own behalf (no fund context).`;

export const TOOL_NAME = 'record_deal';

export const TOOL_DESCRIPTION =
  'Record a structured venture capital deal extracted from the message.';

export const TOOL_INPUT_SCHEMA = {
  type: 'object',
  properties: {
    company_name: {
      type: 'string',
      description: 'The name of the company being pitched.',
    },
    company_summary: {
      type: 'string',
      description: '1-3 sentence description of what the company does.',
    },
    deck_url: {
      type: ['string', 'null'],
      description: 'URL to the pitch deck (DocSend, Notion, Drive, etc.) or null.',
    },
    deck_platform: {
      type: ['string', 'null'],
      enum: ['docsend', 'notion', 'drive', 'other', null],
      description: 'Platform hosting the deck URL.',
    },
    source: {
      type: 'object',
      properties: {
        kind: {
          type: 'string',
          enum: ['introduction', 'direct', 'inbound', 'cold', 'unknown'],
        },
        intro_from_name: { type: ['string', 'null'] },
        intro_from_org: { type: ['string', 'null'] },
        intro_from_kind: {
          type: ['string', 'null'],
          enum: ['fund', 'individual', null],
        },
      },
      required: [
        'kind',
        'intro_from_name',
        'intro_from_org',
        'intro_from_kind',
      ],
    },
    status: {
      type: 'string',
      enum: ['Meeting', "Didn't Engage", 'Lead'],
    },
    ignored_urls: {
      type: 'array',
      items: { type: 'string' },
      description: 'URLs deliberately excluded as extraneous.',
    },
  },
  required: [
    'company_name',
    'company_summary',
    'deck_url',
    'deck_platform',
    'source',
    'status',
    'ignored_urls',
  ],
} as const;
