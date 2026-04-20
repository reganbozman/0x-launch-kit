import { CompanyRecord } from '../airtable/companies';
import { Deal } from '../extractor/schema';

export function formatCreatedMessage(args: {
  deal: Deal;
  url: string;
  deckAttached: boolean;
  deckError: string | null;
  sourceNote: string | null;
}): string {
  const lines = [
    `Saved *${escape(args.deal.company_name)}* to Airtable.`,
    `Status: ${escape(args.deal.status)}`,
    `Source: ${formatSource(args.deal)}`,
    `Deck: ${args.deckAttached ? 'attached' : args.deckError ? `skipped (${escape(args.deckError)})` : 'none'}`,
    '',
    args.url,
  ];
  if (args.sourceNote) lines.push(`Note: ${escape(args.sourceNote)}`);
  return lines.join('\n');
}

export function formatDuplicatePrompt(args: {
  incoming: Deal;
  existing: CompanyRecord;
}): string {
  return [
    `Possible duplicate for *${escape(args.incoming.company_name)}*.`,
    '',
    'Existing record:',
    `• Name: ${escape(args.existing.name)}`,
    `• Owner: ${escape(args.existing.owner ?? 'unknown')}`,
    `• Status: ${escape(args.existing.status ?? 'unknown')}`,
    args.existing.summary
      ? `• Summary: ${escape(truncate(args.existing.summary, 200))}`
      : '• Summary: (none)',
    '',
    'Incoming:',
    `• Status: ${escape(args.incoming.status)}`,
    `• Source: ${formatSource(args.incoming)}`,
    '',
    'How should we handle this?',
  ].join('\n');
}

export function formatUpdatedMessage(url: string, deckAttached: boolean): string {
  return `Updated existing record.\nDeck: ${deckAttached ? 'attached' : 'unchanged'}\n${url}`;
}

export function formatCreatedAnywayMessage(url: string): string {
  return `Created a new record (skipped dedup).\n${url}`;
}

export function formatCancelledMessage(): string {
  return 'Cancelled. No changes written.';
}

export function formatExpired(): string {
  return 'This duplicate prompt has expired. Re-send the deal to try again.';
}

export function formatError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  return `Could not process deal: ${escape(msg)}`;
}

function formatSource(deal: Deal): string {
  const s = deal.source;
  if (s.kind !== 'introduction') return s.kind;
  const who = s.intro_from_name ?? 'unknown';
  const org = s.intro_from_org ? ` (${s.intro_from_org})` : '';
  const kind = s.intro_from_kind ? ` [${s.intro_from_kind}]` : '';
  return `introduction from ${who}${org}${kind}`;
}

function truncate(s: string, n: number): string {
  return s.length <= n ? s : `${s.slice(0, n - 1)}…`;
}

function escape(s: string): string {
  return s.replace(/[*_`[\]]/g, (c) => `\\${c}`);
}
