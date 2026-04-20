import * as fs from 'fs';
import * as path from 'path';
import { loadConfig } from '../config';
import { UnknownOwnerError } from '../errors';
import { logger } from '../logging';

export interface AirtableUser {
  airtableUserId: string;
  email: string;
}

type UserMap = Record<string, AirtableUser>;

let cache: UserMap | null = null;

function load(): UserMap {
  if (cache) return cache;
  const cfg = loadConfig();
  const resolved = path.isAbsolute(cfg.userMapPath)
    ? cfg.userMapPath
    : path.resolve(process.cwd(), cfg.userMapPath);
  if (!fs.existsSync(resolved)) {
    logger.warn({ path: resolved }, 'User map file not found; owner lookups will fail');
    cache = {};
    return cache;
  }
  const raw = fs.readFileSync(resolved, 'utf8');
  const parsed = JSON.parse(raw) as UserMap;
  cache = Object.fromEntries(
    Object.entries(parsed).map(([k, v]) => [k.toLowerCase(), v]),
  );
  return cache;
}

export function resolveOwner(telegramUsername: string | undefined): AirtableUser {
  if (!telegramUsername) throw new UnknownOwnerError(undefined);
  const map = load();
  const entry = map[telegramUsername.toLowerCase()];
  if (!entry) throw new UnknownOwnerError(telegramUsername);
  return entry;
}
