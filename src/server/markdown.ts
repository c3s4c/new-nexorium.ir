// Secure Markdown → sanitized HTML pipeline (Workers-compatible, pure ESM).
// Raw embedded HTML is dropped (remark-rehype without allowDangerousHtml) and the
// generated tree is additionally passed through rehype-sanitize's GitHub schema.
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import remarkRehype from 'remark-rehype';
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize';
import rehypeStringify from 'rehype-stringify';
import { toString } from 'mdast-util-to-string';
import type { Root } from 'mdast';

const schema = {
  ...defaultSchema,
  // Only http(s) and mailto links, http(s) images; relative URLs stay allowed.
  protocols: {
    ...defaultSchema.protocols,
    href: ['http', 'https', 'mailto'],
    src: ['http', 'https'],
  },
  attributes: {
    ...defaultSchema.attributes,
    code: [...(defaultSchema.attributes?.code ?? []), ['className', /^language-[a-z0-9_+-]+$/i]],
  },
};

const parser = unified().use(remarkParse).use(remarkGfm);
const htmlProcessor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkRehype)
  .use(rehypeSanitize, schema as never)
  .use(rehypeStringify);

export interface MarkdownResult {
  html: string;
  plain: string;
  wordCount: number;
  readingMinutes: number;
}

export function renderMarkdown(markdown: string | null | undefined): MarkdownResult {
  const source = String(markdown ?? '').replace(/\r\n?/g, '\n');
  if (!source.trim()) {
    return { html: '', plain: '', wordCount: 0, readingMinutes: 1 };
  }
  const tree = parser.parse(source) as Root;
  const plain = toString(tree).replace(/\s+/g, ' ').trim();
  const wordCount = plain ? plain.split(' ').filter(Boolean).length : 0;
  const html = String(htmlProcessor.processSync(source));
  return {
    html,
    plain,
    wordCount,
    readingMinutes: Math.max(1, Math.ceil(wordCount / 180)),
  };
}

/** Builds a short plain-text excerpt from Markdown content. */
export function markdownExcerpt(markdown: string, maxLength = 180): string {
  const { plain } = renderMarkdown(markdown);
  if (plain.length <= maxLength) return plain;
  return plain.slice(0, maxLength).replace(/\s+\S*$/, '') + '…';
}
