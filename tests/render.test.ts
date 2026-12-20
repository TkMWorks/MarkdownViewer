import { describe, expect, it } from 'vitest';
import { renderMarkdown, slugify } from '../src/render';

describe('renderMarkdown', () => {
  it('strips scripts, handlers, iframes and inline styles', () => {
    const { html } = renderMarkdown(
      '<script>alert(1)</script>\n\n<img src=x onerror="alert(1)">\n\n<iframe src="https://evil.example"></iframe>\n\n<p style="color:red">hi</p>',
    );
    expect(html).not.toMatch(/<script|onerror|<iframe|style=/i);
    expect(html).toContain('hi');
  });
  it('blocks javascript: links', () => {
    const { html } = renderMarkdown('[x](javascript:alert(1))');
    expect(html).not.toMatch(/javascript:/i);
  });
  it('gives headings unique ids and builds a toc', () => {
    const { html, toc } = renderMarkdown('# A\n\n## Same\n\n## Same\n\n### Déjà vu');
    expect(toc.map((t) => t.id)).toEqual(['a', 'same', 'same-1', 'déjà-vu']);
    expect(html).toContain('id="same-1"');
    expect(toc[3].level).toBe(3);
  });
  it('highlights known languages and leaves unknown ones plain', () => {
    const a = renderMarkdown('```bash\necho "hi" # c\n```').html;
    expect(a).toContain('hljs-');
    const b = renderMarkdown('```nonsense\n<b>x</b>\n```').html;
    expect(b).not.toContain('hljs-');
    expect(b).toContain('&lt;b&gt;');
  });
  it('escapes code content even when highlighted', () => {
    const { html } = renderMarkdown('```html\n<script>alert(1)</script>\n```');
    expect(html).not.toContain('<script>');
  });
  it('renders tables inside a scroll wrapper, task lists and external link attributes', () => {
    const { html } = renderMarkdown('| a | b |\n|---|---|\n| 1 | 2 |\n\n- [x] done\n- [ ] todo\n\n[t](https://tkmworks.co.in)');
    expect(html).toContain('class="table-wrap"');
    expect(html).toMatch(/type="checkbox"/);
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain('target="_blank"');
  });
  it('counts words from rendered text', () => {
    expect(renderMarkdown('# One two\n\nthree **four**').words).toBe(4);
  });
});

describe('slugify', () => {
  it('handles punctuation and empties', () => {
    expect(slugify(' Hello, World! ')).toBe('hello-world');
    expect(slugify('!!!')).toBe('section');
  });
});
