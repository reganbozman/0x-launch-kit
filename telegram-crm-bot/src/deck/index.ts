import { loadConfig } from '../config';
import { DocSend2PdfFetcher } from './docsend2pdf';
import { DeckFetcher, FetchedDeck } from './types';

let fetcher: DeckFetcher | null = null;

export function getDeckFetcher(): DeckFetcher {
  if (fetcher) return fetcher;
  const kind = loadConfig().deck.fetcher;
  switch (kind) {
    case 'docsend2pdf':
      fetcher = new DocSend2PdfFetcher();
      return fetcher;
    default:
      throw new Error(`Unknown DECK_FETCHER: ${kind}`);
  }
}

export async function maybeFetchDeck(
  url: string | null,
): Promise<FetchedDeck | null> {
  if (!url) return null;
  const f = getDeckFetcher();
  if (!f.supports(url)) return null;
  return f.fetch(url);
}

export type { FetchedDeck } from './types';
