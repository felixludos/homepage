import matter from 'gray-matter';
import { parseDocument } from 'yaml';
import { z } from 'zod';

export function parseYaml(source: string, file: string): unknown {
  const document = parseDocument(source, { uniqueKeys: true, schema: 'core' });
  if (document.errors.length) {
    throw new Error(`${file}: ${document.errors.map((error) => error.message).join('\n')}`);
  }
  return document.toJS({ maxAliasCount: 50 });
}

export function parseFrontMatter(source: string, file: string) {
  const result = matter(source.replace(/\r\n/g, '\n'), {
    engines: { yaml: (text) => parseYaml(text, file) as Record<string, unknown> },
  });
  return { data: result.data, body: result.content };
}

export const slugSchema = z.string().regex(/^[a-z0-9]+(?:[_-][a-z0-9]+)*$/);
const text = z.string().trim().min(1);
export const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((value) => {
    const date = new Date(`${value}T12:00:00Z`);
    return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
  }, 'Expected a real calendar date');
const httpsUrl = text.refine((value) => {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch {
    return false;
  }
}, 'Expected an HTTPS URL without credentials');
const image = text.refine((value) => {
  if (/^(?:\/)?assets\//.test(value))
    return !value.split('/').includes('..') && !value.includes('\\');
  return httpsUrl.safeParse(value).success;
}, 'Expected an /assets/ path or HTTPS image URL');
const color = z.string().regex(/^#[\da-f]{3}(?:[\da-f]{3})?$/i);

export const postSchema = z
  .object({
    title: text,
    description: text,
    date: isoDate.optional(),
    raw_date: text.optional(),
    updated: isoDate.optional(),
    emoji: text.optional(),
    level: z
      .enum([
        'idea',
        'review',
        'flux',
        'draft',
        'preview',
        'done',
        'accepted',
        'published',
        'past',
        'archived',
      ])
      .optional(),
    status: text.optional(),
    longstatus: text.optional(),
    status_icon: text.optional(),
    status_description: text.optional(),
    status_color: color.optional(),
    status_textcolor: color.optional(),
    cover: image.optional(),
    thumbnail: image.optional(),
    repo: text
      .refine(
        (value) => !/^[\/]|[\\?#\r\n]|\.\./.test(value) && value.split('/').length >= 2,
        'Expected a GitHub repository path',
      )
      .optional(),
    url: httpsUrl.optional(),
    arxiv: z
      .string()
      .regex(/^(?:\d{4}\.\d{4,5}|[a-z.-]+\/\d{7})(?:v\d+)?$/i)
      .optional(),
    format: z.enum(['default', 'article']).default('default'),
    markdown: text.optional(),
  })
  .strict();

export const manifestSchema = z.record(
  slugSchema,
  z
    .object({
      type: z.literal('gallery'),
      title: text,
      cover: image.optional(),
      posts: z.record(
        slugSchema,
        z
          .object({
            order: z.number().finite(),
            filename: slugSchema.optional(),
            ext: z.literal('.md').optional(),
          })
          .strict(),
      ),
    })
    .strict(),
);

export function validate<T>(schema: z.ZodType<T>, value: unknown, file: string): T {
  const result = schema.safeParse(value);
  if (!result.success) {
    throw new Error(
      `${file}: ${result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('; ')}`,
    );
  }
  return result.data;
}

export type PostMetadata = Readonly<z.infer<typeof postSchema>>;
