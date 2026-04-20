export class ExtractionError extends Error {
  constructor(message: string, readonly cause?: unknown) {
    super(message);
    this.name = 'ExtractionError';
  }
}

export class AirtableError extends Error {
  constructor(message: string, readonly cause?: unknown) {
    super(message);
    this.name = 'AirtableError';
  }
}

export class DeckFetchError extends Error {
  constructor(message: string, readonly cause?: unknown) {
    super(message);
    this.name = 'DeckFetchError';
  }
}

export class UnknownOwnerError extends Error {
  constructor(username: string | undefined) {
    super(
      username
        ? `No Airtable user mapped for Telegram username @${username}`
        : 'Telegram message has no username; cannot resolve Owner',
    );
    this.name = 'UnknownOwnerError';
  }
}
