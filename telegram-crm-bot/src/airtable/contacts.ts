import { loadConfig } from '../config';
import { AirtableError } from '../errors';
import { escapeFormulaString, getBase } from './client';

export async function findContactByName(name: string): Promise<string | null> {
  const cfg = loadConfig();
  const field = cfg.airtable.fields.contactName;
  const formula = `LOWER({${field}}) = LOWER('${escapeFormulaString(name)}')`;
  try {
    const records = await getBase()(cfg.airtable.tables.contacts)
      .select({ filterByFormula: formula, maxRecords: 1 })
      .firstPage();
    return records[0]?.id ?? null;
  } catch (err) {
    throw new AirtableError('Failed to query Contacts table', err);
  }
}

export async function createContact(name: string): Promise<string> {
  const cfg = loadConfig();
  const field = cfg.airtable.fields.contactName;
  try {
    const [record] = await getBase()(cfg.airtable.tables.contacts).create([
      { fields: { [field]: name } },
    ]);
    return record.getId();
  } catch (err) {
    throw new AirtableError('Failed to create Contact record', err);
  }
}

export async function findOrCreateContact(name: string): Promise<string> {
  const existing = await findContactByName(name);
  if (existing) return existing;
  return createContact(name);
}
