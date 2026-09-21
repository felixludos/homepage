import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { getSiteContent } from '../lib/content/loader';
import { extractImport, hash, parseImportSource } from '../lib/content/imports';
import { isoDate, parseFrontMatter, parseYaml, postSchema } from '../lib/content/schema';
import { formatDate } from '../lib/dates';

const baseline = JSON.parse(readFileSync('tests/fixtures/legacy-site.json', 'utf8'));

test('publication, aliases, order, prose and historical dates match the legacy baseline without network', () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = () => {
    throw new Error('Content loading must not use the network');
  };
  try {
    const content = getSiteContent();
    assert.deepEqual(content.routes, baseline.routes);
    assert.deepEqual(content.aliases, baseline.aliases);
    for (const gallery of content.galleries) {
      assert.deepEqual(
        gallery.posts.map((post) => post.slug),
        baseline.galleries[gallery.section].map((post: { slug: string }) => post.slug),
      );
    }
    for (const post of content.posts) {
      const old = baseline.posts[`${post.section}/${post.slug}`];
      assert.equal(hash(post.body.replace(/^\n+/, '').trimEnd()), old.bodyHash, post.source);
      assert.equal(post.updated, old.lastEdited, post.source);
      for (const [field, value] of Object.entries(old.metadata)) {
        if (field.startsWith('#')) continue; // The legacy parser incorrectly treated comments as fields.
        if (post.slug === 'jaccuse' && field === 'repo') {
          assert.equal(post.metadata.repo, "felixludos/Games/tree/main/J'Accuse");
        } else {
          assert.equal(
            post.metadata[field as keyof typeof post.metadata],
            value,
            `${post.source}: ${field}`,
          );
        }
      }
      assert.equal(baseline.excluded.includes(post.source), false);
    }
    const imports = content.posts.filter((post) => post.imported);
    assert.equal(imports.length, 4);
    assert.equal(new Set(imports.map((post) => post.imported!.revision)).size, 1);
    for (const post of imports) assert.ok(post.imported!.body.length > 100);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('real YAML preserves quotes, colons, Unicode and body delimiters on CRLF input', () => {
  const parsed = parseFrontMatter(
    '---\r\ntitle: "À test: yes"\r\ndescription: "It\'s useful"\r\n---\r\nBody\r\n---\r\nMore',
    'fixture.md',
  );
  assert.equal(parsed.data.title, 'À test: yes');
  assert.equal(parsed.data.description, "It's useful");
  assert.equal(parsed.body, 'Body\n---\nMore');
  assert.deepEqual(parseFrontMatter('Intro\n---\ntitle: prose\n---', 'fixture.md').data, {});
  assert.throws(() => parseYaml('title: first\ntitle: second', 'duplicate.yaml'), /duplicate.yaml/);
});

test('schema rejects ambiguous, unsafe and unknown published metadata', () => {
  const valid = { title: '[This website]', description: 'Description', arxiv: '2106.16091' };
  assert.equal(postSchema.safeParse(valid).success, true);
  for (const update of [
    { title: ['This website'] },
    { arxiv: 2106.16091 },
    { url: 'javascript:alert(1)' },
    { cover: '/assets/../private.png' },
    { level: 'typo' },
    { link: 'https://example.com' },
    { repo: '../secret' },
  ]) {
    assert.equal(postSchema.safeParse({ ...valid, ...update }).success, false);
  }
});

test('dates are real calendar dates with deterministic formatting', () => {
  assert.equal(isoDate.safeParse('2024-02-29').success, true);
  assert.equal(isoDate.safeParse('2025-02-29').success, false);
  assert.equal(isoDate.safeParse('Fall 2023').success, false);
  assert.equal(formatDate('2025-01-01'), '1 Jan 2025');
  assert.equal(formatDate(), '');
});

test('imports require a permitted source and one correctly ordered nonempty fragment', () => {
  assert.equal(
    parseImportSource('felixludos/Games/main/Mystic%20Dialogue/Mystic%20Dialogue.md').file,
    'Mystic%20Dialogue/Mystic%20Dialogue.md',
  );
  for (const source of [
    'other/Games/main/rules.md',
    'felixludos/Games/main/%2e%2e/private',
    'felixludos/Games/main/a?token=1',
  ]) {
    assert.throws(() => parseImportSource(source));
  }
  const begin = '<!-- begin-content-flag -->';
  const end = '<!-- end-content-flag -->';
  assert.equal(extractImport(`Ignore\n${begin}\nRules\n${end}\nIgnore`), 'Rules\n');
  for (const text of ['', `${begin}${end}`, `${end}Rules${begin}`, `${begin}Rules${end}${end}`]) {
    assert.throws(() => extractImport(text));
  }
});
