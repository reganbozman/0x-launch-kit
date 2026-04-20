import { loadConfig } from '../config';
import { DeckFetchError } from '../errors';
import { classifyDeckUrl } from '../extractor/urls';
import { DeckFetcher, FetchedDeck } from './types';

export class DocSend2PdfFetcher implements DeckFetcher {
  supports(url: string): boolean {
    const platform = classifyDeckUrl(url);
    return platform === 'docsend' || platform === 'notion';
  }

  async fetch(url: string): Promise<FetchedDeck> {
    const { docsend2pdfApiKey, docsend2pdfEndpoint } = loadConfig().deck;
    if (!docsend2pdfApiKey) {
      throw new DeckFetchError(
        'DOCSEND2PDF_API_KEY is not configured; cannot fetch deck.',
      );
    }

    const response = await fetch(docsend2pdfEndpoint, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${docsend2pdfApiKey}`,
      },
      body: JSON.stringify({ url }),
    });

    if (!response.ok) {
      const body = await response.text().catch(() => '');
      throw new DeckFetchError(
        `Deck conversion failed (${response.status}): ${body.slice(0, 200)}`,
      );
    }

    const buffer = Buffer.from(await response.arrayBuffer());
    const filename = deriveFilename(url);
    return {
      filename,
      contentType: 'application/pdf',
      data: buffer,
    };
  }
}

function deriveFilename(url: string): string {
  try {
    const u = new URL(url);
    const slug = u.pathname.split('/').filter(Boolean).pop() ?? 'deck';
    return `${slug.replace(/[^a-zA-Z0-9-_]/g, '_')}.pdf`;
  } catch {
    return 'deck.pdf';
  }
}
