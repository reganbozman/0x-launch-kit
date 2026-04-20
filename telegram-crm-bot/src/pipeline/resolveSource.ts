import { findOrCreateContact } from '../airtable/contacts';
import { findFundByName } from '../airtable/funds';
import { logger } from '../logging';
import { Source } from '../extractor/schema';

export interface ResolvedSource {
  linkedRecordIds: string[];
  note: string | null;
}

export async function resolveSource(source: Source): Promise<ResolvedSource> {
  if (source.kind !== 'introduction') {
    return { linkedRecordIds: [], note: null };
  }

  const name = source.intro_from_name?.trim();
  if (!name) return { linkedRecordIds: [], note: null };

  if (source.intro_from_kind === 'fund') {
    const org = source.intro_from_org?.trim() || name;
    const fundId = await findFundByName(org);
    if (fundId) return { linkedRecordIds: [fundId], note: null };
    logger.info({ org }, 'Unknown fund; falling back to Contact');
    const contactId = await findOrCreateContact(name);
    return {
      linkedRecordIds: [contactId],
      note: `Fund "${org}" not found in Funds table; linked intro-er as a Contact instead.`,
    };
  }

  if (source.intro_from_kind === 'individual') {
    const contactId = await findOrCreateContact(name);
    return { linkedRecordIds: [contactId], note: null };
  }

  const contactId = await findOrCreateContact(name);
  return {
    linkedRecordIds: [contactId],
    note: 'Intro-er kind was ambiguous; linked as Contact.',
  };
}
