import Airtable from 'airtable';
import { FieldSet } from 'airtable/lib/field_set';
import { loadConfig } from '../config';
import { AirtableError } from '../errors';
import { escapeFormulaString, getBase } from './client';

export interface CompanyRecord {
  id: string;
  name: string;
  status: string | null;
  owner: string | null;
  summary: string | null;
  updatedAt: string | null;
}

export async function findByName(
  name: string,
): Promise<CompanyRecord | null> {
  const cfg = loadConfig();
  const fieldName = cfg.airtable.fields.companyName;
  const formula = `LOWER({${fieldName}}) = LOWER('${escapeFormulaString(name)}')`;

  try {
    const records = await getBase()(cfg.airtable.tables.companies)
      .select({ filterByFormula: formula, maxRecords: 1 })
      .firstPage();
    if (records.length === 0) return null;
    const r = records[0];
    const fields = cfg.airtable.fields;
    return {
      id: r.id,
      name: String(r.get(fields.companyName) ?? ''),
      status: (r.get(fields.status) as string | undefined) ?? null,
      owner: ownerLabel(r.get(fields.owner)),
      summary: (r.get(fields.summary) as string | undefined) ?? null,
      updatedAt: (r as unknown as { _rawJson?: { createdTime?: string } })
        ._rawJson?.createdTime ?? null,
    };
  } catch (err) {
    throw new AirtableError('Failed to query Companies table', err);
  }
}

export interface CreateCompanyInput {
  companyName: string;
  summary: string;
  ownerAirtableUserId: string;
  status: string;
  sourceLinkedRecordIds: string[];
  rawMessage: string;
}

export async function createCompany(
  input: CreateCompanyInput,
): Promise<string> {
  const cfg = loadConfig();
  const f = cfg.airtable.fields;
  const fields = {
    [f.companyName]: input.companyName,
    [f.summary]: input.summary,
    [f.owner]: { id: input.ownerAirtableUserId },
    [f.status]: input.status,
    [f.source]: input.sourceLinkedRecordIds,
    [f.raw]: input.rawMessage,
  } as unknown as Partial<FieldSet>;
  try {
    const records = (await getBase()(cfg.airtable.tables.companies).create([
      { fields },
    ])) as Airtable.Records<FieldSet>;
    return records[0].getId();
  } catch (err) {
    throw new AirtableError('Failed to create Company record', err);
  }
}

export interface UpdateCompanyInput {
  recordId: string;
  summary?: string;
  status?: string;
  sourceLinkedRecordIds?: string[];
  rawMessage?: string;
}

export async function updateCompany(input: UpdateCompanyInput): Promise<void> {
  const cfg = loadConfig();
  const f = cfg.airtable.fields;
  const fields: Partial<FieldSet> = {};
  if (input.summary !== undefined) fields[f.summary] = input.summary;
  if (input.status !== undefined) fields[f.status] = input.status;
  if (input.sourceLinkedRecordIds !== undefined) {
    fields[f.source] = input.sourceLinkedRecordIds;
  }
  if (input.rawMessage !== undefined) fields[f.raw] = input.rawMessage;

  try {
    await getBase()(cfg.airtable.tables.companies).update([
      { id: input.recordId, fields },
    ]);
  } catch (err) {
    throw new AirtableError('Failed to update Company record', err);
  }
}

export function recordUrl(recordId: string): string {
  const cfg = loadConfig();
  return `https://airtable.com/${cfg.airtable.baseId}/${encodeURIComponent(
    cfg.airtable.tables.companies,
  )}/${recordId}`;
}

function ownerLabel(value: unknown): string | null {
  if (!value) return null;
  if (typeof value === 'string') return value;
  if (typeof value === 'object' && value !== null) {
    const obj = value as { name?: string; email?: string; id?: string };
    return obj.name ?? obj.email ?? obj.id ?? null;
  }
  return null;
}
