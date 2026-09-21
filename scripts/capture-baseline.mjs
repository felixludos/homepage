import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

// Always read the audited revision, never overwrite history with migrated content.
const revision = '8813ebc';
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trimEnd();
const read = (file) => git('show', `${revision}:${file}`).replace(/\r\n/g, '\n');
const sha256 = (text) => createHash('sha256').update(text.replace(/\r\n/g, '\n')).digest('hex');
const script = read('scripts.js');
const context = {};
runInNewContext(
  script.slice(
    script.indexOf('function extractFrontMatter'),
    script.indexOf('function isInViewport'),
  ),
  context,
);
const galleries = {};
let section;
let slug;
for (const line of read('content/_toc.yaml').split('\n')) {
  const group = line.match(/^([a-z]+):$/);
  if (group) {
    section = group[1];
    galleries[section] = [];
  }
  const post = line.match(/^    ([\w-]+):$/);
  if (post) {
    slug = post[1];
    galleries[section].push({ slug });
  }
  const order = line.match(/^      order: (\d+)$/);
  if (order) galleries[section].find((post) => post.slug === slug).order = Number(order[1]);
}
const published = ['content/home.md'];
const routes = ['/'];
const aliases = { '#': '/', '#home': '/' };
const posts = {};
for (const [section, entries] of Object.entries(galleries)) {
  entries.sort((a, b) => b.order - a.order || a.slug.localeCompare(b.slug));
  published.push(`content/${section}.md`);
  routes.push(`/${section}/`);
  aliases[`#${section}`] = `/${section}/`;
  for (const { slug } of entries) {
    const file = `content/${section}/${slug}.md`;
    const text = read(file);
    published.push(file);
    routes.push(`/${section}/${slug}/`);
    aliases[`#${section}-${slug}`] = `/${section}/${slug}/`;
    posts[`${section}/${slug}`] = {
      file,
      metadata: context.extractFrontMatter(text),
      sourceHash: sha256(text),
      bodyHash: sha256(context.removeFrontMatter(text)),
      lastEdited: git('log', '-1', '--format=%cs', revision, '--', file),
    };
  }
}
const allFiles = git('ls-tree', '-r', '--name-only', revision, 'content')
  .split('\n')
  .filter((f) => f.endsWith('.md'));
const baseline = {
  revision,
  routes,
  aliases,
  galleries,
  posts,
  excluded: allFiles.filter((f) => !published.includes(f)),
};
mkdirSync('tests/fixtures', { recursive: true });
writeFileSync('tests/fixtures/legacy-site.json', JSON.stringify(baseline, null, 2) + '\n');
console.log(
  `Captured ${routes.length} routes, ${Object.keys(posts).length} posts, ${baseline.excluded.length} excluded files at ${revision}.`,
);
