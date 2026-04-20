import * as dotenv from 'dotenv';

dotenv.config();

function required(name: string): string {
  const value = process.env[name];
  if (!value || value.trim() === '') {
    throw new Error(`Missing required env var: ${name}`);
  }
  return value;
}

function optional(name: string, fallback: string): string {
  const value = process.env[name];
  return value && value.trim() !== '' ? value : fallback;
}

export interface Config {
  telegram: {
    token: string;
    botUsername: string;
    channelId: string;
  };
  anthropic: {
    apiKey: string;
    model: string;
  };
  airtable: {
    apiKey: string;
    baseId: string;
    tables: {
      companies: string;
      contacts: string;
      funds: string;
    };
    fields: {
      companyName: string;
      owner: string;
      summary: string;
      source: string;
      status: string;
      deck: string;
      raw: string;
      contactName: string;
      fundName: string;
    };
  };
  deck: {
    fetcher: string;
    docsend2pdfApiKey: string;
    docsend2pdfEndpoint: string;
  };
  userMapPath: string;
  logLevel: string;
}

let cached: Config | null = null;

export function loadConfig(): Config {
  if (cached) return cached;
  cached = {
    telegram: {
      token: required('TELEGRAM_BOT_TOKEN'),
      botUsername: required('TELEGRAM_BOT_USERNAME').replace(/^@/, ''),
      channelId: required('TELEGRAM_CHANNEL_ID'),
    },
    anthropic: {
      apiKey: required('ANTHROPIC_API_KEY'),
      model: optional('ANTHROPIC_MODEL', 'claude-sonnet-4-6'),
    },
    airtable: {
      apiKey: required('AIRTABLE_API_KEY'),
      baseId: required('AIRTABLE_BASE_ID'),
      tables: {
        companies: optional('AIRTABLE_TABLE_COMPANIES', 'Companies'),
        contacts: optional('AIRTABLE_TABLE_CONTACTS', 'Contacts'),
        funds: optional('AIRTABLE_TABLE_FUNDS', 'Funds'),
      },
      fields: {
        companyName: optional('AIRTABLE_FIELD_COMPANY_NAME', 'Company Name'),
        owner: optional('AIRTABLE_FIELD_OWNER', 'Owner'),
        summary: optional('AIRTABLE_FIELD_SUMMARY', 'Summary'),
        source: optional('AIRTABLE_FIELD_SOURCE', 'Source'),
        status: optional('AIRTABLE_FIELD_STATUS', 'Status'),
        deck: optional('AIRTABLE_FIELD_DECK', 'Deck'),
        raw: optional('AIRTABLE_FIELD_RAW', 'Raw Message'),
        contactName: optional('AIRTABLE_FIELD_CONTACT_NAME', 'Name'),
        fundName: optional('AIRTABLE_FIELD_FUND_NAME', 'Name'),
      },
    },
    deck: {
      fetcher: optional('DECK_FETCHER', 'docsend2pdf'),
      docsend2pdfApiKey: optional('DOCSEND2PDF_API_KEY', ''),
      docsend2pdfEndpoint: optional(
        'DOCSEND2PDF_ENDPOINT',
        'https://docsend2pdf.com/api/convert',
      ),
    },
    userMapPath: optional('USER_MAP_PATH', './config/user-map.json'),
    logLevel: optional('LOG_LEVEL', 'info'),
  };
  return cached;
}
