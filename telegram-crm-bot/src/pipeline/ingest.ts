import { attachDeckToRecord } from '../airtable/attachments';
import {
  CompanyRecord,
  createCompany,
  findByName,
  recordUrl,
  updateCompany,
} from '../airtable/companies';
import { resolveOwner } from '../airtable/users';
import { loadConfig } from '../config';
import { maybeFetchDeck } from '../deck';
import { FetchedDeck } from '../deck/types';
import { DeckFetchError } from '../errors';
import { extractDeal, ExtractInput } from '../extractor/claude';
import { extractUrls } from '../extractor/urls';
import { Deal } from '../extractor/schema';
import { logger } from '../logging';
import { resolveSource } from './resolveSource';

export interface IngestInput {
  messageText: string;
  forwardContext: string | null;
  senderUsername: string | undefined;
  rawBlob: string;
}

export interface PendingDeal {
  deal: Deal;
  deck: FetchedDeck | null;
  ownerAirtableUserId: string;
  sourceLinkedRecordIds: string[];
  sourceNote: string | null;
  rawBlob: string;
  duplicate: CompanyRecord;
}

export type IngestResult =
  | { kind: 'duplicate'; existing: CompanyRecord; pending: PendingDeal }
  | {
      kind: 'created';
      recordId: string;
      url: string;
      deal: Deal;
      deckAttached: boolean;
      deckError: string | null;
      sourceNote: string | null;
    };

export async function ingest(input: IngestInput): Promise<IngestResult> {
  const owner = resolveOwner(input.senderUsername);

  const extractInput: ExtractInput = {
    messageText: input.messageText,
    forwardContext: input.forwardContext,
    urls: extractUrls(
      `${input.messageText}\n${input.forwardContext ?? ''}`,
    ),
  };
  const deal = await extractDeal(extractInput);
  logger.info({ company: deal.company_name, status: deal.status }, 'Extracted deal');

  let deck: FetchedDeck | null = null;
  let deckError: string | null = null;
  try {
    deck = await maybeFetchDeck(deal.deck_url);
  } catch (err) {
    if (err instanceof DeckFetchError) {
      deckError = err.message;
      logger.warn({ err: err.message }, 'Deck fetch failed; continuing without deck');
    } else {
      throw err;
    }
  }

  const duplicate = await findByName(deal.company_name);
  const { linkedRecordIds, note: sourceNote } = await resolveSource(deal.source);

  if (duplicate) {
    return {
      kind: 'duplicate',
      existing: duplicate,
      pending: {
        deal,
        deck,
        ownerAirtableUserId: owner.airtableUserId,
        sourceLinkedRecordIds: linkedRecordIds,
        sourceNote,
        rawBlob: input.rawBlob,
        duplicate,
      },
    };
  }

  const recordId = await createNewCompany(
    deal,
    owner.airtableUserId,
    linkedRecordIds,
    input.rawBlob,
    deck,
  );

  return {
    kind: 'created',
    recordId,
    url: recordUrl(recordId),
    deal,
    deckAttached: deck !== null,
    deckError,
    sourceNote,
  };
}

export async function createNewCompany(
  deal: Deal,
  ownerAirtableUserId: string,
  sourceLinkedRecordIds: string[],
  rawBlob: string,
  deck: FetchedDeck | null,
): Promise<string> {
  const recordId = await createCompany({
    companyName: deal.company_name,
    summary: deal.company_summary,
    ownerAirtableUserId,
    status: deal.status,
    sourceLinkedRecordIds,
    rawMessage: rawBlob,
  });
  if (deck) {
    const field = loadConfig().airtable.fields.deck;
    await attachDeckToRecord(recordId, field, deck);
  }
  return recordId;
}

export async function applyUpdateToExisting(
  pending: PendingDeal,
): Promise<{ recordId: string; url: string; deckAttached: boolean }> {
  await updateCompany({
    recordId: pending.duplicate.id,
    summary: pending.deal.company_summary,
    status: pending.deal.status,
    sourceLinkedRecordIds: pending.sourceLinkedRecordIds.length
      ? pending.sourceLinkedRecordIds
      : undefined,
    rawMessage: pending.rawBlob,
  });
  let deckAttached = false;
  if (pending.deck) {
    const field = loadConfig().airtable.fields.deck;
    await attachDeckToRecord(pending.duplicate.id, field, pending.deck);
    deckAttached = true;
  }
  return {
    recordId: pending.duplicate.id,
    url: recordUrl(pending.duplicate.id),
    deckAttached,
  };
}

export async function applyCreateNewAnyway(
  pending: PendingDeal,
): Promise<{ recordId: string; url: string; deckAttached: boolean }> {
  const recordId = await createNewCompany(
    pending.deal,
    pending.ownerAirtableUserId,
    pending.sourceLinkedRecordIds,
    pending.rawBlob,
    pending.deck,
  );
  return {
    recordId,
    url: recordUrl(recordId),
    deckAttached: pending.deck !== null,
  };
}
