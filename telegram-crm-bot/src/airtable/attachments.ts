import { loadConfig } from '../config';
import { AirtableError } from '../errors';
import { logger } from '../logging';
import { FetchedDeck } from '../deck/types';

export async function attachDeckToRecord(
  recordId: string,
  fieldName: string,
  deck: FetchedDeck,
): Promise<void> {
  const cfg = loadConfig();
  const endpoint = `https://content.airtable.com/v0/${cfg.airtable.baseId}/${recordId}/${encodeURIComponent(fieldName)}/uploadAttachment`;

  const body = {
    contentType: deck.contentType,
    file: deck.data.toString('base64'),
    filename: deck.filename,
  };

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      authorization: `Bearer ${cfg.airtable.apiKey}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    logger.error(
      { status: response.status, body: text.slice(0, 500) },
      'Airtable attachment upload failed',
    );
    throw new AirtableError(
      `Attachment upload failed (${response.status}): ${text.slice(0, 200)}`,
    );
  }
}
