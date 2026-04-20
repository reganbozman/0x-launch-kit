export interface FetchedDeck {
  filename: string;
  contentType: string;
  data: Buffer;
}

export interface DeckFetcher {
  supports(url: string): boolean;
  fetch(url: string): Promise<FetchedDeck>;
}
