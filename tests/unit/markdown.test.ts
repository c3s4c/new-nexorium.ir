import { describe, expect, it } from 'vitest';
import { markdownExcerpt, renderMarkdown } from '../../src/server/markdown';

describe('renderMarkdown', () => {
  it('renders GitHub-flavoured Markdown features', () => {
    const md = [
      '## عنوان',
      '',
      'متن **پررنگ** و *کج* و `inline` و [پیوند](https://example.com).',
      '',
      '- یک',
      '- دو',
      '',
      '1. اول',
      '2. دوم',
      '',
      '> نقل قول',
      '',
      '```js',
      'const a = 1;',
      '```',
      '',
      '| ستون | مقدار |',
      '| --- | --- |',
      '| الف | ۱ |',
      '',
      '---',
    ].join('\n');
    const result = renderMarkdown(md);
    expect(result.html).toContain('<h2>عنوان</h2>');
    expect(result.html).toContain('<strong>پررنگ</strong>');
    expect(result.html).toContain('<em>کج</em>');
    expect(result.html).toContain('<code>inline</code>');
    expect(result.html).toContain('href="https://example.com"');
    expect(result.html).toContain('<ul>');
    expect(result.html).toContain('<ol>');
    expect(result.html).toContain('<blockquote>');
    expect(result.html).toContain('<pre><code class="language-js">');
    expect(result.html).toContain('<table>');
    expect(result.html).toContain('<hr>');
    expect(result.wordCount).toBeGreaterThan(0);
    expect(result.readingMinutes).toBeGreaterThanOrEqual(1);
  });

  it('drops embedded HTML and dangerous links (stored XSS protection)', () => {
    const attacks = [
      '<script>alert("xss")</script>',
      '<img src=x onerror="alert(1)">',
      '<iframe src="https://evil.example"></iframe>',
      '[click](javascript:alert(1))',
      '![img](javascript:alert(1))',
      '[data](data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==)',
      '<a href="https://example.com" onclick="alert(1)">link</a>',
      '<svg onload="alert(1)"></svg>',
      '<div style="background:url(javascript:alert(1))">x</div>',
    ];
    for (const attack of attacks) {
      const { html } = renderMarkdown(attack);
      expect(html).not.toMatch(/<script/i);
      expect(html).not.toMatch(/onerror/i);
      expect(html).not.toMatch(/onclick/i);
      expect(html).not.toMatch(/onload/i);
      expect(html).not.toMatch(/<iframe/i);
      expect(html).not.toMatch(/<svg/i);
      expect(html).not.toMatch(/javascript:/i);
      expect(html).not.toMatch(/data:text\/html/i);
    }
  });

  it('keeps safe Markdown formatting alongside an attack payload', () => {
    const { html } = renderMarkdown('**متن امن**\n\n<script>alert(1)</script>\n\n[لینک امن](https://nexorium.ir/)');
    expect(html).toContain('<strong>متن امن</strong>');
    expect(html).toContain('href="https://nexorium.ir/"');
    expect(html).not.toContain('<script');
    expect(html).not.toContain('alert(1)');
  });

  it('handles empty input', () => {
    const result = renderMarkdown('');
    expect(result.html).toBe('');
    expect(result.wordCount).toBe(0);
    expect(result.readingMinutes).toBe(1);
  });

  it('builds a plain-text excerpt', () => {
    const excerpt = markdownExcerpt('# عنوان\n\nاین یک **متن** آزمایشی برای خلاصه‌سازی است.', 20);
    expect(excerpt).not.toContain('#');
    expect(excerpt).not.toContain('**');
    expect(excerpt.length).toBeLessThanOrEqual(21);
  });
});
