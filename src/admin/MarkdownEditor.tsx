import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Bold,
  Code,
  Columns2,
  Eye,
  Heading2,
  Heading3,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Minus,
  Pencil,
  Quote,
  Table,
  AlertTriangle,
} from 'lucide-react';
import { api, ApiError } from './api';
import { cx, Spinner } from './ui';

interface PreviewResult {
  html: string;
  readingMinutes: number;
  wordCount: number;
}

type Mode = 'edit' | 'preview' | 'split';

export function MarkdownEditor({
  value,
  onChange,
  placeholder = 'متن خود را با Markdown بنویسید…',
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  const [mode, setMode] = useState<Mode>('edit');
  const [preview, setPreview] = useState<PreviewResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const valueRef = useRef(value);
  valueRef.current = value;

  // Debounced server-side preview using the exact same sanitizing pipeline as the public site.
  useEffect(() => {
    if (mode === 'edit') return;
    const controller = new AbortController();
    setLoading(true);
    setError('');
    const timer = window.setTimeout(() => {
      api<PreviewResult>('/markdown/preview', {
        method: 'POST',
        body: { markdown: valueRef.current },
        signal: controller.signal,
      })
        .then((result) => {
          setPreview(result);
          setLoading(false);
        })
        .catch((err) => {
          if (err instanceof DOMException && err.name === 'AbortError') return;
          setError(err instanceof ApiError ? err.message : 'دریافت پیش‌نمایش ناموفق بود.');
          setLoading(false);
        });
    }, 450);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [value, mode]);

  function focusRange(start: number, end: number) {
    window.requestAnimationFrame(() => {
      const ta = textareaRef.current;
      if (!ta) return;
      ta.focus();
      ta.setSelectionRange(start, end);
    });
  }

  function wrap(before: string, after: string, placeholderText: string) {
    const ta = textareaRef.current;
    if (!ta) return;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const current = valueRef.current;
    const selected = current.slice(start, end) || placeholderText;
    const next = current.slice(0, start) + before + selected + after + current.slice(end);
    onChange(next);
    focusRange(start + before.length, start + before.length + selected.length);
  }

  function prefixLines(prefix: string, placeholderText: string) {
    const ta = textareaRef.current;
    if (!ta) return;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const current = valueRef.current;
    const selected = current.slice(start, end);
    if (!selected) {
      const lineStart = current.lastIndexOf('\n', start - 1) + 1;
      const lineEnd = current.indexOf('\n', start);
      const line = current.slice(lineStart, lineEnd === -1 ? current.length : lineEnd);
      const text = `${prefix}${line.trim() ? line : placeholderText}`;
      const next = current.slice(0, lineStart) + text + current.slice(lineEnd === -1 ? current.length : lineEnd);
      onChange(next);
      focusRange(lineStart + text.length, lineStart + text.length);
      return;
    }
    const lineStart = current.lastIndexOf('\n', start - 1) + 1;
    const replaced = selected
      .split('\n')
      .map((line) => (line.trim() ? `${prefix}${line}` : line))
      .join('\n');
    onChange(current.slice(0, lineStart) + replaced + current.slice(end));
    focusRange(lineStart, lineStart + replaced.length);
  }

  function insertBlock(template: string) {
    const ta = textareaRef.current;
    if (!ta) return;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const current = valueRef.current;
    const selected = current.slice(start, end);
    const content = template.replace('$SEL', selected || 'متن شما');
    const before = current.slice(0, start);
    const after = current.slice(end);
    const pre = before && !before.endsWith('\n\n') ? (before.endsWith('\n') ? '\n' : '\n\n') : '';
    const post = after.startsWith('\n\n') || after === '' ? (after === '' ? '\n' : '') : after.startsWith('\n') ? '\n' : '\n\n';
    const next = before + pre + content + post + after;
    onChange(next);
    const pos = before.length + pre.length;
    focusRange(pos, pos + content.length);
  }

  const tools: Array<{ title: string; icon: ReactNode; run: () => void } | 'sep'> = [
    { title: 'عنوان سطح ۲', icon: <Heading2 className="size-4" />, run: () => prefixLines('## ', 'عنوان بخش') },
    { title: 'عنوان سطح ۳', icon: <Heading3 className="size-4" />, run: () => prefixLines('### ', 'عنوان زیربخش') },
    'sep',
    { title: 'متن پررنگ', icon: <Bold className="size-4" />, run: () => wrap('**', '**', 'متن پررنگ') },
    { title: 'متن کج', icon: <Italic className="size-4" />, run: () => wrap('*', '*', 'متن کج') },
    { title: 'کد درون‌خطی', icon: <Code className="size-4" />, run: () => wrap('`', '`', 'code') },
    { title: 'پیوند', icon: <LinkIcon className="size-4" />, run: () => wrap('[', '](https://example.com)', 'متن پیوند') },
    'sep',
    { title: 'فهرست نقطه‌ای', icon: <List className="size-4" />, run: () => prefixLines('- ', 'مورد اول') },
    { title: 'فهرست شماره‌دار', icon: <ListOrdered className="size-4" />, run: () => prefixLines('1. ', 'مورد اول') },
    { title: 'نقل‌قول', icon: <Quote className="size-4" />, run: () => prefixLines('> ', 'متن نقل‌قول') },
    { title: 'بلوک کد', icon: <Code className="size-4" />, run: () => insertBlock('```\n$SEL\n```') },
    {
      title: 'جدول',
      icon: <Table className="size-4" />,
      run: () => insertBlock('| ستون ۱ | ستون ۲ |\n| --- | --- |\n| مقدار ۱ | مقدار ۲ |'),
    },
    { title: 'خط جداکننده', icon: <Minus className="size-4" />, run: () => insertBlock('---') },
  ];

  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1" role="toolbar" aria-label="ابزارهای ویرایش Markdown">
          {tools.map((tool, idx) =>
            tool === 'sep' ? (
              <span key={`sep-${idx}`} className="md-sep" />
            ) : (
              <button
                key={tool.title}
                type="button"
                className="md-tool-btn"
                title={tool.title}
                aria-label={tool.title}
                onMouseDown={(event) => event.preventDefault()}
                onClick={tool.run}
              >
                {tool.icon}
              </button>
            )
          )}
        </div>
        <div className="flex items-center gap-1 rounded-xl border border-line bg-panel p-1">
          <button
            type="button"
            className={cx('a-btn a-btn-sm', mode === 'edit' ? 'border-accent/50 bg-accent/15 text-accent' : 'a-btn-subtle')}
            onClick={() => setMode('edit')}
          >
            <Pencil className="size-3.5" />
            ویرایش
          </button>
          <button
            type="button"
            className={cx('a-btn a-btn-sm', mode === 'preview' ? 'border-accent/50 bg-accent/15 text-accent' : 'a-btn-subtle')}
            onClick={() => setMode('preview')}
          >
            <Eye className="size-3.5" />
            پیش‌نمایش
          </button>
          <button
            type="button"
            className={cx(
              'a-btn a-btn-sm hidden sm:inline-flex',
              mode === 'split' ? 'border-accent/50 bg-accent/15 text-accent' : 'a-btn-subtle'
            )}
            onClick={() => setMode('split')}
            title="نمایش هم‌زمان ویرایش و پیش‌نمایش"
          >
            <Columns2 className="size-3.5" />
            دو ستونی
          </button>
        </div>
      </div>

      <div className={cx('mt-2 grid gap-3', mode === 'split' && 'lg:grid-cols-2')}>
        {mode !== 'preview' ? (
          <div className="min-w-0">
            <textarea
              ref={textareaRef}
              className="md-textarea"
              value={value}
              onChange={(event) => onChange(event.target.value)}
              placeholder={placeholder}
              spellCheck={false}
              dir="rtl"
              aria-label="متن Markdown"
            />
            <p className="a-hint">
              پشتیبانی از عنوان‌ها، فهرست‌ها، پیوند، تصویر، نقل‌قول، کد، جدول و خط جداکننده. محتوای HTML ناامن به‌صورت خودکار حذف می‌شود.
            </p>
          </div>
        ) : null}

        {mode !== 'edit' ? (
          <div className="flex min-h-[300px] min-w-0 flex-col overflow-hidden rounded-[14px] border border-line2 bg-[#080f1b]">
            <div className="flex items-center justify-between gap-2 border-b border-line bg-[#0b1424] px-3.5 py-2 text-xs text-muted">
              <span className="inline-flex items-center gap-1.5">
                پیش‌نمایش زنده
                {loading ? <Spinner className="size-3.5" /> : null}
              </span>
              {preview ? (
                <span>
                  {preview.wordCount.toLocaleString('fa-IR')} کلمه · حدود {preview.readingMinutes.toLocaleString('fa-IR')} دقیقه مطالعه
                </span>
              ) : null}
            </div>
            <div className="max-h-[640px] flex-1 overflow-y-auto p-4">
              {error ? (
                <p className="flex items-center gap-2 text-sm text-bad">
                  <AlertTriangle className="size-4" />
                  {error}
                </p>
              ) : preview && preview.html ? (
                <div className="a-prose" dir="rtl" dangerouslySetInnerHTML={{ __html: preview.html }} />
              ) : preview && !preview.html ? (
                <p className="text-sm leading-8 text-muted2">هنوز متنی برای نمایش وجود ندارد. شروع به نوشتن کنید تا پیش‌نمایش نمایش داده شود.</p>
              ) : (
                <div className="flex items-center gap-2 text-sm text-muted">
                  <Spinner className="size-4" />
                  در حال ساخت پیش‌نمایش…
                </div>
              )}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
