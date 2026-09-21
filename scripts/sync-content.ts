import { mkdirSync, writeFileSync, renameSync } from 'node:fs';
import { readFileSync } from 'node:fs';
import { parseFrontMatter, parseYaml, validate, manifestSchema } from '../lib/content/schema';
import {
  extractImport,
  hash,
  parseImportSource,
  type ImportSnapshot,
} from '../lib/content/imports';

async function download(url: string): Promise<string> {
  const response = await fetch(url, {
    redirect: 'error',
    signal: AbortSignal.timeout(20000),
    headers: { 'User-Agent': 'felixludos-homepage-content-sync' },
  });
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  if (Number(response.headers.get('content-length')) > 1_000_000)
    throw new Error('Import exceeds size limit');
  const reader = response.body!.getReader();
  const chunks: Uint8Array[] = [];
  let bytes = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    bytes += value.length;
    if (bytes > 1_000_000) {
      await reader.cancel();
      throw new Error('Import exceeds size limit');
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString('utf8').replace(/\r\n/g, '\n');
}

const manifest = validate(
  manifestSchema,
  parseYaml(readFileSync('content/_toc.yaml', 'utf8'), 'content/_toc.yaml'),
  'content/_toc.yaml',
);
const sources = new Set<string>();
for (const [section, gallery] of Object.entries(manifest)) {
  for (const [slug, entry] of Object.entries(gallery.posts)) {
    const file = `content/${section}/${entry.filename || slug}.md`;
    const { data } = parseFrontMatter(readFileSync(file, 'utf8'), file);
    if (data.markdown) sources.add(String(data.markdown));
  }
}
// Resolve the revision once so all fragments are from the same upstream tree.
const { sha: revision } = JSON.parse(
  await download('https://api.github.com/repos/felixludos/Games/commits/main'),
);
if (!/^[a-f\d]{40}$/.test(revision)) throw new Error('Invalid upstream revision');
const snapshots: { entry: ImportSnapshot; body: string }[] = [];
for (const source of [...sources].sort()) {
  const { owner, repo, file } = parseImportSource(source);
  const body = extractImport(
    await download(`https://raw.githubusercontent.com/${owner}/${repo}/${revision}/${file}`),
  );
  const digest = hash(body);
  snapshots.push({
    body,
    entry: {
      source,
      revision,
      sha256: digest,
      file: `${digest}.md`,
      syncedAt: new Date().toISOString(),
    },
  });
}
// No existing snapshot/lock is modified until every download has passed validation.
mkdirSync('content/_imports', { recursive: true });
for (const snapshot of snapshots)
  writeFileSync(`content/_imports/${snapshot.entry.file}`, snapshot.body);
writeFileSync(
  'content/_imports/lock.json.tmp',
  JSON.stringify({ version: 1, imports: snapshots.map(({ entry }) => entry) }, null, 2) + '\n',
);
renameSync('content/_imports/lock.json.tmp', 'content/_imports/lock.json');
console.log(
  `Saved ${snapshots.length} imports at ${revision}. Review and commit the snapshot changes.`,
);
