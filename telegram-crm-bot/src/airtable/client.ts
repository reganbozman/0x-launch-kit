import Airtable from 'airtable';
import { loadConfig } from '../config';

let base: Airtable.Base | null = null;

export function getBase(): Airtable.Base {
  if (base) return base;
  const cfg = loadConfig();
  base = new Airtable({ apiKey: cfg.airtable.apiKey }).base(cfg.airtable.baseId);
  return base;
}

export function escapeFormulaString(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}
