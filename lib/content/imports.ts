import 'server-only';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import { validate } from './schema';

const startMarker = '<!-- begin-content-flag -->';
const endMarker = '<!-- end-content-flag -->';
export const hash = (text: string) =>
  createHash('sha256').update(text.replace(/\r\n/g, '\n')).digest('hex');

export function parseImportSource(source: string) {
  const match = source.match(/^felixludos\/Games\/(main)\/(.+)$/);
  if (!match)
    throw new Error(`Import is outside the allowed felixludos/Games/main source: ${source}`);
  const file = match[2];
  const decoded = decodeURIComponent(file);
  if (
    /[\\?#\r\n]/.test(decoded) ||
    decoded.split('/').some((part) => part === '..' || part === '.' || !part)
  ) {
    throw new Error(`Invalid import path: ${source}`);
  }
  return { owner: 'felixludos', repo: 'Games', ref: match[1], file };
}

export function extractImport(source: string) {
  if (source.split(startMarker).length !== 2 || source.split(endMarker).length !== 2) {
    throw new Error('Import requires exactly one begin-content-flag and end-content-flag');
  }
  const start = source.indexOf(startMarker) + startMarker.length;
  const end = source.indexOf(endMarker);
  if (end <= start) throw new Error('Import markers are reversed or empty');
  const fragment = source.slice(start, end).trim();
  if (!fragment) throw new Error('Imported Markdown is empty');
  return fragment + '\n';
}

const snapshotSchema = z
  .object({
    source: z.string(),
    revision: z.string().regex(/^[a-f\d]{40}$/),
    sha256: z.string().regex(/^[a-f\d]{64}$/),
    file: z.string().regex(/^[a-z0-9_-]+\.md$/),
    syncedAt: z.string().datetime(),
  })
  .strict();
const lockSchema = z.object({ version: z.literal(1), imports: z.array(snapshotSchema) }).strict();
export type ImportSnapshot = z.infer<typeof snapshotSchema>;

export function loadImport(source: string, root: string) {
  const parsed = parseImportSource(source);
  const lockFile = path.join(root, 'content/_imports/lock.json');
  const lock = validate(lockSchema, JSON.parse(readFileSync(lockFile, 'utf8')), lockFile);
  const entries = lock.imports.filter((entry) => entry.source === source);
  if (entries.length !== 1)
    throw new Error(`Expected one locked snapshot for ${source}; run npm run content:sync`);
  const entry = entries[0];
  const body = readFileSync(path.join(root, 'content/_imports', entry.file), 'utf8').replace(
    /\r\n/g,
    '\n',
  );
  if (!body.trim() || hash(body) !== entry.sha256)
    throw new Error(`Snapshot integrity check failed: ${entry.file}`);
  return {
    body,
    revision: entry.revision,
    pageBase: `https://github.com/${parsed.owner}/${parsed.repo}/blob/${entry.revision}/${parsed.file}`,
    imageBase: `https://raw.githubusercontent.com/${parsed.owner}/${parsed.repo}/${entry.revision}/${parsed.file}`,
  };
}
