import { marked } from 'marked';
import DOMPurify from 'dompurify';
import hljs from 'highlight.js/lib/core';
import bash from 'highlight.js/lib/languages/bash';
import css from 'highlight.js/lib/languages/css';
import diff from 'highlight.js/lib/languages/diff';
import dockerfile from 'highlight.js/lib/languages/dockerfile';
import ini from 'highlight.js/lib/languages/ini';
import javascript from 'highlight.js/lib/languages/javascript';
import json from 'highlight.js/lib/languages/json';
import markdown from 'highlight.js/lib/languages/markdown';
import python from 'highlight.js/lib/languages/python';
import sql from 'highlight.js/lib/languages/sql';
import typescript from 'highlight.js/lib/languages/typescript';
import xml from 'highlight.js/lib/languages/xml';
import yaml from 'highlight.js/lib/languages/yaml';

const LANGS: Record<string, Parameters<typeof hljs.registerLanguage>[1]> = {
  bash, css, diff, dockerfile, ini, javascript, json, markdown, python, sql, typescript, xml, yaml,
};
for (const [name, def] of Object.entries(LANGS)) hljs.registerLanguage(name, def);
const ALIASES: Record<string, string> = {
  sh: 'bash', shell: 'bash', zsh: 'bash', console: 'bash',
  js: 'javascript', ts: 'typescript', py: 'python', yml: 'yaml',
  html: 'xml', svg: 'xml', toml: 'ini', md: 'markdown', tf: 'ini', hcl: 'ini',
  cfn: 'yaml', docker: 'dockerfile',
};

export interface TocItem { id: string; text: string; level: number }
export interface Rendered { html: string; toc: TocItem[]; words: number }

marked.setOptions({ gfm: true, breaks: false });

export function slugify(text: string): string {
  const s = text
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
  return s || 'section';
}

/** Markdown → sanitized HTML, heading ids, highlighted code, table of contents. */
export function renderMarkdown(src: string): Rendered {
  const raw = marked.parse(src, { async: false }) as string;
  // Sanitize first; everything added afterwards is built by this code, not by the document.
  const clean = DOMPurify.sanitize(raw, {
    FORBID_TAGS: ['style', 'form', 'iframe', 'object', 'embed'],
    FORBID_ATTR: ['style'], // the CSP allows no inline styles
    USE_PROFILES: { html: true },
  });
  const tpl = document.createElement('template');
  tpl.innerHTML = clean;
  const root = tpl.content;

  const toc: TocItem[] = [];
  const seen = new Map<string, number>();
  root.querySelectorAll('h1, h2, h3, h4').forEach((h) => {
    const text = h.textContent ?? '';
    const base = slugify(text);
    const n = seen.get(base) ?? 0;
    seen.set(base, n + 1);
    const id = n === 0 ? base : `${base}-${n}`;
    h.id = id;
    toc.push({ id, text, level: Number(h.tagName[1]) });
  });

  root.querySelectorAll('pre > code').forEach((code) => {
    const m = /language-([\w+-]+)/.exec(code.className);
    const wanted = m ? m[1].toLowerCase() : '';
    const lang = ALIASES[wanted] ?? wanted;
    if (lang && hljs.getLanguage(lang)) {
      code.innerHTML = hljs.highlight(code.textContent ?? '', { language: lang, ignoreIllegals: true }).value;
      code.classList.add('hljs');
    }
  });

  root.querySelectorAll('a[href]').forEach((a) => {
    const href = a.getAttribute('href') ?? '';
    if (/^https?:\/\//i.test(href)) {
      a.setAttribute('target', '_blank');
      a.setAttribute('rel', 'noopener noreferrer');
    }
  });

  root.querySelectorAll('table').forEach((t) => {
    const wrap = document.createElement('div');
    wrap.className = 'table-wrap';
    t.replaceWith(wrap);
    wrap.appendChild(t);
  });

  const holder = document.createElement('div');
  holder.appendChild(root);
  const text = holder.textContent ?? '';
  const words = (text.match(/\S+/g) ?? []).length;
  return { html: holder.innerHTML, toc, words };
}
