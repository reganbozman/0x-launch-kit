import { DeckPlatform } from './schema';

export function classifyDeckUrl(url: string): DeckPlatform | null {
  let host: string;
  try {
    host = new URL(url).hostname.toLowerCase();
  } catch {
    return null;
  }
  if (host.endsWith('docsend.com')) return 'docsend';
  if (host.endsWith('notion.site') || host.endsWith('notion.so')) return 'notion';
  if (host.endsWith('drive.google.com') || host.endsWith('docs.google.com')) {
    return 'drive';
  }
  return 'other';
}

const URL_REGEX = /(https?:\/\/[^\s<>"')]+)/gi;

export function extractUrls(text: string | null | undefined): string[] {
  if (!text) return [];
  const matches = text.match(URL_REGEX);
  if (!matches) return [];
  return Array.from(new Set(matches.map((u) => u.replace(/[.,;:!?]+$/, ''))));
}
