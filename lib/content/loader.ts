import 'server-only';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { site } from '../site';
import {
  manifestSchema,
  parseFrontMatter,
  parseYaml,
  postSchema,
  validate,
  type PostMetadata,
} from './schema';
import { hash, loadImport } from './imports';

export type Post = Readonly<{
  section: string;
  slug: string;
  route: string;
  source: string;
  metadata: PostMetadata;
  body: string;
  updated?: string;
  imported?: ReturnType<typeof loadImport>;
}>;
export type Gallery = Readonly<{
  section: string;
  title: string;
  cover: string;
  body: string;
  posts: readonly Post[];
}>;
type History = Record<string, { hash: string; date: string }>;

function editDate(root: string, source: string, text: string): string | undefined {
  const file = path.join(root, 'content/_history.json');
  const history: History = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
  if (history[source]?.hash === hash(text)) return history[source].date;
  try {
    return (
      execFileSync('git', ['log', '-1', '--format=%cs', '--follow', '--', source], {
        cwd: root,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      }).trim() || undefined
    );
  } catch {
    return undefined;
  }
}

export function getSiteContent(root = process.cwd()) {
  const manifestFile = 'content/_toc.yaml';
  const manifest = validate(
    manifestSchema,
    parseYaml(readFileSync(path.join(root, manifestFile), 'utf8'), manifestFile),
    manifestFile,
  );
  const aliases: Record<string, string> = { '#': '/', '#home': '/' };
  const galleries: Gallery[] = Object.entries(manifest).map(([section, info]) => {
    aliases[`#${section}`] = `/${section}/`;
    const posts = Object.entries(info.posts)
      .sort(([a, x], [b, y]) => y.order - x.order || a.localeCompare(b))
      .map(([slug, entry]): Post => {
        const source = `content/${section}/${entry.filename || slug}.md`;
        const raw = readFileSync(path.join(root, source), 'utf8');
        const { data, body } = parseFrontMatter(raw, source);
        const metadata = validate(postSchema, data, source);
        const imported = metadata.markdown ? loadImport(metadata.markdown, root) : undefined;
        const placeholders = body.split('{markdown-content}').length - 1;
        if (placeholders !== (imported ? 1 : 0))
          throw new Error(
            `${source}: imported content requires exactly one matching placeholder/source`,
          );
        if (metadata.date && metadata.raw_date)
          throw new Error(`${source}: choose date or raw_date, not both`);
        for (const asset of [metadata.cover, metadata.thumbnail]) {
          if (
            asset &&
            /^(\/)?assets\//.test(asset) &&
            !existsSync(path.join(root, asset.replace(/^\//, '')))
          ) {
            throw new Error(`${source}: missing asset ${asset}`);
          }
        }
        const route = `/${section}/${slug}/`;
        const alias = `#${section}-${slug}`;
        if (Object.hasOwn(aliases, alias)) throw new Error(`Duplicate legacy alias ${alias}`);
        aliases[alias] = route;
        return Object.freeze({
          section,
          slug,
          source,
          route,
          body,
          metadata: Object.freeze(metadata),
          imported,
          updated: metadata.updated || editDate(root, source, raw),
        });
      });
    return Object.freeze({
      section,
      title: info.title,
      cover: info.cover || site.defaultCover,
      body: readFileSync(path.join(root, `content/${section}.md`), 'utf8'),
      posts: Object.freeze(posts),
    });
  });
  const home = readFileSync(path.join(root, 'content/home.md'), 'utf8');
  const posts = galleries.flatMap((gallery) => gallery.posts);
  return {
    home,
    galleries,
    posts,
    aliases,
    routes: [
      '/',
      ...galleries.flatMap((gallery) => [
        `/${gallery.section}/`,
        ...gallery.posts.map((post) => post.route),
      ]),
    ],
  };
}
