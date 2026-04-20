import { loadConfig } from '../config';
import { AirtableError } from '../errors';
import { escapeFormulaString, getBase } from './client';

export async function findFundByName(name: string): Promise<string | null> {
  const cfg = loadConfig();
  const field = cfg.airtable.fields.fundName;
  const formula = `LOWER({${field}}) = LOWER('${escapeFormulaString(name)}')`;
  try {
    const records = await getBase()(cfg.airtable.tables.funds)
      .select({ filterByFormula: formula, maxRecords: 1 })
      .firstPage();
    return records[0]?.id ?? null;
  } catch (err) {
    throw new AirtableError('Failed to query Funds table', err);
  }
}
